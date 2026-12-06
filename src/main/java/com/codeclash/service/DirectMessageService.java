package com.codeclash.service;

import com.codeclash.dto.DirectMessageDto;
import com.codeclash.entity.DirectMessage;
import com.codeclash.entity.FriendRequest;
import com.codeclash.entity.FriendRequestStatus;
import com.codeclash.entity.User;
import com.codeclash.repository.DirectMessageRepository;
import com.codeclash.repository.FriendRequestRepository;
import com.codeclash.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DirectMessageService {

    private final DirectMessageRepository directMessageRepository;
    private final FriendRequestRepository friendRequestRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional(readOnly = true)
    public List<DirectMessageDto> getConversation(String username, Long friendId) {
        User current = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        verifyFriendship(current.getId(), friendId);

        return directMessageRepository.findConversation(current.getId(), friendId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public DirectMessageDto sendMessage(String username, Long friendId, String rawContent) {
        User current = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        User friend = userRepository.findById(friendId)
                .orElseThrow(() -> new RuntimeException("Friend not found"));

        verifyFriendship(current.getId(), friendId);

        String content = rawContent == null ? "" : rawContent.trim();
        if (content.isEmpty()) {
            throw new IllegalArgumentException("Message content cannot be empty");
        }
        if (content.length() > 2000) {
            throw new IllegalArgumentException("Message cannot exceed 2000 characters");
        }

        DirectMessage saved = directMessageRepository.save(DirectMessage.builder()
                .sender(current)
                .receiver(friend)
                .content(content)
                .createdAt(LocalDateTime.now())
                .build());

        DirectMessageDto dto = toDto(saved);
        long minId = Math.min(current.getId(), friendId);
        long maxId = Math.max(current.getId(), friendId);
        messagingTemplate.convertAndSend("/topic/chat/" + minId + "-" + maxId, dto);
        return dto;
    }

    private void verifyFriendship(Long userId, Long friendId) {
        if (userId.equals(friendId)) {
            throw new SecurityException("Cannot chat with yourself");
        }
        FriendRequest relation = friendRequestRepository.findRelationshipBetweenUsers(userId, friendId)
                .orElseThrow(() -> new SecurityException("You are not authorized to access this conversation"));
        if (!FriendRequestStatus.ACCEPTED.equals(relation.getStatus())) {
            throw new SecurityException("Only accepted squad friends can chat");
        }
    }

    private DirectMessageDto toDto(DirectMessage msg) {
        return DirectMessageDto.builder()
                .id(msg.getId())
                .senderId(msg.getSender().getId())
                .senderUsername(msg.getSender().getUsername())
                .senderDisplayName(msg.getSender().getDisplayName())
                .receiverId(msg.getReceiver().getId())
                .content(msg.getContent())
                .createdAt(msg.getCreatedAt())
                .build();
    }
}

