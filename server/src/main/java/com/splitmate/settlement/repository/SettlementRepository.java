package com.splitmate.settlement.repository;

import com.splitmate.settlement.entity.Settlement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SettlementRepository extends JpaRepository<Settlement, Long> {
    List<Settlement> findByGroupIdOrderByPaymentDateDescCreatedAtDesc(Long groupId);
}
