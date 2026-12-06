package com.splitmate.group.controller;

import com.splitmate.group.dto.*;
import com.splitmate.group.service.GroupService;
import com.splitmate.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/groups")
public class GroupController {
    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GroupResponse createGroup(
        @Valid @RequestBody CreateGroupRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return groupService.createGroup(request, principal.id());
    }

    @GetMapping
    public List<GroupResponse> getMyGroups(@AuthenticationPrincipal UserPrincipal principal) {
        return groupService.getMyGroups(principal.id());
    }

    @GetMapping("/{groupId}")
    public GroupResponse getGroup(
        @PathVariable Long groupId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return groupService.getGroup(groupId, principal.id());
    }

    @PutMapping("/{groupId}")
    public GroupResponse updateGroup(
        @PathVariable Long groupId,
        @Valid @RequestBody UpdateGroupRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return groupService.updateGroup(groupId, request, principal.id());
    }

    @DeleteMapping("/{groupId}")
    public Map<String, String> deleteGroup(
        @PathVariable Long groupId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        groupService.deleteGroup(groupId, principal.id());
        return Map.of("message", "Group deleted successfully");
    }

    @PostMapping("/{groupId}/members")
    public GroupResponse addMember(
        @PathVariable Long groupId,
        @Valid @RequestBody AddMemberRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return groupService.addMember(groupId, request, principal.id());
    }

    @GetMapping("/{groupId}/members")
    public List<MemberResponse> getMembers(
        @PathVariable Long groupId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return groupService.getMembers(groupId, principal.id());
    }

    @DeleteMapping("/{groupId}/members/{userId}")
    public Map<String, String> removeMember(
        @PathVariable Long groupId,
        @PathVariable Long userId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        groupService.removeMember(groupId, userId, principal.id());
        return Map.of("message", "Member removed successfully");
    }
}
