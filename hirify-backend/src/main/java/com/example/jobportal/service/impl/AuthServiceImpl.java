package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.ChangePasswordRequest;
import com.example.jobportal.dto.request.ForgotPasswordRequest;
import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.dto.request.RegisterRequest;
import com.example.jobportal.dto.request.ResetPasswordRequest;
import com.example.jobportal.dto.request.VerifyOtpRequest;
import com.example.jobportal.dto.response.AuthResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.dto.response.VerifyOtpResponse;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.AuthService;
import com.example.jobportal.service.EmailService;
import com.example.jobportal.service.OtpStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final OtpStorageService otpStorageService;
    private final EmailService emailService;

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email không tồn tại!"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Mật khẩu không chính xác!");
        }

        if (Boolean.FALSE.equals(user.getIsActive())) {
            throw new BadRequestException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên!");
        }

        String accessToken = tokenProvider.generateAccessToken(user.getEmail());
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());
        user.setRefreshToken(refreshToken);
        userRepository.save(user);

        return AuthResponse.builder()
                .message("Đăng nhập thành công!")
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .email(user.getEmail())
                .build();
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã được sử dụng!");
        }

        RoleName targetRoleName = RoleName.ROLE_CANDIDATE;
        if (request.getRole() != null && !request.getRole().isBlank()) {
            String requestedRole = request.getRole().trim().toUpperCase();
            if ("ROLE_RECRUITER".equals(requestedRole)) {
                targetRoleName = RoleName.ROLE_RECRUITER;
            } else if (!"ROLE_CANDIDATE".equals(requestedRole)) {
                throw new BadRequestException(
                        "Chỉ được đăng ký tài khoản Ứng viên hoặc Nhà tuyển dụng"
                );
            }
        }

        Role userRole = roleRepository.findByName(targetRoleName)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy quyền trong hệ thống!"));

        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role(userRole)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);
        String accessToken = tokenProvider.generateAccessToken(savedUser.getEmail());

        return AuthResponse.builder()
                .message("Đăng ký tài khoản thành công!")
                .accessToken(accessToken)
                .email(savedUser.getEmail())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));
        return mapToUserResponse(user);
    }

    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", request.getEmail()));

        if (Boolean.FALSE.equals(user.getIsActive())) {
            throw new BadRequestException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên!");
        }

        // Sinh OTP 6 số ngẫu nhiên
        SecureRandom random = new SecureRandom();
        String otp = String.format("%06d", random.nextInt(1000000));

        // Lưu vào OtpStorageService (tự động dùng In-Memory nếu Redis chưa bật)
        otpStorageService.saveOtp(request.getEmail().trim(), otp);

        // Gọi EmailService gửi mail OTP (có try-catch an toàn tránh chết API)
        try {
            emailService.sendOtpEmail(request.getEmail().trim(), otp);
        } catch (Exception e) {
            System.err.println("[AuthService] Gặp lỗi khi gửi email qua SMTP: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    public VerifyOtpResponse verifyOtp(VerifyOtpRequest request) {
        boolean isValid = otpStorageService.verifyOtp(request.getEmail().trim(), request.getOtp().trim());
        if (!isValid) {
            throw new BadRequestException("Mã OTP không chính xác hoặc đã hết hạn!");
        }

        // Sinh resetSessionToken ngẫu nhiên
        String resetSessionToken = UUID.randomUUID().toString();

        // Lưu resetSessionToken gắn với email người dùng
        otpStorageService.saveResetToken(resetSessionToken, request.getEmail().trim());

        // Xóa OTP khỏi lưu trữ sau khi xác nhận thành công
        otpStorageService.clearOtp(request.getEmail().trim());

        return VerifyOtpResponse.builder()
                .resetSessionToken(resetSessionToken)
                .build();
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String email = otpStorageService.getEmailByResetToken(request.getResetSessionToken());
        if (email == null || email.isBlank()) {
            throw new BadRequestException("Token xác thực phiên không hợp lệ hoặc đã hết hạn!");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));

        // Mã hóa mật khẩu mới bằng PasswordEncoder (BCrypt)
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));

        // Xóa refreshToken hiện tại để đăng xuất tài khoản khỏi tất cả các thiết bị khác
        user.setRefreshToken(null);

        // Lưu mật khẩu mới vào DB qua userRepository.save()
        userRepository.save(user);

        // Xóa resetSessionToken sau khi hoàn tất
        otpStorageService.clearResetToken(request.getResetSessionToken());
    }

    @Override
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Mật khẩu hiện tại không chính xác!");
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new BadRequestException("Mật khẩu mới không được trùng với mật khẩu hiện tại!");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole() != null ? user.getRole().getName().name() : "ROLE_CANDIDATE")
                .build();
    }
}