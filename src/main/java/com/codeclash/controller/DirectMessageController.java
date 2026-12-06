package com.codeclash.controller;

import com.codeclash.entity.User;
import com.codeclash.service.DirectMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class DirectMessageController {

    private final DirectMessageService directMessageService;

    @GetMapping("/conversations")
    public ResponseEntity<?> getConversations(Authentication auth) {
        try {
            User current = (User) auth.getPrincipal();
            return ResponseEntity.ok(directMessageService.getConversations(current.getUsername()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{friendId}")
    public ResponseEntity<?> getConversation(Authentication auth, @PathVariable Long friendId) {
        try {
            User current = (User) auth.getPrincipal();
            return ResponseEntity.ok(directMessageService.getConversation(current.getUsername(), friendId));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{friendId}")
    public ResponseEntity<?> sendMessage(
            Authentication auth,
            @PathVariable Long friendId,
            @RequestBody Map<String, String> body
    ) {
        try {
            User current = (User) auth.getPrincipal();
            String content = body != null ? body.get("content") : null;
            return ResponseEntity.ok(directMessageService.sendMessage(current.getUsername(), friendId, content));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{friendId}/read")
    public ResponseEntity<?> markAsRead(Authentication auth, @PathVariable Long friendId) {
        try {
            User current = (User) auth.getPrincipal();
            directMessageService.markAsRead(current.getUsername(), friendId);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
