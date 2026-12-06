package com.splitmate.settlement.dto;

import java.util.List;

public record GroupBalanceResponse(Long groupId, String groupName,
                                   List<MemberBalanceResponse> members,
                                   List<SettlementSuggestionResponse> suggestedSettlements) {}
