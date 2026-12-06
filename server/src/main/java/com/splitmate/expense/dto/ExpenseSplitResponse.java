package com.splitmate.expense.dto;

import com.splitmate.expense.entity.ExpenseSplit;
import java.math.BigDecimal;

public record ExpenseSplitResponse(Long userId, String userName, BigDecimal amount) {
    public static ExpenseSplitResponse from(ExpenseSplit split) {
        return new ExpenseSplitResponse(
            split.getUser().getId(), split.getUser().getName(), split.getAmount()
        );
    }
}
