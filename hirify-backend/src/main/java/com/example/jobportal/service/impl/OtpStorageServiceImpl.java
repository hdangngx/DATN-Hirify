package com.example.jobportal.service.impl;

import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.service.OtpStorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class OtpStorageServiceImpl implements OtpStorageService {

    private final StringRedisTemplate redisTemplate;

    @Value("${app.otp.expiration-ms:600000}")
    private long otpExpirationMs; // 10 phút (600,000 ms)

    @Value("${app.otp.max-attempts:5}")
    private int maxAttempts; // Tối đa 5 lần nhập sai

    private static final String OTP_PREFIX = "OTP:";
    private static final String ATTEMPTS_PREFIX = "OTP_ATTEMPTS:";
    private static final String RESET_TOKEN_PREFIX = "RESET_TOKEN:";

    // Bộ nhớ dự phòng In-Memory Local Cache nếu Redis tạm thời ngắt kết nối
    private final Map<String, String> localOtpStore = new ConcurrentHashMap<>();
    private final Map<String, Integer> localAttemptsStore = new ConcurrentHashMap<>();
    private final Map<String, String> localResetTokenStore = new ConcurrentHashMap<>();
    private final Map<String, Long> localExpiryStore = new ConcurrentHashMap<>();

    @Override
    public void saveOtp(String email, String otp) {
        String cleanEmail = email.trim().toLowerCase();
        try {
            redisTemplate.opsForValue().set(OTP_PREFIX + cleanEmail, otp, otpExpirationMs, TimeUnit.MILLISECONDS);
            redisTemplate.delete(ATTEMPTS_PREFIX + cleanEmail);
        } catch (Exception e) {
            log.warn("[OTP Storage] Kết nối Redis gặp sự cố, chuyển sang bộ nhớ In-Memory dự phòng: {}", e.getMessage());
            long expireAt = System.currentTimeMillis() + otpExpirationMs;
            localOtpStore.put(cleanEmail, otp);
            localAttemptsStore.put(cleanEmail, 0);
            localExpiryStore.put(cleanEmail, expireAt);
        }
        log.info("Đã lưu mã OTP cho email: {} (TTL: {} phút)", cleanEmail, otpExpirationMs / 60000);
    }

    @Override
    public boolean verifyOtp(String email, String otp) {
        String cleanEmail = email.trim().toLowerCase();
        String storedOtp;
        int currentAttempts;

        try {
            storedOtp = redisTemplate.opsForValue().get(OTP_PREFIX + cleanEmail);
            String attemptsStr = redisTemplate.opsForValue().get(ATTEMPTS_PREFIX + cleanEmail);
            currentAttempts = attemptsStr != null ? Integer.parseInt(attemptsStr) : 0;
        } catch (Exception e) {
            cleanUpExpiredLocalMemory(cleanEmail);
            storedOtp = localOtpStore.get(cleanEmail);
            currentAttempts = localAttemptsStore.getOrDefault(cleanEmail, 0);
        }

        if (storedOtp == null) {
            throw new BadRequestException("Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng gửi lại yêu cầu mới.");
        }

        if (currentAttempts >= maxAttempts) {
            clearOtp(cleanEmail);
            throw new BadRequestException("Bạn đã nhập sai OTP quá " + maxAttempts + " lần. Vui lòng yêu cầu mã OTP mới.");
        }

        if (!storedOtp.equals(otp.trim())) {
            currentAttempts++;
            try {
                redisTemplate.opsForValue().set(ATTEMPTS_PREFIX + cleanEmail, String.valueOf(currentAttempts), otpExpirationMs, TimeUnit.MILLISECONDS);
            } catch (Exception ignored) {
                localAttemptsStore.put(cleanEmail, currentAttempts);
            }

            int remainingAttempts = maxAttempts - currentAttempts;
            if (remainingAttempts <= 0) {
                clearOtp(cleanEmail);
                throw new BadRequestException("Bạn đã nhập sai OTP quá " + maxAttempts + " lần. Vui lòng yêu cầu mã OTP mới.");
            }
            throw new BadRequestException("Mã OTP không chính xác. Bạn còn " + remainingAttempts + " lần thử.");
        }

        // OTP chính xác: Xóa OTP và số lần thử
        clearOtp(cleanEmail);
        return true;
    }

    @Override
    public void saveResetToken(String token, String email) {
        if (token == null || token.isBlank() || email == null || email.isBlank()) {
            return;
        }
        String cleanEmail = email.trim().toLowerCase();
        String cleanToken = token.trim();
        try {
            redisTemplate.opsForValue().set(RESET_TOKEN_PREFIX + cleanToken, cleanEmail, otpExpirationMs, TimeUnit.MILLISECONDS);
        } catch (Exception e) {
            localResetTokenStore.put(cleanToken, cleanEmail);
            localExpiryStore.put(RESET_TOKEN_PREFIX + cleanToken, System.currentTimeMillis() + otpExpirationMs);
        }
        log.info("Đã lưu resetSessionToken cho email: {}", cleanEmail);
    }

    @Override
    public String getEmailByResetToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String cleanToken = token.trim();
        String email;
        try {
            email = redisTemplate.opsForValue().get(RESET_TOKEN_PREFIX + cleanToken);
        } catch (Exception e) {
            Long expireAt = localExpiryStore.get(RESET_TOKEN_PREFIX + cleanToken);
            if (expireAt != null && System.currentTimeMillis() > expireAt) {
                localResetTokenStore.remove(cleanToken);
                localExpiryStore.remove(RESET_TOKEN_PREFIX + cleanToken);
                return null;
            }
            email = localResetTokenStore.get(cleanToken);
        }
        return email;
    }

    @Override
    public void clearResetToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        String cleanToken = token.trim();
        try {
            redisTemplate.delete(RESET_TOKEN_PREFIX + cleanToken);
        } catch (Exception ignored) {}
        localResetTokenStore.remove(cleanToken);
        localExpiryStore.remove(RESET_TOKEN_PREFIX + cleanToken);
        log.info("Đã hủy resetSessionToken thành công");
    }

    @Override
    public String generateAndSaveResetToken(String email) {
        String cleanEmail = email.trim().toLowerCase();
        String resetToken = UUID.randomUUID().toString();
        saveResetToken(resetToken, cleanEmail);
        return resetToken;
    }

    @Override
    public boolean validateResetToken(String email, String token) {
        String storedEmail = getEmailByResetToken(token);
        return storedEmail != null && storedEmail.equalsIgnoreCase(email.trim());
    }

    @Override
    public void invalidateResetToken(String email) {
        clearOtp(email);
    }

    @Override
    public int getFailedAttempts(String email) {
        String cleanEmail = email.trim().toLowerCase();
        try {
            String attemptsStr = redisTemplate.opsForValue().get(ATTEMPTS_PREFIX + cleanEmail);
            return attemptsStr != null ? Integer.parseInt(attemptsStr) : 0;
        } catch (Exception e) {
            return localAttemptsStore.getOrDefault(cleanEmail, 0);
        }
    }

    @Override
    public void clearOtp(String email) {
        String cleanEmail = email.trim().toLowerCase();
        try {
            redisTemplate.delete(OTP_PREFIX + cleanEmail);
            redisTemplate.delete(ATTEMPTS_PREFIX + cleanEmail);
        } catch (Exception ignored) {}
        localOtpStore.remove(cleanEmail);
        localAttemptsStore.remove(cleanEmail);
        localExpiryStore.remove(cleanEmail);
    }

    private void cleanUpExpiredLocalMemory(String email) {
        Long expireAt = localExpiryStore.get(email);
        if (expireAt != null && System.currentTimeMillis() > expireAt) {
            clearOtp(email);
        }
    }
}