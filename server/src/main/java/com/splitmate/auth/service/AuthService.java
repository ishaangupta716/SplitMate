package com.splitmate.auth.service;

import com.splitmate.auth.dto.AuthResponse;
import com.splitmate.auth.dto.LoginRequest;
import com.splitmate.auth.dto.RegisterRequest;
import com.splitmate.common.exception.DuplicateEmailException;
import com.splitmate.security.JwtService;
import com.splitmate.security.UserPrincipal;
import com.splitmate.user.dto.UserResponse;
import com.splitmate.user.entity.Role;
import com.splitmate.user.entity.User;
import com.splitmate.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final long expirationMillis;

    public AuthService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService,
        @Value("${app.jwt.expiration-ms}") long expirationMillis
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.expirationMillis = expirationMillis;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateEmailException("An account with this email already exists");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.USER);

        User savedUser = userRepository.save(user);
        UserPrincipal principal = UserPrincipal.from(savedUser);

        return new AuthResponse(
            "Bearer",
            jwtService.generateToken(principal),
            expirationMillis / 1000,
            UserResponse.from(savedUser)
        );
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                normalizedEmail, request.password()
            )
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(); // Authentication already verified the account.

        return new AuthResponse(
            "Bearer",
            jwtService.generateToken(UserPrincipal.from(user)),
            expirationMillis / 1000,
            UserResponse.from(user)
        );
    }
}
