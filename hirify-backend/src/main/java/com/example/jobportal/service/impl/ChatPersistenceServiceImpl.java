package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.entity.ChatMessage;
import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ChatMessageRepository;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.ChatPersistenceService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings({"null", "unchecked"})
public class ChatPersistenceServiceImpl implements ChatPersistenceService {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional(readOnly = true)
    public void validateSessionOwnership(String userEmail, Long sessionId) {
        if (sessionId == null) return;
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        ChatSession session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));
        if (!session.getUser().getId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Bạn không có quyền truy cập hoặc tiếp tục phiên hội thoại này!");
        }
    }

    @Override
    @Transactional
    public Long saveChatSession(String userEmail, Long sessionId, String userMessage, String aiReply) {
        if (userEmail == null || userEmail.isBlank()) return null;
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        ChatSession session = null;
        if (sessionId != null) {
            session = chatSessionRepository.findById(sessionId)
                    .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));
            if (!session.getUser().getId().equals(user.getId())) {
                throw new UnauthorizedException("Bạn không có quyền cập nhật phiên hội thoại này!");
            }
        }

        if (session == null) {
            session = ChatSession.builder()
                    .user(user)
                    .title(userMessage.length() > 50 ? userMessage.substring(0, 47) + "..." : userMessage)
                    .messages("[]")
                    .build();
        }

        try {
            // Lưu session trước để có ID nếu là session mới
            session = chatSessionRepository.save(session);

            // 1. Lưu từng tin nhắn vào bảng chuẩn hóa chat_messages (Mục 3.1 & 3.2)
            ChatMessage userMsg = ChatMessage.builder()
                    .session(session)
                    .sender("USER")
                    .content(userMessage)
                    .build();

            ChatMessage aiMsg = ChatMessage.builder()
                    .session(session)
                    .sender("AI")
                    .content(aiReply)
                    .build();

            chatMessageRepository.saveAll(List.of(userMsg, aiMsg));

            // 2. Đồng bộ cột JSON cũ của bảng chat_sessions để giữ tương thích ngược
            List<Map<String, String>> history = new ArrayList<>();
            if (session.getMessages() != null && !session.getMessages().isBlank()) {
                try {
                    history = objectMapper.readValue(session.getMessages(), List.class);
                } catch (Exception ignored) {}
            }
            Map<String, String> userEntry = new HashMap<>();
            userEntry.put("sender", "USER");
            userEntry.put("content", userMessage);
            history.add(userEntry);

            Map<String, String> aiEntry = new HashMap<>();
            aiEntry.put("sender", "AI");
            aiEntry.put("content", aiReply);
            history.add(aiEntry);

            session.setMessages(objectMapper.writeValueAsString(history));
            ChatSession saved = chatSessionRepository.save(session);
            return saved.getId();
        } catch (Exception e) {
            log.error("Lỗi khi lưu lịch sử chat trong Transaction:", e);
            return session.getId();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, String>> loadChatHistory(String userEmail, Long sessionId) {
        if (userEmail == null || userEmail.isBlank() || sessionId == null) return new ArrayList<>();
        try {
            ChatSession session = chatSessionRepository.findById(sessionId)
                    .filter(s -> s.getUser() != null && userEmail.equalsIgnoreCase(s.getUser().getEmail()))
                    .orElse(null);
            if (session == null) return new ArrayList<>();

            // 1. Ưu tiên đọc từ bảng chat_messages chuẩn hóa (được sắp xếp theo ID tăng dần)
            List<ChatMessage> dbMessages = chatMessageRepository.findBySessionIdOrderByIdAsc(sessionId);
            if (dbMessages != null && !dbMessages.isEmpty()) {
                return dbMessages.stream()
                        .map(m -> {
                            Map<String, String> map = new HashMap<>();
                            map.put("sender", m.getSender());
                            map.put("content", m.getContent());
                            return map;
                        })
                        .collect(Collectors.toList());
            }

            // 2. Fallback sang cột JSON cũ nếu chưa có bản ghi trong bảng mới
            if (session.getMessages() != null && !session.getMessages().isBlank()) {
                try {
                    return (List<Map<String, String>>) objectMapper.readValue(session.getMessages(), List.class);
                } catch (Exception e) {
                    log.error("Lỗi khi giải mã danh sách tin nhắn cũ:", e);
                }
            }
            return new ArrayList<>();
        } catch (Exception e) {
            log.error("Lỗi khi tải lịch sử chat theo sessionId:", e);
            return new ArrayList<>();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ChatSessionResponse> getUserChatSessions(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 50 : size;
        Pageable pageable = PageRequest.of(safePage, safeSize);
        Page<ChatSession> sessions = chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId(), pageable);
        return sessions.map(session -> ChatSessionResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public ChatSessionDetailResponse getChatSessionDetail(String userEmail, Long sessionId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        ChatSession session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));
        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Bạn không có quyền truy cập phiên hội thoại này!");
        }

        List<Map<String, String>> messagesList = new ArrayList<>();
        List<ChatMessage> dbMessages = chatMessageRepository.findBySessionIdOrderByIdAsc(sessionId);
        if (dbMessages != null && !dbMessages.isEmpty()) {
            for (ChatMessage m : dbMessages) {
                Map<String, String> map = new HashMap<>();
                map.put("id", String.valueOf(m.getId()));
                map.put("sender", m.getSender());
                map.put("content", m.getContent());
                if (m.getFeedback() != null) map.put("feedback", m.getFeedback());
                messagesList.add(map);
            }
        } else if (session.getMessages() != null && !session.getMessages().isBlank()) {
            try {
                messagesList = objectMapper.readValue(session.getMessages(), List.class);
            } catch (Exception e) {
                log.error("Lỗi khi đọc danh sách tin nhắn từ phiên chat:", e);
            }
        }

        return ChatSessionDetailResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .messages(messagesList)
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build();
    }

    @Override
    @Transactional
    public void deleteChatSession(String userEmail, Long sessionId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        ChatSession session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));
        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Bạn không có quyền xóa phiên hội thoại này!");
        }

        // 👉 Xóa toàn bộ tin nhắn con trước để không vi phạm Foreign Key Constraint
        chatMessageRepository.deleteBySessionId(sessionId);

        // Sau đó xóa phiên hội thoại
        chatSessionRepository.delete(session);
    }

    @Override
    @Transactional
    public Long getOrCreateSessionId(String userEmail, Long sessionId, String firstUserMessage) {
        if (sessionId != null) {
            validateSessionOwnership(userEmail, sessionId);
            return sessionId;
        }
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        String title = (firstUserMessage != null && firstUserMessage.length() > 50)
                ? firstUserMessage.substring(0, 47) + "..."
                : (firstUserMessage != null && !firstUserMessage.isBlank() ? firstUserMessage : "Phiên hội thoại mới");

        ChatSession session = ChatSession.builder()
                .user(user)
                .title(title)
                .messages("[]")
                .build();
        return chatSessionRepository.save(session).getId();
    }

    @Override
    @Transactional
    public void recordFeedback(String userEmail, Long messageId, String feedback, String note) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        ChatMessage message = chatMessageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Tin nhắn", "id", messageId));

        // Kiểm tra quyền sở hữu phiên hội thoại (chống IDOR)
        if (!message.getSession().getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Bạn không có quyền đánh giá tin nhắn trong phiên hội thoại này!");
        }

        // Chỉ cho phép đánh giá tin nhắn do AI tạo ra
        if (!"AI".equalsIgnoreCase(message.getSender())) {
            throw new BadRequestException("Chỉ có thể gửi đánh giá phản hồi đối với tin nhắn của AI.");
        }

        message.setFeedback(feedback.toUpperCase());
        message.setFeedbackNote(note != null && !note.isBlank() ? note.trim() : null);
        chatMessageRepository.save(message);
        log.info("[AI Feedback] User '{}' đánh giá tin nhắn #{} là '{}'", userEmail, messageId, feedback);
    }

    @Override
    @Transactional(readOnly = true)
    public Long getLatestAiMessageId(Long sessionId) {
        if (sessionId == null) return null;
        List<ChatMessage> msgs = chatMessageRepository.findBySessionIdOrderByIdAsc(sessionId);
        if (msgs == null || msgs.isEmpty()) return null;
        for (int i = msgs.size() - 1; i >= 0; i--) {
            if ("AI".equalsIgnoreCase(msgs.get(i).getSender())) {
                return msgs.get(i).getId();
            }
        }
        return null;
    }
}