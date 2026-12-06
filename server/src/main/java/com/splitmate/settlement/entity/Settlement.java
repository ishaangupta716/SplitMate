package com.splitmate.settlement.entity;

import com.splitmate.group.entity.ExpenseGroup;
import com.splitmate.user.entity.User;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "settlements", indexes = @Index(name = "idx_settlements_group_date", columnList = "group_id, payment_date"))
public class Settlement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private ExpenseGroup group;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paid_by", nullable = false)
    private User paidBy;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paid_to", nullable = false)
    private User paidTo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate;

    @Column(length = 500)
    private String note;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Settlement() {}

    public Settlement(ExpenseGroup group, User paidBy, User paidTo, BigDecimal amount,
                      LocalDate paymentDate, String note, User createdBy) {
        this.group = group;
        this.paidBy = paidBy;
        this.paidTo = paidTo;
        this.amount = amount;
        this.paymentDate = paymentDate;
        this.note = note;
        this.createdBy = createdBy;
    }

    @PrePersist void onCreate() { createdAt = Instant.now(); }
    public Long getId() { return id; }
    public ExpenseGroup getGroup() { return group; }
    public User getPaidBy() { return paidBy; }
    public User getPaidTo() { return paidTo; }
    public BigDecimal getAmount() { return amount; }
    public LocalDate getPaymentDate() { return paymentDate; }
    public String getNote() { return note; }
    public User getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
}
