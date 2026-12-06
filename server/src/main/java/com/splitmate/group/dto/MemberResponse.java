package com.splitmate.group.dto;

import com.splitmate.group.entity.GroupMember;
import java.time.Instant;

public record MemberResponse(
    Long userId,
    String name,
    String email,
    String role,
    Instant joinedAt
) {
    public static MemberResponse from(GroupMember member) {
        return new MemberResponse(
            member.getUser().getId(),
            member.getUser().getName(),
            member.getUser().getEmail(),
            member.getRole().name(),
            member.getJoinedAt()
        );
    }
}
