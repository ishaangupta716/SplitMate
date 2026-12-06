package com.splitmate.group.repository;

import com.splitmate.group.entity.ExpenseGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, Long> {
    List<ExpenseGroup> findDistinctByMembersUserIdOrderByCreatedAtDesc(Long userId);
}
