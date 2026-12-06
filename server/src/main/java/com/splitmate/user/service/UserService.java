package com.splitmate.user.service;

import com.splitmate.security.UserPrincipal;
import com.splitmate.user.dto.UserResponse;
import com.splitmate.user.repository.UserRepository;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserResponse getCurrentUser(UserPrincipal principal) {
        return userRepository.findById(principal.id())
            .map(UserResponse::from)
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }
}
