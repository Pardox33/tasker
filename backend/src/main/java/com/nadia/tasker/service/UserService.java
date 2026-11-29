package com.nadia.tasker.service;

import com.nadia.tasker.dto.AuthDtos.ChangePasswordRequest;
import com.nadia.tasker.dto.AuthDtos.UpdateProfileRequest;
import com.nadia.tasker.dto.AuthDtos.UserResponse;
import com.nadia.tasker.entity.User;
import com.nadia.tasker.exception.ApiException;
import com.nadia.tasker.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    private User find(Long userId) {
        return users.findById(userId).orElseThrow(() -> ApiException.unauthorized("User not found"));
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return Mapper.user(find(userId));
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = find(userId);
        String email = AuthService.normalizeEmail(request.email());
        if (!email.equals(user.getEmail()) && users.existsByEmail(email)) {
            throw ApiException.conflict("This email is already used");
        }
        user.setName(request.name().trim());
        user.setEmail(email);
        return Mapper.user(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = find(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("The current password is incorrect");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw ApiException.badRequest("The new password must be different");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }
}
