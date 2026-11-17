package com.example.jobportal.service;

import com.example.jobportal.dto.request.ChangePasswordRequest;
import com.example.jobportal.dto.request.ForgotPasswordRequest;
import com.example.jobportal.dto.request.LoginRequest;
import com.example.jobportal.dto.request.RegisterRequest;
import com.example.jobportal.dto.request.ResetPasswordRequest;
import com.example.jobportal.dto.request.ResendOtpRequest;
import com.example.jobportal.dto.request.VerifyOtpRequest;
import com.example.jobportal.dto.response.AuthResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.dto.response.VerifyOtpResponse;

public interface AuthService {

    AuthResponse login(LoginRequest request);

    AuthResponse register(RegisterRequest request);

    UserResponse getCurrentUser(String email);

    // 3 phương thức mới bổ sung cho luồng Quên / Đặt lại mật khẩu
    void forgotPassword(ForgotPasswordRequest request);

    void resendPasswordOtp(ResendOtpRequest request);

    void resendRegistrationOtp(ResendOtpRequest request);

    VerifyOtpResponse verifyOtp(VerifyOtpRequest request);

    void resetPassword(ResetPasswordRequest request);

    void changePassword(String email, ChangePasswordRequest request);

    void verifyRegistrationOtp(VerifyOtpRequest request);
}