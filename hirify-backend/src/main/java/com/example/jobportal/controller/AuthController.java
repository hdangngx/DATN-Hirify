package com.example.jobportal.controller;

import com.example.jobportal.dto.request.ChangePasswordRequest;
import com.example.jobportal.dto.request.ForgotPasswordRequest;
import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.dto.request.RefreshTokenRequest;
import com.example.jobportal.dto.request.RegisterRequest;
import com.example.jobportal.dto.request.ResetPasswordRequest;
import com.example.jobportal.dto.request.VerifyOtpRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.AuthResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.dto.response.VerifyOtpResponse;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            return ResponseEntity.badRequest().body(
                AuthResponse.builder().message("Email đã tồn tại trong hệ thống!").build()
            );
        }

        RoleName roleName = RoleName.ROLE_CANDIDATE;
        if (registerRequest.getRole() != null && !registerRequest.getRole().isBlank()) {
            String requestedRole = registerRequest.getRole().trim().toUpperCase();
            if ("ROLE_RECRUITER".equals(requestedRole)) {
                roleName = RoleName.ROLE_RECRUITER;
            } else if (!"ROLE_CANDIDATE".equals(requestedRole)) {
                throw new BadRequestException("Chỉ được đăng ký tài khoản Ứng viên hoặc Nhà tuyển dụng");
            }
        }

        Role userRole = roleRepository.findByName(roleName)
            .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy quyền trong hệ thống!"));

        User user = new User();
        user.setEmail(registerRequest.getEmail());
        user.setPassword(passwordEncoder.encode(registerRequest.getPassword()));
        user.setFullName(registerRequest.getFullName());
        user.setRole(userRole);
        user.setIsActive(true);

        userRepository.save(user);

        return ResponseEntity.ok(
            AuthResponse.builder()
                .message("Đăng ký tài khoản thành công với quyền " + userRole.getName().name())
                .email(user.getEmail())
                .build()
        );
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        User user = userRepository.findByEmail(loginRequest.getEmail())
            .orElseThrow(() -> new RuntimeException("Email không tồn tại!"));

        if (!passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
            return ResponseEntity.badRequest().body(
                AuthResponse.builder().message("Mật khẩu không chính xác!").build()
            );
        }

        if (Boolean.FALSE.equals(user.getIsActive())) {
            return ResponseEntity.badRequest().body(
                AuthResponse.builder().message("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên!").build()
            );
        }

        String accessToken = tokenProvider.generateAccessToken(user.getEmail());
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());

        user.setRefreshToken(refreshToken);
        userRepository.save(user);

        return ResponseEntity.ok(
            AuthResponse.builder()
                .message("Đăng nhập thành công!")
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .email(user.getEmail())
                .build()
        );
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        if (userPrincipal == null) {
            return ResponseEntity.status(401).build();
        }

        User user = userRepository.findByEmail(userPrincipal.getUsername())
            .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin người dùng!"));

        if (Boolean.FALSE.equals(user.getIsActive())) {
            return ResponseEntity.status(403).build();
        }

        return ResponseEntity.ok(
            UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole() != null ? user.getRole().getName().name() : "ROLE_CANDIDATE")
                .build()
        );
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        String refreshToken = request.getRefreshToken();
        if (refreshToken != null && tokenProvider.validateToken(refreshToken)) {
            String email = tokenProvider.getEmailFromToken(refreshToken);
            User user = userRepository.findByEmail(email).orElse(null);

            if (user != null && refreshToken.equals(user.getRefreshToken())) {
                if (Boolean.FALSE.equals(user.getIsActive())) {
                    return ResponseEntity.status(403).body(
                        AuthResponse.builder().message("Tài khoản đã bị khóa").build()
                    );
                }

                String newAccessToken = tokenProvider.generateAccessToken(email);
                return ResponseEntity.ok(
                    AuthResponse.builder()
                        .accessToken(newAccessToken)
                        .refreshToken(refreshToken)
                        .message("Cấp lại Access Token thành công!")
                        .build()
                );
            }
        }

        return ResponseEntity.status(401).body(
            AuthResponse.builder().message("Refresh Token không hợp lệ hoặc đã hết hạn!").build()
        );
    }

    @PostMapping("/logout")
    public ResponseEntity<AuthResponse> logout(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        if (userPrincipal != null) {
            User user = userRepository.findByEmail(userPrincipal.getUsername()).orElse(null);
            if (user != null) {
                user.setRefreshToken(null);
                userRepository.save(user);
            }
        }

        return ResponseEntity.ok(
            AuthResponse.builder().message("Đăng xuất thành công!").build()
        );
    }

    // =========================================================================
    // CÁC ENDPOINT MỚI BỔ SUNG CHO LUỒNG QUÊN / ĐẶT LẠI MẬT KHẨU (PUBLIC)
    // =========================================================================

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Mã OTP xác thực đã được gửi về email của bạn.", null));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody ChangePasswordRequest request) {
        if (userPrincipal == null) {
            throw new UnauthorizedException("Chưa đăng nhập hoặc phiên làm việc không hợp lệ.");
        }
        authService.changePassword(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Đổi mật khẩu thành công!", null));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<ApiResponse<VerifyOtpResponse>> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        VerifyOtpResponse response = authService.verifyOtp(request);
        return ResponseEntity.ok(ApiResponse.success("Xác thực mã OTP thành công!", response));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Đặt lại mật khẩu thành công!", null));
    }
}