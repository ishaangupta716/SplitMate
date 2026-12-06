package com.splitmate.auth.dto;

import com.splitmate.user.dto.UserResponse;

public record AuthResponse(
    String tokenType,
    String accessToken,
    long expiresIn,
    UserResponse user
) {}
