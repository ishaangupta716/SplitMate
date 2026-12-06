package com.splitmate.group.entity;

import com.splitmate.user.entity.User;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "group_members",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_group_member_group_user",
        columnNames = {"group_id", "user_id"}
    ))
public class GroupMember {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private ExpenseGroup group;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GroupMemberRole role;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    protected GroupMember() {}

    public GroupMember(User user, GroupMemberRole role) {
        this.user = user;
        this.role = role;
    }

    @PrePersist
    void onCreate() {
        joinedAt = Instant.now();
    }

    public Long getId() { return id; }
    public ExpenseGroup getGroup() { return group; }
    public User getUser() { return user; }
    public GroupMemberRole getRole() { return role; }
    public Instant getJoinedAt() { return joinedAt; }
    void setGroup(ExpenseGroup group) { this.group = group; }
}
