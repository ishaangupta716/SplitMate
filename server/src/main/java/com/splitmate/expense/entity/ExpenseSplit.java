package com.splitmate.expense.entity;

import com.splitmate.user.entity.User;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "expense_splits", uniqueConstraints = @UniqueConstraint(
    name = "uk_expense_split_user", columnNames = {"expense_id", "user_id"}
))
public class ExpenseSplit {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "expense_id", nullable = false)
    private Expense expense;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    protected ExpenseSplit() {}

    public ExpenseSplit(User user, BigDecimal amount) {
        this.user = user;
        this.amount = amount;
    }

    void setExpense(Expense expense) { this.expense = expense; }
    public Long getId() { return id; }
    public Expense getExpense() { return expense; }
    public User getUser() { return user; }
    public BigDecimal getAmount() { return amount; }
}
