package com.splitmate.user.controller;

import com.splitmate.security.UserPrincipal;
import com.splitmate.user.dto.UserResponse;
import com.splitmate.user.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserResponse getCurrentUser(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return userService.getCurrentUser(principal);
    }
}
