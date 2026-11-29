package com.nadia.tasker.controller;

import com.nadia.tasker.dto.AuthDtos.ChangePasswordRequest;
import com.nadia.tasker.dto.AuthDtos.UpdateProfileRequest;
import com.nadia.tasker.dto.AuthDtos.UserResponse;
import com.nadia.tasker.security.AuthUser;
import com.nadia.tasker.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public UserResponse me(@AuthenticationPrincipal AuthUser user) {
        return userService.me(user.id());
    }

    @PutMapping
    public UserResponse updateProfile(@AuthenticationPrincipal AuthUser user,
                                      @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(user.id(), request);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthUser user,
                               @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(user.id(), request);
    }
}
