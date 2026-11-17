package com.example.jobportal.service.impl;

import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.RedisUnavailableException;
import com.example.jobportal.service.OtpStorageService;
import com.example.jobportal.service.PendingRegistration;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class OtpStorageServiceImpl implements OtpStorageService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.otp.expiration-ms:180000}")
    private long otpExpirationMs;

    @Value("${app.otp.resend-cooldown-ms:60000}")
    private long resendCooldownMs;

    @Value("${app.reset-token.expiration-ms:600000}")
    private long resetTokenExpirationMs;

    @Value("${app.otp.max-attempts:5}")
    private int maxAttempts;

    private static final String OTP_PREFIX = "otp:";
    private static final String OTP_COOLDOWN_PREFIX = "otp-cooldown:";
    private static final String RESET_TOKEN_PREFIX = "reset-token:";
    private static final String REGISTRATION_PREFIX = "registration:";

    @Override
    public void saveOtp(String email, String otp) {
        String cleanEmail = normalizeEmail(email);
        String cooldownKey = OTP_COOLDOWN_PREFIX + cleanEmail;
        if (!claimResendCooldown(cooldownKey)) {
            long retryAfterSeconds = Math.max(1,
                    redisTemplate.getExpire(cooldownKey, TimeUnit.SECONDS));
            throw new BadRequestException(
                    "Vui lòng chờ " + retryAfterSeconds + " giây trước khi yêu cầu gửi lại OTP.");
        }

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("otp", otp);
        payload.put("count", 0);
        payload.put("created_at", Instant.now().toString());
        try {
            setJson(OTP_PREFIX + cleanEmail, payload, otpExpirationMs);
        } catch (RuntimeException ex) {
            deleteKey(cooldownKey);
            throw ex;
        }
        log.info("Đã lưu OTP vào Redis với key {} (TTL: {} phút)",
                OTP_PREFIX + cleanEmail, otpExpirationMs / 60000);
    }

    @Override
    public boolean verifyOtp(String email, String otp) {
        String cleanEmail = normalizeEmail(email);
        String key = OTP_PREFIX + cleanEmail;
        JsonNode payload = readJson(key);

        if (payload == null) {
            throw new BadRequestException("Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng gửi lại yêu cầu mới.");
        }

        String storedOtp = payload.path("otp").asText(null);
        int currentAttempts = payload.path("count").asInt(0);
        if (storedOtp == null) {
            throw new BadRequestException("Dữ liệu OTP không hợp lệ. Vui lòng yêu cầu mã OTP mới.");
        }

        if (currentAttempts >= maxAttempts) {
            clearOtp(cleanEmail);
            throw new BadRequestException(
                    "Bạn đã nhập sai OTP quá " + maxAttempts + " lần. Vui lòng yêu cầu mã OTP mới.");
        }

        if (!storedOtp.equals(otp.trim())) {
            int nextAttempts = currentAttempts + 1;
            if (nextAttempts >= maxAttempts) {
                clearOtp(cleanEmail);
                throw new BadRequestException(
                        "Bạn đã nhập sai OTP quá " + maxAttempts + " lần. Vui lòng yêu cầu mã OTP mới.");
            }

            payload = payload.deepCopy();
            ((ObjectNode) payload).put("count", nextAttempts);
            long ttl = redisTemplate.getExpire(key, TimeUnit.MILLISECONDS);
            setJson(key, payload, ttl > 0 ? ttl : otpExpirationMs);
            throw new BadRequestException(
                    "Mã OTP không chính xác. Bạn còn " + (maxAttempts - nextAttempts) + " lần thử.");
        }

        clearOtp(cleanEmail);
        return true;
    }

    @Override
    public void saveResetToken(String token, String email) {
        if (token == null || token.isBlank() || email == null || email.isBlank()) {
            throw new BadRequestException("Thông tin xác thực đặt lại mật khẩu không hợp lệ.");
        }
        setValue(RESET_TOKEN_PREFIX + token.trim(), normalizeEmail(email), resetTokenExpirationMs);
    }

    @Override
    public String getEmailByResetToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        return getValue(RESET_TOKEN_PREFIX + token.trim());
    }

    @Override
    public void clearResetToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        deleteKey(RESET_TOKEN_PREFIX + token.trim());
    }

    @Override
    public String generateAndSaveResetToken(String email) {
        String resetToken = UUID.randomUUID().toString();
        saveResetToken(resetToken, email);
        return resetToken;
    }

    @Override
    public boolean validateResetToken(String email, String token) {
        String storedEmail = getEmailByResetToken(token);
        return storedEmail != null && storedEmail.equalsIgnoreCase(normalizeEmail(email));
    }

    @Override
    public void invalidateResetToken(String email) {
        clearOtp(email);
    }

    @Override
    public int getFailedAttempts(String email) {
        JsonNode payload = readJson(OTP_PREFIX + normalizeEmail(email));
        return payload == null ? 0 : payload.path("count").asInt(0);
    }

    @Override
    public void clearOtp(String email) {
        deleteKey(OTP_PREFIX + normalizeEmail(email));
    }

    private boolean claimResendCooldown(String key) {
        try {
            Boolean claimed = redisTemplate.opsForValue().setIfAbsent(
                    key, "1", Math.max(resendCooldownMs, 1), TimeUnit.MILLISECONDS);
            return Boolean.TRUE.equals(claimed);
        } catch (Exception ex) {
            throw redisUnavailable(ex);
        }
    }

    @Override
    public void savePendingRegistration(
            String email,
            String encodedPassword,
            String fullName,
            String roleName
    ) {
        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("email", normalizeEmail(email));
        payload.put("encoded_password", encodedPassword);
        payload.put("full_name", fullName);
        payload.put("role_name", roleName);
        payload.put("created_at", Instant.now().toString());
        setJson(REGISTRATION_PREFIX + normalizeEmail(email), payload, otpExpirationMs);
    }

    @Override
    public PendingRegistration getPendingRegistration(String email) {
        JsonNode payload = readJson(REGISTRATION_PREFIX + normalizeEmail(email));
        if (payload == null) {
            return null;
        }
        return new PendingRegistration(
                payload.path("email").asText(),
                payload.path("encoded_password").asText(),
                payload.path("full_name").asText(),
                payload.path("role_name").asText()
        );
    }

    @Override
    public void clearPendingRegistration(String email) {
        deleteKey(REGISTRATION_PREFIX + normalizeEmail(email));
    }

    private JsonNode readJson(String key) {
        String value = getValue(key);
        if (value == null) {
            return null;
        }
        try {
            return objectMapper.readTree(value);
        } catch (Exception ex) {
            throw new BadRequestException("Dữ liệu OTP không hợp lệ. Vui lòng yêu cầu mã OTP mới.");
        }
    }

    private String getValue(String key) {
        try {
            return redisTemplate.opsForValue().get(key);
        } catch (Exception ex) {
            throw redisUnavailable(ex);
        }
    }

    private void setValue(String key, String value, long ttlMs) {
        try {
            redisTemplate.opsForValue().set(key, value, Math.max(ttlMs, 1), TimeUnit.MILLISECONDS);
        } catch (Exception ex) {
            throw redisUnavailable(ex);
        }
    }

    private void setJson(String key, JsonNode value, long ttlMs) {
        try {
            setValue(key, objectMapper.writeValueAsString(value), ttlMs);
        } catch (RedisUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tạo dữ liệu OTP.", ex);
        }
    }

    private void deleteKey(String key) {
        try {
            redisTemplate.delete(key);
        } catch (Exception ex) {
            throw redisUnavailable(ex);
        }
    }

    private RedisUnavailableException redisUnavailable(Exception cause) {
        log.error("Không thể kết nối Redis để xử lý OTP/reset token.", cause);
        return new RedisUnavailableException(
                "Redis chưa sẵn sàng. Không thể xác thực OTP hoặc đặt lại mật khẩu.", cause);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
