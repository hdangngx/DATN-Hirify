package com.example.jobportal.service.impl;

import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.RedisUnavailableException;
import com.example.jobportal.service.PendingRegistration;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class OtpStorageServiceImplTest {

    @Mock private StringRedisTemplate redisTemplate;
    @Mock private ValueOperations<String, String> valueOps;

    private OtpStorageServiceImpl otpStorageService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        otpStorageService = new OtpStorageServiceImpl(redisTemplate, objectMapper);
        ReflectionTestUtils.setField(otpStorageService, "otpExpirationMs", 180000L);
        ReflectionTestUtils.setField(otpStorageService, "resendCooldownMs", 60000L);
        ReflectionTestUtils.setField(otpStorageService, "resetTokenExpirationMs", 600000L);
        ReflectionTestUtils.setField(otpStorageService, "maxAttempts", 5);
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOps);
    }

    @Test
    @DisplayName("Lưu OTP thành công khi không bị cooldown")
    void saveOtp_Success() {
        when(valueOps.setIfAbsent(eq("otp-cooldown:user@hirify.vn"), eq("1"), eq(60000L), eq(TimeUnit.MILLISECONDS)))
                .thenReturn(true);

        otpStorageService.saveOtp("  User@Hirify.vn ", "123456");

        verify(valueOps).set(eq("otp:user@hirify.vn"), contains("\"otp\":\"123456\""), eq(180000L), eq(TimeUnit.MILLISECONDS));
    }

    @Test
    @DisplayName("Từ chối gửi lại OTP khi đang trong thời gian cooldown")
    void saveOtp_CooldownActive_ThrowsBadRequest() {
        when(valueOps.setIfAbsent(eq("otp-cooldown:user@hirify.vn"), eq("1"), eq(60000L), eq(TimeUnit.MILLISECONDS)))
                .thenReturn(false);
        when(redisTemplate.getExpire("otp-cooldown:user@hirify.vn", TimeUnit.SECONDS)).thenReturn(45L);

        assertThatThrownBy(() -> otpStorageService.saveOtp("user@hirify.vn", "123456"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("45 giây");
    }

    @Test
    @DisplayName("Xác thực OTP thành công và xóa key khỏi Redis")
    void verifyOtp_Success() {
        when(valueOps.get("otp:user@hirify.vn"))
                .thenReturn("{\"otp\":\"654321\",\"count\":0,\"created_at\":\"2026-12-01T00:00:00Z\"}");

        boolean result = otpStorageService.verifyOtp("user@hirify.vn", "654321");

        assertThat(result).isTrue();
        verify(redisTemplate).delete("otp:user@hirify.vn");
    }

    @Test
    @DisplayName("Xác thực OTP sai tăng biến đếm lần thử")
    void verifyOtp_WrongCode_IncrementsCount() {
        when(valueOps.get("otp:user@hirify.vn"))
                .thenReturn("{\"otp\":\"654321\",\"count\":1}");
        when(redisTemplate.getExpire("otp:user@hirify.vn", TimeUnit.MILLISECONDS)).thenReturn(120000L);

        assertThatThrownBy(() -> otpStorageService.verifyOtp("user@hirify.vn", "000000"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("còn 3 lần thử");

        verify(valueOps).set(eq("otp:user@hirify.vn"), contains("\"count\":2"), eq(120000L), eq(TimeUnit.MILLISECONDS));
    }

    @Test
    @DisplayName("Nhập sai OTP quá số lần quy định sẽ xóa OTP và khóa")
    void verifyOtp_MaxAttemptsReached_DeletesOtp() {
        when(valueOps.get("otp:user@hirify.vn"))
                .thenReturn("{\"otp\":\"654321\",\"count\":4}");

        assertThatThrownBy(() -> otpStorageService.verifyOtp("user@hirify.vn", "000000"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("quá 5 lần");

        verify(redisTemplate).delete("otp:user@hirify.vn");
    }

    @Test
    @DisplayName("Xác thực OTP khi đã hết hạn hoặc không tồn tại")
    void verifyOtp_Expired_ThrowsBadRequest() {
        when(valueOps.get("otp:user@hirify.vn")).thenReturn(null);

        assertThatThrownBy(() -> otpStorageService.verifyOtp("user@hirify.vn", "123456"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("hết hạn");
    }

    @Test
    @DisplayName("Lưu, lấy và xóa thông tin đăng ký tạm thời trong Redis")
    void pendingRegistration_RoundTrip() {
        otpStorageService.savePendingRegistration("New@Hirify.vn", "$2a$hash", "Nguyễn Văn A", "ROLE_CANDIDATE");
        verify(valueOps).set(eq("registration:new@hirify.vn"), contains("Nguyễn Văn A"), eq(180000L), eq(TimeUnit.MILLISECONDS));

        when(valueOps.get("registration:new@hirify.vn"))
                .thenReturn("{\"email\":\"new@hirify.vn\",\"encoded_password\":\"$2a$hash\",\"full_name\":\"Nguyễn Văn A\",\"role_name\":\"ROLE_CANDIDATE\"}");

        PendingRegistration pending = otpStorageService.getPendingRegistration("new@hirify.vn");
        assertThat(pending).isNotNull();
        assertThat(pending.email()).isEqualTo("new@hirify.vn");
        assertThat(pending.fullName()).isEqualTo("Nguyễn Văn A");
        assertThat(pending.roleName()).isEqualTo("ROLE_CANDIDATE");

        otpStorageService.clearPendingRegistration("new@hirify.vn");
        verify(redisTemplate).delete("registration:new@hirify.vn");
    }

    @Test
    @DisplayName("Sinh, kiểm tra và hủy Reset Token")
    void resetToken_Lifecycle() {
        String token = otpStorageService.generateAndSaveResetToken("user@hirify.vn");
        assertThat(token).isNotBlank();
        verify(valueOps).set(eq("reset-token:" + token), eq("user@hirify.vn"), eq(600000L), eq(TimeUnit.MILLISECONDS));

        when(valueOps.get("reset-token:" + token)).thenReturn("user@hirify.vn");
        assertThat(otpStorageService.validateResetToken("USER@hirify.vn", token)).isTrue();
        assertThat(otpStorageService.validateResetToken("other@hirify.vn", token)).isFalse();

        otpStorageService.clearResetToken(token);
        verify(redisTemplate).delete("reset-token:" + token);
    }

    @Test
    @DisplayName("Ném RedisUnavailableException khi Redis mất kết nối")
    void redisConnectionFailure_ThrowsRedisUnavailable() {
        when(valueOps.get("otp:user@hirify.vn")).thenThrow(new RedisConnectionFailureException("Connection refused"));

        assertThatThrownBy(() -> otpStorageService.verifyOtp("user@hirify.vn", "123456"))
                .isInstanceOf(RedisUnavailableException.class)
                .hasMessageContaining("Redis chưa sẵn sàng");
    }
}
