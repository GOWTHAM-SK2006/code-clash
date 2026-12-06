package com.codeclash.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DirectMessageDto {
    private Long id;
    private Long senderId;
    private String senderUsername;
    private String senderDisplayName;
    private Long receiverId;
    private String content;
    private LocalDateTime createdAt;
}

