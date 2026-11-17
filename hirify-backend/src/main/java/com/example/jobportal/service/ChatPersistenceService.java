package com.example.jobportal.service;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;

public interface ChatPersistenceService {

    /**
     * Xác thực quyền sở hữu phiên hội thoại (chống IDOR). Ném ngoại lệ nếu không có quyền.
     */
    void validateSessionOwnership(String userEmail, Long sessionId);

    /**
     * Lưu tin nhắn của User và AI vào CSDL (bảng chat_sessions và chat_messages) trong một Transaction an toàn.
     */
    Long saveChatSession(String userEmail, Long sessionId, String userMessage, String aiReply);

    /**
     * Tải lịch sử tin nhắn của một phiên hội thoại (ưu tiên chat_messages, fallback sang chat_sessions.messages).
     */
    List<Map<String, String>> loadChatHistory(String userEmail, Long sessionId);

    /**
     * Lấy danh sách các phiên trò chuyện của người dùng có phân trang.
     */
    Page<ChatSessionResponse> getUserChatSessions(String userEmail, int page, int size);

    /**
     * Lấy chi tiết các tin nhắn trong một phiên hội thoại cụ thể.
     */
    ChatSessionDetailResponse getChatSessionDetail(String userEmail, Long sessionId);

    /**
     * Xóa một phiên hội thoại và toàn bộ tin nhắn liên quan.
     */
    void deleteChatSession(String userEmail, Long sessionId);

    /**
     * Xác thực quyền hoặc khởi tạo session mới ngay từ đầu để có sessionId gửi event meta cho Client
     */
    Long getOrCreateSessionId(String userEmail, Long sessionId, String firstUserMessage);

    /**
     * Ghi nhận phản hồi chất lượng (GOOD/BAD/Lý do) cho một tin nhắn AI cụ thể (chống IDOR).
     */
    void recordFeedback(String userEmail, Long messageId, String feedback, String note);

    /**
     * Lấy ID của tin nhắn AI mới nhất trong phiên hội thoại
     */
    Long getLatestAiMessageId(Long sessionId);
    
}