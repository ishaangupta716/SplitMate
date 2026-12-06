package com.splitmate.settlement.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record SettlementRequest(
    @NotNull @Positive Long paidToUserId,
    @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
    @NotNull @PastOrPresent LocalDate paymentDate,
    @Size(max = 500) String note
) {}
