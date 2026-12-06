package com.splitmate.settlement.dto;

import com.splitmate.settlement.entity.Settlement;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record SettlementResponse(Long id, Long paidByUserId, String paidByName,
                                 Long paidToUserId, String paidToName, BigDecimal amount,
                                 LocalDate paymentDate, String note, Instant createdAt) {
    public static SettlementResponse from(Settlement s) {
        return new SettlementResponse(s.getId(), s.getPaidBy().getId(), s.getPaidBy().getName(),
            s.getPaidTo().getId(), s.getPaidTo().getName(), s.getAmount(),
            s.getPaymentDate(), s.getNote(), s.getCreatedAt());
    }
}
