package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.NotificationResponse;
import com.example.jobportal.entity.Notification;
import com.example.jobportal.entity.NotificationType;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.NotificationRepository;
import com.example.jobportal.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class NotificationServiceImplTest {

    @Mock private NotificationRepository notificationRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private NotificationServiceImpl notificationService;

    private User user;
    private Notification notification;

    @BeforeEach
    void setUp() {
        user = User.builder().id(10L).email("candidate@hirify.vn").fullName("Ứng viên A").build();
        notification = Notification.builder()
                .id(100L)
                .user(user)
                .title("Mời phỏng vấn")
                .content("Bạn có lịch phỏng vấn mới")
                .type(NotificationType.INTERVIEW)
                .referenceId(55L)
                .referenceUrl("/candidate/applications")
                .isRead(false)
                .build();
    }

    @Test
    @DisplayName("Tạo thông báo mới thành công")
    void createNotification_Success() {
        when(notificationRepository.save(any(Notification.class))).thenReturn(notification);

        Notification created = notificationService.createNotification(
                user, "Mời phỏng vấn", "Bạn có lịch phỏng vấn mới",
                NotificationType.INTERVIEW, 55L, "/candidate/applications"
        );

        assertThat(created.getId()).isEqualTo(100L);
        assertThat(created.getIsRead()).isFalse();
        verify(notificationRepository).save(any(Notification.class));
    }

    @Test
    @DisplayName("Lấy danh sách thông báo theo trang cho người dùng")
    void getUserNotifications_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(notificationRepository.findByUserIdOrderByCreatedAtDesc(eq(10L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(notification)));

        Page<NotificationResponse> page = notificationService.getUserNotifications("candidate@hirify.vn", 0, 10);

        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).getTitle()).isEqualTo("Mời phỏng vấn");
    }

    @Test
    @DisplayName("Đếm số lượng thông báo chưa đọc")
    void getUnreadCount_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(notificationRepository.countByUserIdAndIsReadFalse(10L)).thenReturn(3L);

        assertThat(notificationService.getUnreadCount("candidate@hirify.vn")).isEqualTo(3L);
    }

    @Test
    @DisplayName("Đánh dấu đã đọc thông báo thuộc sở hữu")
    void markAsRead_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndUserId(100L, 10L)).thenReturn(Optional.of(notification));

        notificationService.markAsRead("candidate@hirify.vn", 100L);

        assertThat(notification.getIsRead()).isTrue();
        verify(notificationRepository).save(notification);
    }

    @Test
    @DisplayName("Từ chối đánh dấu đã đọc nếu thông báo không thuộc về người dùng")
    void markAsRead_NotOwned_ThrowsNotFound() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndUserId(999L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> notificationService.markAsRead("candidate@hirify.vn", 999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("Đánh dấu tất cả thông báo là đã đọc và xóa thông báo")
    void markAllAndDelete_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndUserId(100L, 10L)).thenReturn(Optional.of(notification));

        notificationService.markAllAsRead("candidate@hirify.vn");
        verify(notificationRepository).markAllAsRead(10L);

        notificationService.deleteNotification("candidate@hirify.vn", 100L);
        verify(notificationRepository).delete(notification);
    }
}
