package com.example.jobportal.controller;

import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.AuthService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean private UserRepository userRepository;
    @MockitoBean private RoleRepository roleRepository;
    @MockitoBean private PasswordEncoder passwordEncoder;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private AuthService authService;

    @Test
    @DisplayName("POST /api/v1/auth/login - Đăng nhập thành công trả về HTTP 200 và Access Token")
    void login_Returns200AndTokens() throws Exception {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("candidate@hirify.vn");
        loginRequest.setPassword("Password123!");

        Role candidateRole = Role.builder().name(RoleName.ROLE_CANDIDATE).build();
        User user = User.builder()
                .email("candidate@hirify.vn")
                .password("encoded_pass")
                .role(candidateRole)
                .isActive(true)
                .build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Password123!", "encoded_pass")).thenReturn(true);
        when(tokenProvider.generateAccessToken(anyString())).thenReturn("mocked_access_token");
        when(tokenProvider.generateRefreshToken(anyString())).thenReturn("mocked_refresh_token");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("mocked_access_token"))
                .andExpect(jsonPath("$.email").value("candidate@hirify.vn"));
    }

    @Test
    @DisplayName("POST /api/v1/auth/login - Validation error khi thiếu Email")
    void login_MissingEmail_Returns400() throws Exception {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setPassword("Password123!");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isBadRequest());
    }
}