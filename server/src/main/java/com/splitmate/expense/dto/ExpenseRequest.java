package com.splitmate.expense.dto;

import com.splitmate.expense.entity.SplitType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ExpenseRequest(
    @NotBlank @Size(max = 120) String title,
    @Size(max = 1000) String description,
    @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
    @NotNull LocalDate expenseDate,
    @NotNull SplitType splitType,
    @NotNull @Positive Long paidByUserId,
    @Valid List<@NotNull @Valid SplitAmountRequest> splits
) {}
