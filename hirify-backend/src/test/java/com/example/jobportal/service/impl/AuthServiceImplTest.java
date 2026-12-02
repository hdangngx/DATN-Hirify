package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.ChangePasswordRequest;
import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.dto.request.RegisterRequest;
import com.example.jobportal.dto.response.AuthResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.EmailService;
import com.example.jobportal.service.OtpStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private OtpStorageService otpStorageService;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private AuthServiceImpl authService;

    private User sampleUser;
    private Role candidateRole;

    @BeforeEach
    void setUp() {
        candidateRole = Role.builder()
                .id(1L)
                .name(RoleName.ROLE_CANDIDATE)
                .description("Quyền Ứng viên")
                .build();

        sampleUser = User.builder()
                .id(10L)
                .email("candidate@hirify.vn")
                .password("encoded_password")
                .fullName("Nguyễn Văn A")
                .role(candidateRole)
                .isActive(true)
                .build();
    }

    @Test
    @DisplayName("Login thành công khi email và password đúng")
    void login_Success() {
        LoginRequest request = new LoginRequest();
        request.setEmail("candidate@hirify.vn");
        request.setPassword("Password123!");

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Password123!", "encoded_password")).thenReturn(true);
        when(tokenProvider.generateAccessToken("candidate@hirify.vn")).thenReturn("access_token_mock");
        when(tokenProvider.generateRefreshToken("candidate@hirify.vn")).thenReturn("refresh_token_mock");

        AuthResponse response = authService.login(request);

        assertThat(response).isNotNull();
        assertThat(response.getAccessToken()).isEqualTo("access_token_mock");
        assertThat(response.getRefreshToken()).isEqualTo("refresh_token_mock");
        assertThat(response.getEmail()).isEqualTo("candidate@hirify.vn");

        verify(userRepository, times(1)).save(sampleUser);
    }

    @Test
    @DisplayName("Login thất bại khi email không tồn tại")
    void login_EmailNotFound_ThrowsException() {
        LoginRequest request = new LoginRequest();
        request.setEmail("notfound@hirify.vn");
        request.setPassword("Password123!");

        when(userRepository.findByEmail("notfound@hirify.vn")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Email không tồn tại!");
    }

    @Test
    @DisplayName("Login thất bại khi tài khoản bị khóa (isActive = false)")
    void login_UserLocked_ThrowsBadRequestException() {
        sampleUser.setIsActive(false);

        LoginRequest request = new LoginRequest();
        request.setEmail("candidate@hirify.vn");
        request.setPassword("Password123!");

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Password123!", "encoded_password")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Tài khoản đã bị khóa");
    }

    @Test
    @DisplayName("Đăng ký tài khoản CANDIDATE thành công")
    void register_Candidate_Success() {
        RegisterRequest request = new RegisterRequest();
        request.setEmail("newuser@hirify.vn");
        request.setPassword("Password123!");
        request.setFullName("Lê Văn B");
        request.setRole("ROLE_CANDIDATE");

        when(userRepository.existsByEmail("newuser@hirify.vn")).thenReturn(false);
        when(roleRepository.findByName(RoleName.ROLE_CANDIDATE)).thenReturn(Optional.of(candidateRole));
        when(passwordEncoder.encode("Password123!")).thenReturn("encoded_pass");

        AuthResponse response = authService.register(request);

        assertThat(response).isNotNull();
        assertThat(response.getMessage()).contains("xác thực OTP");

        verify(userRepository, never()).save(any(User.class));
        verify(otpStorageService).savePendingRegistration(
                eq("newuser@hirify.vn"),
                eq("encoded_pass"),
                eq("Lê Văn B"),
                eq("ROLE_CANDIDATE")
        );
        verify(otpStorageService).saveOtp(eq("newuser@hirify.vn"), anyString());
        verify(emailService).sendRegistrationOtpEmail(eq("newuser@hirify.vn"), anyString());
    }

    @Test
    @DisplayName("Đăng ký thất bại do email đã được sử dụng")
    void register_DuplicateEmail_ThrowsException() {
        RegisterRequest request = new RegisterRequest();
        request.setEmail("candidate@hirify.vn");

        when(userRepository.existsByEmail("candidate@hirify.vn")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Email đã được sử dụng!");
    }

    @Test
    @DisplayName("Đổi mật khẩu thu hồi refreshToken cũ (DEF-02 / TC-REG-01)")
    void changePassword_ClearsRefreshToken() {
        sampleUser.setRefreshToken("old_refresh_token");
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("Password123!");
        request.setNewPassword("NewPass123!");

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Password123!", "encoded_password")).thenReturn(true);
        when(passwordEncoder.matches("NewPass123!", "encoded_password")).thenReturn(false);
        when(passwordEncoder.encode("NewPass123!")).thenReturn("encoded_new_password");

        authService.changePassword("candidate@hirify.vn", request);

        assertThat(sampleUser.getPassword()).isEqualTo("encoded_new_password");
        assertThat(sampleUser.getRefreshToken()).isNull();
        verify(userRepository).save(sampleUser);
    }

    @Test
    @DisplayName("Lấy thông tin người dùng hiện tại (getCurrentUser)")
    void getCurrentUser_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));

        UserResponse userResponse = authService.getCurrentUser("candidate@hirify.vn");

        assertThat(userResponse).isNotNull();
        assertThat(userResponse.getEmail()).isEqualTo("candidate@hirify.vn");
        assertThat(userResponse.getRole()).isEqualTo("ROLE_CANDIDATE");
    }
}