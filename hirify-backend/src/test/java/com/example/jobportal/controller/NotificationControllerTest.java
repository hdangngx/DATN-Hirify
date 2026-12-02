package com.example.jobportal.controller;

import com.example.jobportal.dto.response.NotificationResponse;
import com.example.jobportal.entity.NotificationType;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.NotificationService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = NotificationController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class NotificationControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private NotificationService notificationService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(10L)
                .email("candidate@hirify.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_CANDIDATE")))
                .build();
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("GET /api/v1/notifications - Lấy danh sách thông báo thành công")
    void getNotifications_Success() throws Exception {
        NotificationResponse item = NotificationResponse.builder()
                .id(1L)
                .title("Ứng tuyển thành công")
                .content("Hồ sơ của bạn đã được gửi")
                .type(NotificationType.INTERVIEW)
                .isRead(false)
                .build();

        when(notificationService.getUserNotifications("candidate@hirify.vn", 0, 10))
                .thenReturn(new PageImpl<>(List.of(item)));

        mockMvc.perform(get("/api/v1/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].title").value("Ứng tuyển thành công"));
    }

    @Test
    @DisplayName("GET /api/v1/notifications/unread-count - Lấy số thông báo chưa đọc")
    void getUnreadCount_Success() throws Exception {
        when(notificationService.getUnreadCount("candidate@hirify.vn")).thenReturn(5L);

        mockMvc.perform(get("/api/v1/notifications/unread-count"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(5));
    }

    @Test
    @DisplayName("PATCH /api/v1/notifications/{id}/read & /read-all & DELETE - Thao tác trạng thái thông báo")
    void notificationMutations_Success() throws Exception {
        mockMvc.perform(patch("/api/v1/notifications/1/read"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
        verify(notificationService).markAsRead("candidate@hirify.vn", 1L);

        mockMvc.perform(patch("/api/v1/notifications/read-all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
        verify(notificationService).markAllAsRead("candidate@hirify.vn");

        mockMvc.perform(delete("/api/v1/notifications/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
        verify(notificationService).deleteNotification("candidate@hirify.vn", 1L);
    }
}
