package com.example.jobportal.service;

public interface ChatRateLimiterService {

    /**
     * Kiểm tra giới hạn tần suất gọi API Chatbot theo User và Client IP.
     * Ném RateLimitExceededException (HTTP 429) nếu vượt ngưỡng cho phép.
     *
     * @param userEmail Email người dùng đã xác thực
     * @param clientIp  Địa chỉ IP của client
     */
    void checkChatRateLimit(String userEmail, String clientIp);
}