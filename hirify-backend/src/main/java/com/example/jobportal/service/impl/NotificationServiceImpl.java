package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.NotificationResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.NotificationRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class NotificationServiceImpl implements NotificationService {
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public Notification createNotification(User recipient, String title, String content,
                                           NotificationType type, Long referenceId, String referenceUrl) {
        return notificationRepository.save(Notification.builder()
                .user(recipient).title(title).content(content).type(type)
                .referenceId(referenceId).referenceUrl(referenceUrl).isRead(false).build());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getUserNotifications(String userEmail, int page, int size) {
        User user = getUser(userEmail);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, Math.min(size, 50)));
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(this::map);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(String userEmail) {
        return notificationRepository.countByUserIdAndIsReadFalse(getUser(userEmail).getId());
    }

    @Override
    @Transactional
    public void markAsRead(String userEmail, Long notificationId) {
        Notification notification = getOwnedNotification(userEmail, notificationId);
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional
    public void markAllAsRead(String userEmail) {
        notificationRepository.markAllAsRead(getUser(userEmail).getId());
    }

    @Override
    @Transactional
    public void deleteNotification(String userEmail, Long notificationId) {
        notificationRepository.delete(getOwnedNotification(userEmail, notificationId));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    private Notification getOwnedNotification(String email, Long id) {
        User user = getUser(email);
        return notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Thông báo", "id", id));
    }

    private NotificationResponse map(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId()).title(n.getTitle()).content(n.getContent())
                .type(n.getType()).referenceId(n.getReferenceId())
                .referenceUrl(n.getReferenceUrl()).isRead(n.getIsRead())
                .createdAt(n.getCreatedAt()).build();
    }
}
