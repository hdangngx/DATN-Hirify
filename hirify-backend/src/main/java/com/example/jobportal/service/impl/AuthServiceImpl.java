package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.dto.request.RegisterRequest;
import com.example.jobportal.dto.response.AuthResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.example.jobportal.exception.BadRequestException;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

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

    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
            .id(user.getId())
            .email(user.getEmail())
            .fullName(user.getFullName())
            .role(user.getRole() != null ? user.getRole().getName().name() : "ROLE_CANDIDATE")
            .build();
    }
}