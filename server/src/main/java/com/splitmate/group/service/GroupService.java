package com.splitmate.group.service;

import com.splitmate.group.dto.*;
import com.splitmate.group.entity.*;
import com.splitmate.group.repository.*;
import com.splitmate.settlement.repository.SettlementRepository;
import com.splitmate.settlement.service.SettlementService;
import com.splitmate.user.entity.User;
import com.splitmate.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class GroupService {
    private final ExpenseGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final SettlementService settlementService;

    public GroupService(ExpenseGroupRepository groupRepository,
                        GroupMemberRepository memberRepository,
                        UserRepository userRepository , SettlementService settlementService) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.settlementService = settlementService;
    }

    public GroupResponse createGroup(CreateGroupRequest request, Long currentUserId) {
        User creator = getUser(currentUserId);
        ExpenseGroup group = new ExpenseGroup(
            request.name().trim(),
            cleanDescription(request.description()),
            creator
        );
        group.addMember(new GroupMember(creator, GroupMemberRole.OWNER));
        ExpenseGroup saved = groupRepository.save(group);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<GroupResponse> getMyGroups(Long currentUserId) {
        return groupRepository.findDistinctByMembersUserIdOrderByCreatedAtDesc(currentUserId)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public GroupResponse getGroup(Long groupId, Long currentUserId) {
        ExpenseGroup group = getGroupEntity(groupId);
        requireMembership(groupId, currentUserId);
        return toResponse(group);
    }

    public GroupResponse updateGroup(Long groupId, UpdateGroupRequest request, Long currentUserId) {
        ExpenseGroup group = getGroupEntity(groupId);
        requireOwner(groupId, currentUserId);
        group.setName(request.name().trim());
        group.setDescription(cleanDescription(request.description()));
        return toResponse(group);
    }
    @Transactional
    public void deleteGroup(Long groupId, Long currentUserId) {
        getGroupEntity(groupId);
        requireOwner(groupId, currentUserId);

        if (settlementService.hasOutstandingBalances(groupId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete group because outstanding balances exist. Settle all balances first."
            );
        }

        groupRepository.deleteById(groupId);
    }

    public GroupResponse addMember(Long groupId, AddMemberRequest request, Long currentUserId) {
        ExpenseGroup group = getGroupEntity(groupId);
        requireOwner(groupId, currentUserId);

        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "No registered user found with this email"
            ));

        if (memberRepository.existsByGroupIdAndUserId(groupId, user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User is already a member");
        }

        group.addMember(new GroupMember(user, GroupMemberRole.MEMBER));
        groupRepository.save(group);
        return toResponse(group);
    }

    @Transactional
    public void removeMember(Long groupId, Long targetUserId, Long currentUserId) {
        getGroupEntity(groupId);
        requireOwner(groupId, currentUserId);

        if (targetUserId.equals(currentUserId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The group owner cannot remove themselves; delete the group instead"
            );
        }

        GroupMember member = memberRepository.findByGroupIdAndUserId(groupId, targetUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Group member not found"
                ));

        if (settlementService.hasOutstandingBalance(groupId, targetUserId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot remove member because they have outstanding balances. Settle the balance first."
            );
        }

        memberRepository.delete(member);
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> getMembers(Long groupId, Long currentUserId) {
        getGroupEntity(groupId);
        requireMembership(groupId, currentUserId);
        return memberRepository.findByGroupIdOrderByJoinedAtAsc(groupId)
            .stream().map(MemberResponse::from).toList();
    }

    private GroupResponse toResponse(ExpenseGroup group) {
        List<MemberResponse> members = memberRepository
            .findByGroupIdOrderByJoinedAtAsc(group.getId())
            .stream().map(MemberResponse::from).toList();
        return GroupResponse.from(group, members);
    }

    private User getUser(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private ExpenseGroup getGroupEntity(Long id) {
        return groupRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));
    }

    private void requireMembership(Long groupId, Long userId) {
        if (!memberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this group");
        }
    }

    private void requireOwner(Long groupId, Long userId) {
        GroupMember membership = memberRepository.findByGroupIdAndUserId(groupId, userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.FORBIDDEN, "You are not a member of this group"
            ));
        if (membership.getRole() != GroupMemberRole.OWNER) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Only the group owner can perform this action"
            );
        }
    }

    private String cleanDescription(String description) {
        if (description == null || description.isBlank()) return null;
        return description.trim();
    }
}
