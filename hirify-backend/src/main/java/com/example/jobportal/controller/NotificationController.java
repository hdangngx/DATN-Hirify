package com.example.jobportal.controller;

import com.example.jobportal.dto.response.*;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<ApiResponse<org.springframework.data.domain.Page<NotificationResponse>>> getNotifications(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông báo thành công",
                notificationService.getUserNotifications(principal.getUsername(), page, size)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success("Lấy số thông báo chưa đọc thành công",
                notificationService.getUnreadCount(principal.getUsername())));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@AuthenticationPrincipal UserPrincipal principal,
                                                         @PathVariable Long id) {
        notificationService.markAsRead(principal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu thông báo", null));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead(@AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markAllAsRead(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu tất cả thông báo", null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@AuthenticationPrincipal UserPrincipal principal,
                                                     @PathVariable Long id) {
        notificationService.deleteNotification(principal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa thông báo", null));
    }
}
