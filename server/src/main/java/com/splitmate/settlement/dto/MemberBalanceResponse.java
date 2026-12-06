package com.splitmate.settlement.dto;

import java.math.BigDecimal;

public record MemberBalanceResponse(Long userId, String userName,
                                    BigDecimal totalPaid, BigDecimal totalShare,
                                    BigDecimal netBalance) {}
