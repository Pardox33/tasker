package com.nadia.tasker.security;

/** The logged-in user, read from the JWT. Use it with @AuthenticationPrincipal in the controllers. */
public record AuthUser(Long id, String email) {
}
