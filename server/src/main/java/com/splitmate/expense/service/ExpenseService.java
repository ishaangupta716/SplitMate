package com.splitmate.expense.service;

import com.splitmate.expense.dto.*;
import com.splitmate.expense.entity.*;
import com.splitmate.expense.repository.ExpenseRepository;
import com.splitmate.group.entity.ExpenseGroup;
import com.splitmate.group.repository.ExpenseGroupRepository;
import com.splitmate.group.repository.GroupMemberRepository;
import com.splitmate.user.entity.User;
import com.splitmate.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import jakarta.persistence.EntityManager;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@Transactional
public class ExpenseService {
    private final ExpenseRepository expenseRepository;
    private final ExpenseGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;


    public ExpenseService(ExpenseRepository expenseRepository, ExpenseGroupRepository groupRepository,
                          GroupMemberRepository memberRepository, UserRepository userRepository, EntityManager entityManager ) {
        this.expenseRepository = expenseRepository;
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    public ExpenseResponse create(Long groupId, ExpenseRequest request, Long currentUserId) {
        ExpenseGroup group = getGroup(groupId);
        requireMember(groupId, currentUserId);
        User creator = getUser(currentUserId);
        User payer = getGroupMemberUser(groupId, request.paidByUserId());
        Expense expense = new Expense(group, clean(request.title()), clean(request.description()),
            money(request.amount()), request.expenseDate(), request.splitType(), payer, creator);
        applySplits(expense, groupId, request);
        return ExpenseResponse.from(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getAll(Long groupId, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        return expenseRepository.findByGroupIdOrderByExpenseDateDescCreatedAtDesc(groupId)
            .stream().map(ExpenseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ExpenseResponse getOne(Long groupId, Long expenseId, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        return ExpenseResponse.from(getExpense(groupId, expenseId));
    }

    public ExpenseResponse update(Long groupId, Long expenseId, ExpenseRequest request, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        Expense expense = getExpense(groupId, expenseId);
        requireEditor(expense, currentUserId);
        User payer = getGroupMemberUser(groupId, request.paidByUserId());
        expense.update(clean(request.title()), clean(request.description()), money(request.amount()),
            request.expenseDate(), request.splitType(), payer);
        expense.clearSplits();
        entityManager.flush();
        applySplits(expense, groupId, request);
        return ExpenseResponse.from(expense);
    }

    public void delete(Long groupId, Long expenseId, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        Expense expense = getExpense(groupId, expenseId);
        requireEditor(expense, currentUserId);
        expenseRepository.delete(expense);
    }


    private void applySplits(Expense expense, Long groupId, ExpenseRequest request) {

        List<SplitAmountRequest> requested =
                request.splits() == null ? List.of() : request.splits();

        BigDecimal totalAmount = money(request.amount());

        // CASE 1: EQUAL SPLIT
        if (request.splitType() == SplitType.EQUAL) {

            if (!requested.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Do not provide custom splits when splitType is EQUAL"
                );
            }

            List<User> members = memberRepository
                    .findByGroupIdOrderByJoinedAtAsc(groupId)
                    .stream()
                    .map(m -> m.getUser())
                    .sorted(Comparator.comparing(User::getId))
                    .toList();

            if (members.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Group has no members to split with"
                );
            }

            long totalCents = totalAmount.movePointRight(2).longValueExact();
            long base = totalCents / members.size();
            long remainder = totalCents % members.size();

            for (int i = 0; i < members.size(); i++) {
                long cents = base + (i < remainder ? 1 : 0);

                expense.addSplit(
                        new ExpenseSplit(
                                members.get(i),
                                BigDecimal.valueOf(cents, 2)
                        )
                );
            }

            return;
        }

        // EXACT AND PERCENTAGE NEED INDIVIDUAL SPLITS
        if (requested.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one split is required"
            );
        }

        Set<Long> seen = new HashSet<>();

        // CASE 2: EXACT SPLIT
        if (request.splitType() == SplitType.EXACT) {

            BigDecimal sum = BigDecimal.ZERO.setScale(2);

            for (SplitAmountRequest split : requested) {

                if (split.amount() == null || split.percentage() != null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "EXACT split requires amount and must not contain percentage"
                    );
                }

                if (!seen.add(split.userId())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Duplicate user in splits: " + split.userId()
                    );
                }

                User user = getGroupMemberUser(groupId, split.userId());

                BigDecimal splitAmount = money(split.amount());

                sum = sum.add(splitAmount);

                expense.addSplit(new ExpenseSplit(user, splitAmount));
            }

            if (sum.compareTo(totalAmount) != 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Exact split amounts must add up exactly to the expense amount"
                );
            }

            return;
        }

        // CASE 3: PERCENTAGE SPLIT
        if (request.splitType() == SplitType.PERCENTAGE) {

            BigDecimal totalPercentage = BigDecimal.ZERO;
            BigDecimal allocatedAmount = BigDecimal.ZERO;

            // First validate all percentages and users
            List<User> users = new ArrayList<>();

            for (SplitAmountRequest split : requested) {

                if (split.percentage() == null || split.amount() != null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "PERCENTAGE split requires percentage and must not contain amount"
                    );
                }

                if (!seen.add(split.userId())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Duplicate user in splits: " + split.userId()
                    );
                }

                User user = getGroupMemberUser(groupId, split.userId());

                users.add(user);

                totalPercentage = totalPercentage.add(split.percentage());
            }

            // Percentage must equal exactly 100
            if (totalPercentage.compareTo(new BigDecimal("100")) != 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Total percentage must be exactly 100"
                );
            }

            // Calculate each member's amount
            for (int i = 0; i < requested.size(); i++) {

                BigDecimal splitAmount;

                if (i == requested.size() - 1) {

                    // Give remaining paise to the last member
                    splitAmount = totalAmount.subtract(allocatedAmount);

                } else {

                    BigDecimal percentage = requested.get(i).percentage();

                    splitAmount = totalAmount
                            .multiply(percentage)
                            .divide(
                                    new BigDecimal("100"),
                                    2,
                                    RoundingMode.DOWN
                            );

                    allocatedAmount = allocatedAmount.add(splitAmount);
                }

                expense.addSplit(
                        new ExpenseSplit(users.get(i), splitAmount)
                );
            }
        }
    }

    private void requireEditor(Expense expense, Long currentUserId) {
        boolean isOwner = memberRepository.findByGroupIdAndUserId(
            expense.getGroup().getId(), currentUserId
        ).map(m -> m.getRole().name().equals("OWNER")).orElse(false);
        if (!isOwner && !expense.getCreatedBy().getId().equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "Only the expense creator or group owner can edit or delete this expense");
        }
    }

    private User getGroupMemberUser(Long groupId, Long userId) {
        return memberRepository.findByGroupIdAndUserId(groupId, userId)
            .map(m -> m.getUser())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Payer and split users must be members of this group"));
    }

    private void requireMember(Long groupId, Long userId) {
        if (!memberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "You are not a member of this group");
        }
    }

    private ExpenseGroup getGroup(Long groupId) {
        return groupRepository.findById(groupId).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));
    }

    private Expense getExpense(Long groupId, Long expenseId) {
        return expenseRepository.findByIdAndGroupId(expenseId, groupId).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Expense not found in this group"));
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private BigDecimal money(BigDecimal value) {
        try {
            return value.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Amounts can have at most two decimal places");
        }
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
