package com.example.jobportal.exception;

import com.example.jobportal.controller.PublicHomeController;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.PublicHomeService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicHomeController.class)
@AutoConfigureMockMvc(addFilters = false)
class GlobalExceptionHandlerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private PublicHomeService publicHomeService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @Test
    @DisplayName("Đường dẫn không tồn tại trả về HTTP 404 với cấu trúc ApiResponse chuẩn")
    void nonExistentRoute_ReturnsNotFoundWithApiResponse() throws Exception {
        mockMvc.perform(get("/api/v1/duong-dan-khong-ton-tai"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("DataIntegrityViolationException liên quan interviews trả HTTP 409 với thông báo thân thiện, không lộ SQL")
    void dataIntegrityViolation_InterviewsFk_ReturnsConflictWithoutSql() throws Exception {
        RuntimeException sqlCause = new RuntimeException(
                "ERROR: update or delete on table \"applications\" violates foreign key constraint \"interviews_application_id_fkey\" on table \"interviews\""
        );
        when(publicHomeService.getHomeStats()).thenThrow(new DataIntegrityViolationException("could not execute statement", sqlCause));

        mockMvc.perform(get("/api/v1/home/stats"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ConflictException.JOB_HAS_RELATED_INTERVIEWS))
                .andExpect(jsonPath("$.message").value(not(containsString("fkey"))))
                .andExpect(jsonPath("$.message").value(not(containsString("applications"))));
    }

    @Test
    @DisplayName("DataIntegrityViolationException khác trả HTTP 409 với thông báo chung, không lộ SQL/tên bảng")
    void dataIntegrityViolation_OtherFk_ReturnsConflictWithoutSqlLeak() throws Exception {
        RuntimeException sqlCause = new RuntimeException(
                "ERROR: violates foreign key constraint \"fk_custom_secret_table\" on table \"internal_audit\""
        );
        when(publicHomeService.getHomeStats()).thenThrow(new DataIntegrityViolationException("JDBC error", sqlCause));

        mockMvc.perform(get("/api/v1/home/stats"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Không thể thực hiện thao tác do dữ liệu đang có liên kết với bản ghi khác trong hệ thống."))
                .andExpect(jsonPath("$.message").value(not(containsString("internal_audit"))))
                .andExpect(jsonPath("$.message").value(not(containsString("fk_custom_secret_table"))));
    }
}
