package com.codeclash.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConversationSummaryDto {
    private Long friendId;
    private String username;
    private String displayName;
    private String avatarUrl;
    private boolean isOnline;
    private String lastMessage;
    private Long lastMessageSenderId;
    private LocalDateTime lastMessageAt;
    private long unreadCount;
}

