package com.codeclash.controller;

import com.codeclash.dto.ChangePasswordRequest;
import com.codeclash.dto.UpdateProfileRequest;
import com.codeclash.entity.User;
import com.codeclash.security.JwtUtil;
import com.codeclash.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final JwtUtil jwtUtil;

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(userService.getUserByUsername(user.getUsername()));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(userService.getDashboard(user.getUsername()));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(Authentication auth, @RequestBody UpdateProfileRequest request) {
        try {
            User user = (User) auth.getPrincipal();
            User updated = userService.updateProfile(user.getUsername(), request);
            String freshToken = jwtUtil.generateToken(updated.getUsername());
            return ResponseEntity.ok(Map.of(
                    "user", updated,
                    "token", freshToken,
                    "username", updated.getUsername(),
                    "displayName", updated.getDisplayName() != null ? updated.getDisplayName() : updated.getUsername(),
                    "email", updated.getEmail(),
                    "mobileNumber", updated.getMobileNumber() != null ? updated.getMobileNumber() : "",
                    "avatarUrl", updated.getAvatarUrl() != null ? updated.getAvatarUrl() : ""
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(Authentication auth, @RequestBody ChangePasswordRequest request) {
        try {
            User user = (User) auth.getPrincipal();
            userService.changePassword(user.getUsername(), request);
            return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/check-in")
    public ResponseEntity<?> checkIn(Authentication auth) {
        try {
            User user = (User) auth.getPrincipal();
            int totalCoins = userService.checkIn(user.getUsername());
            return ResponseEntity.ok(Map.of(
                    "message", "Check-in successful! +30 Coins",
                    "reward", 30,
                    "totalCoins", totalCoins
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
