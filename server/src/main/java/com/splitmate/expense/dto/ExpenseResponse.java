package com.splitmate.expense.dto;

import com.splitmate.expense.entity.Expense;
import com.splitmate.expense.entity.SplitType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ExpenseResponse(
    Long id,
    Long groupId,
    String title,
    String description,
    BigDecimal amount,
    LocalDate expenseDate,
    SplitType splitType,
    Long paidByUserId,
    String paidByName,
    Long createdByUserId,
    String createdByName,
    Instant createdAt,
    Instant updatedAt,
    List<ExpenseSplitResponse> splits
) {
    public static ExpenseResponse from(Expense expense) {
        return new ExpenseResponse(
            expense.getId(), expense.getGroup().getId(), expense.getTitle(),
            expense.getDescription(), expense.getAmount(), expense.getExpenseDate(),
            expense.getSplitType(), expense.getPaidBy().getId(), expense.getPaidBy().getName(),
            expense.getCreatedBy().getId(), expense.getCreatedBy().getName(),
            expense.getCreatedAt(), expense.getUpdatedAt(),
            expense.getSplits().stream().map(ExpenseSplitResponse::from).toList()
        );
    }
}
