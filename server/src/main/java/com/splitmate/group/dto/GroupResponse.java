package com.splitmate.group.dto;

import com.splitmate.group.entity.ExpenseGroup;
import java.time.Instant;
import java.util.List;

public record GroupResponse(
    Long id,
    String name,
    String description,
    Long createdById,
    String createdByName,
    Instant createdAt,
    int memberCount,
    List<MemberResponse> members
) {
    public static GroupResponse from(ExpenseGroup group, List<MemberResponse> members) {
        return new GroupResponse(
            group.getId(),
            group.getName(),
            group.getDescription(),
            group.getCreatedBy().getId(),
            group.getCreatedBy().getName(),
            group.getCreatedAt(),
            members.size(),
            members
        );
    }
}
