package com.splitmate.settlement.service;

import com.splitmate.expense.entity.Expense;
import com.splitmate.expense.entity.ExpenseSplit;
import com.splitmate.expense.repository.ExpenseRepository;
import com.splitmate.group.entity.ExpenseGroup;
import com.splitmate.group.entity.GroupMember;
import com.splitmate.group.repository.ExpenseGroupRepository;
import com.splitmate.group.repository.GroupMemberRepository;
import com.splitmate.settlement.dto.*;
import com.splitmate.settlement.entity.Settlement;
import com.splitmate.settlement.repository.SettlementRepository;
import com.splitmate.user.entity.User;
import com.splitmate.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class SettlementService {
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private final ExpenseGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final ExpenseRepository expenseRepository;
    private final SettlementRepository settlementRepository;
    private final UserRepository userRepository;

    public SettlementService(ExpenseGroupRepository groupRepository, GroupMemberRepository memberRepository,
                             ExpenseRepository expenseRepository, SettlementRepository settlementRepository,
                             UserRepository userRepository) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.expenseRepository = expenseRepository;
        this.settlementRepository = settlementRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public GroupBalanceResponse getBalances(Long groupId, Long currentUserId) {
        ExpenseGroup group = getGroup(groupId);
        requireMember(groupId, currentUserId);
        BalanceData data = calculate(groupId);
        List<MemberBalanceResponse> members = data.members.values().stream()
            .map(b -> new MemberBalanceResponse(b.user.getId(), b.user.getName(), b.paid, b.share, b.net))
            .toList();
        return new GroupBalanceResponse(group.getId(), group.getName(), members, simplify(data));
    }

    @Transactional(readOnly = true)
    public List<SettlementSuggestionResponse> getSuggestions(Long groupId, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        return simplify(calculate(groupId));
    }

    @Transactional(readOnly = true)
    public boolean hasOutstandingBalances(Long groupId) {
        BalanceData data = calculate(groupId);

        return data.members.values().stream()
                .anyMatch(member -> member.net.compareTo(ZERO) != 0);
    }
    // for deleting the group of member from group
    // this is for checks grp outstanding balance
    @Transactional(readOnly = true)
    public boolean hasOutstandingBalance(Long groupId, Long userId) {
        BalanceData data = calculate(groupId);

        MemberLedger member = data.members.get(userId);

        if (member == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Group member not found"
            );
        }

        return member.net.compareTo(ZERO) != 0;
    }
    // checks particular member outstanding balance
    @Transactional
    public SettlementResponse createSettlement(Long groupId, SettlementRequest request, Long currentUserId) {
        ExpenseGroup group = getGroup(groupId);
        requireMember(groupId, currentUserId);
        requireMember(groupId, request.paidToUserId());
        if (currentUserId.equals(request.paidToUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot settle with yourself");
        }
        User payer = getUser(currentUserId);
        User receiver = getUser(request.paidToUserId());
        BigDecimal amount = request.amount().setScale(2, RoundingMode.UNNECESSARY);

        // Only allow a payment that matches a currently suggested debt direction.
        BigDecimal currentlyOwed = simplify(calculate(groupId)).stream()
            .filter(s -> s.fromUserId().equals(currentUserId) && s.toUserId().equals(request.paidToUserId()))
            .map(SettlementSuggestionResponse::amount).findFirst().orElse(ZERO);
        if (currentlyOwed.compareTo(ZERO) == 0 || amount.compareTo(currentlyOwed) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Settlement amount exceeds the amount currently owed to this member (" + currentlyOwed + ")");
        }

        Settlement saved = settlementRepository.save(new Settlement(group, payer, receiver, amount,
            request.paymentDate(), clean(request.note()), payer));
        return SettlementResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> getSettlements(Long groupId, Long currentUserId) {
        getGroup(groupId);
        requireMember(groupId, currentUserId);
        return settlementRepository.findByGroupIdOrderByPaymentDateDescCreatedAtDesc(groupId)
            .stream().map(SettlementResponse::from).toList();
    }

    private BalanceData calculate(Long groupId) {
        List<GroupMember> groupMembers = memberRepository.findByGroupIdOrderByJoinedAtAsc(groupId);
        Map<Long, MemberLedger> ledger = new LinkedHashMap<>();
        for (GroupMember member : groupMembers) {
            ledger.put(member.getUser().getId(), new MemberLedger(member.getUser()));
        }

        for (Expense expense : expenseRepository.findByGroupIdOrderByExpenseDateDescCreatedAtDesc(groupId)) {
            MemberLedger payer = ledger.get(expense.getPaidBy().getId());
            if (payer != null) payer.paid = payer.paid.add(expense.getAmount());
            for (ExpenseSplit split : expense.getSplits()) {
                MemberLedger member = ledger.get(split.getUser().getId());
                if (member != null) member.share = member.share.add(split.getAmount());
            }
        }

        for (Settlement settlement : settlementRepository.findByGroupIdOrderByPaymentDateDescCreatedAtDesc(groupId)) {
            MemberLedger payer = ledger.get(settlement.getPaidBy().getId());
            MemberLedger receiver = ledger.get(settlement.getPaidTo().getId());
            if (payer != null) payer.settlementAdjustment = payer.settlementAdjustment.add(settlement.getAmount());
            if (receiver != null) receiver.settlementAdjustment = receiver.settlementAdjustment.subtract(settlement.getAmount());
        }

        ledger.values().forEach(b -> b.net = b.paid.subtract(b.share).add(b.settlementAdjustment).setScale(2, RoundingMode.HALF_UP));
        return new BalanceData(ledger);
    }

    private List<SettlementSuggestionResponse> simplify(BalanceData data) {
        List<MemberLedger> creditors = new ArrayList<>();
        List<MemberLedger> debtors = new ArrayList<>();
        for (MemberLedger member : data.members.values()) {
            if (member.net.compareTo(ZERO) > 0) creditors.add(member.copy());
            else if (member.net.compareTo(ZERO) < 0) debtors.add(member.copy());
        }
        creditors.sort(Comparator.comparing((MemberLedger b) -> b.net).reversed());
        debtors.sort(Comparator.comparing(b -> b.net));

        List<SettlementSuggestionResponse> result = new ArrayList<>();
        int d = 0, c = 0;
        while (d < debtors.size() && c < creditors.size()) {
            MemberLedger debtor = debtors.get(d);
            MemberLedger creditor = creditors.get(c);
            BigDecimal amount = debtor.net.abs().min(creditor.net).setScale(2, RoundingMode.HALF_UP);
            if (amount.compareTo(ZERO) > 0) {
                result.add(new SettlementSuggestionResponse(debtor.user.getId(), debtor.user.getName(),
                    creditor.user.getId(), creditor.user.getName(), amount));
                debtor.net = debtor.net.add(amount);
                creditor.net = creditor.net.subtract(amount);
            }
            if (debtor.net.compareTo(ZERO) == 0) d++;
            if (creditor.net.compareTo(ZERO) == 0) c++;
        }
        return result;
    }

    private ExpenseGroup getGroup(Long id) {
        return groupRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));
    }
    private User getUser(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
    private void requireMember(Long groupId, Long userId) {
        if (!memberRepository.existsByGroupIdAndUserId(groupId, userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this group");
    }
    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }

    private static class MemberLedger {
        final User user; BigDecimal paid = ZERO; BigDecimal share = ZERO;
        BigDecimal settlementAdjustment = ZERO; BigDecimal net = ZERO;
        MemberLedger(User user) { this.user = user; }
        MemberLedger copy() { MemberLedger c = new MemberLedger(user); c.paid = paid; c.share = share;
            c.settlementAdjustment = settlementAdjustment; c.net = net; return c; }
    }
    private static class BalanceData {
        final Map<Long, MemberLedger> members;
        BalanceData(Map<Long, MemberLedger> members) { this.members = members; }
    }
}
