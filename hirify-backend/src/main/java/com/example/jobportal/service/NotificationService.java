package com.example.jobportal.service;

import com.example.jobportal.dto.response.NotificationResponse;
import com.example.jobportal.entity.Notification;
import com.example.jobportal.entity.NotificationType;
import com.example.jobportal.entity.User;
import org.springframework.data.domain.Page;

public interface NotificationService {
    Notification createNotification(User recipient, String title, String content,
                                    NotificationType type, Long referenceId, String referenceUrl);
    Page<NotificationResponse> getUserNotifications(String userEmail, int page, int size);
    long getUnreadCount(String userEmail);
    void markAsRead(String userEmail, Long notificationId);
    void markAllAsRead(String userEmail);
    void deleteNotification(String userEmail, Long notificationId);
}
