package com.example.jobportal.service.impl;

import com.example.jobportal.exception.RateLimitExceededException;
import com.example.jobportal.service.ChatRateLimiterService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.ArrayDeque;
import java.util.Collections;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@Service
@SuppressWarnings({"null", "rawtypes"})
public class ChatRateLimiterServiceImpl implements ChatRateLimiterService {

    private static final String REDIS_USER_PREFIX = "RATE_LIMIT:CHAT:USER:";
    private static final String REDIS_IP_PREFIX = "RATE_LIMIT:CHAT:IP:";
    private static final long REDIS_COOLDOWN_MS = 30_000L;
    private static final int CLEANUP_EVERY_N_CALLS = 64;
    private static final int MAX_IN_MEMORY_BUCKETS = 5_000;

    private static final DefaultRedisScript<List> SLIDING_WINDOW_SCRIPT = createSlidingWindowScript();

    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;

    @Value("${app.ai.rate-limit.chat.enabled:${app.rate-limit.chat.enabled:true}}")
    private boolean enabled = true;

    @Value("${app.ai.rate-limit.chat.user-max-requests:${app.rate-limit.chat.user-max-requests:10}}")
    private int userMaxRequests = 10;

    @Value("${app.ai.rate-limit.chat.ip-max-requests:${app.rate-limit.chat.ip-max-requests:20}}")
    private int ipMaxRequests = 20;

    @Value("${app.ai.rate-limit.chat.window-seconds:${app.rate-limit.chat.window-seconds:60}}")
    private int windowSeconds = 60;

    // Bộ nhớ dự phòng In-Memory khi Redis không khả dụng
    private final Map<String, WindowBucket> localBuckets = new ConcurrentHashMap<>();
    private final AtomicInteger callCounter = new AtomicInteger(0);
    private final AtomicLong redisRetryAfterMs = new AtomicLong(0L);

    @Override
    public void checkChatRateLimit(String userEmail, String clientIp) {
        if (!enabled) {
            return;
        }

        long windowMs = Math.max(1, windowSeconds) * 1000L;

        // 1. Giới hạn theo User (ưu tiên bảo vệ quota theo từng tài khoản)
        if (userEmail != null && !userEmail.isBlank() && userMaxRequests > 0) {
            String userKey = REDIS_USER_PREFIX + userEmail.trim().toLowerCase(Locale.ROOT);
            RateLimitOutcome userOutcome = tryConsume(userKey, userMaxRequests, windowMs);
            if (!userOutcome.allowed()) {
                log.warn("[Chat RateLimit] User '{}' vượt ngưỡng {} req/{}s (retryAfter={}s)",
                        userEmail, userMaxRequests, windowSeconds, userOutcome.retryAfterSeconds());
                throw new RateLimitExceededException(
                        String.format("Bạn đã gửi quá nhiều tin nhắn (tối đa %d tin/%d giây). Vui lòng đợi %d giây rồi thử lại.",
                                userMaxRequests, windowSeconds, userOutcome.retryAfterSeconds()),
                        userOutcome.retryAfterSeconds()
                );
            }
        }

        // 2. Giới hạn theo IP (chống spam qua nhiều tài khoản từ cùng một IP)
        if (clientIp != null && !clientIp.isBlank() && ipMaxRequests > 0) {
            String ipKey = REDIS_IP_PREFIX + clientIp.trim();
            RateLimitOutcome ipOutcome = tryConsume(ipKey, ipMaxRequests, windowMs);
            if (!ipOutcome.allowed()) {
                log.warn("[Chat RateLimit] IP '{}' vượt ngưỡng {} req/{}s (retryAfter={}s)",
                        clientIp, ipMaxRequests, windowSeconds, ipOutcome.retryAfterSeconds());
                throw new RateLimitExceededException(
                        String.format("Địa chỉ mạng của bạn đang gửi quá nhiều yêu cầu tới Chatbot AI. Vui lòng đợi %d giây rồi thử lại.",
                                ipOutcome.retryAfterSeconds()),
                        ipOutcome.retryAfterSeconds()
                );
            }
        }
    }

    private RateLimitOutcome tryConsume(String key, int maxRequests, long windowMs) {
        long now = System.currentTimeMillis();

        if (redisTemplate != null && now >= redisRetryAfterMs.get()) {
            try {
                String member = now + ":" + UUID.randomUUID();
                List<?> result = redisTemplate.execute(
                        SLIDING_WINDOW_SCRIPT,
                        Collections.singletonList(key),
                        String.valueOf(now),
                        String.valueOf(windowMs),
                        String.valueOf(maxRequests),
                        member
                );
                if (result != null && result.size() >= 2) {
                    long allowedFlag = toLong(result.get(0), 1L);
                    long retryAfterSec = toLong(result.get(1), 1L);
                    return new RateLimitOutcome(allowedFlag == 1L, retryAfterSec);
                }
            } catch (Exception ex) {
                redisRetryAfterMs.set(now + REDIS_COOLDOWN_MS);
                log.warn("[Chat RateLimit] Redis không khả dụng ({}), tạm dùng In-Memory fallback trong {}s.",
                        ex.getMessage(), REDIS_COOLDOWN_MS / 1000);
            }
        }

        return tryConsumeInMemory(key, maxRequests, windowMs, now);
    }

    private RateLimitOutcome tryConsumeInMemory(String key, int maxRequests, long windowMs, long now) {
        evictExpiredBucketsIfNeeded(windowMs, now);

        WindowBucket bucket = localBuckets.computeIfAbsent(key, ignored -> new WindowBucket());
        synchronized (bucket) {
            long windowStart = now - windowMs;
            while (!bucket.timestamps.isEmpty() && bucket.timestamps.peekFirst() <= windowStart) {
                bucket.timestamps.pollFirst();
            }

            if (bucket.timestamps.size() >= maxRequests) {
                Long oldest = bucket.timestamps.peekFirst();
                long retryMs = (oldest != null) ? Math.max(1000L, (oldest + windowMs) - now) : windowMs;
                long retryAfterSec = (long) Math.ceil(retryMs / 1000.0);
                bucket.lastAccessAt = now;
                return new RateLimitOutcome(false, retryAfterSec);
            }

            bucket.timestamps.addLast(now);
            bucket.lastAccessAt = now;
            return new RateLimitOutcome(true, 0L);
        }
    }

    private void evictExpiredBucketsIfNeeded(long windowMs, long now) {
        int count = callCounter.incrementAndGet();
        if (count % CLEANUP_EVERY_N_CALLS != 0 && localBuckets.size() < MAX_IN_MEMORY_BUCKETS) {
            return;
        }
        long expireThreshold = now - windowMs;
        localBuckets.entrySet().removeIf(entry -> {
            WindowBucket bucket = entry.getValue();
            synchronized (bucket) {
                return bucket.lastAccessAt < expireThreshold || bucket.timestamps.isEmpty();
            }
        });
    }

    private long toLong(Object val, long defaultValue) {
        if (val instanceof Number n) {
            return n.longValue();
        }
        if (val != null) {
            try {
                return Long.parseLong(val.toString());
            } catch (NumberFormatException ignored) {
            }
        }
        return defaultValue;
    }

    private static DefaultRedisScript<List> createSlidingWindowScript() {
        DefaultRedisScript<List> script = new DefaultRedisScript<>();
        script.setResultType(List.class);
        script.setScriptText("""
                local key = KEYS[1]
                local now = tonumber(ARGV[1])
                local window = tonumber(ARGV[2])
                local limit = tonumber(ARGV[3])
                local member = ARGV[4]
                local windowStart = now - window

                redis.call('ZREMRANGEBYSCORE', key, '-inf', windowStart)
                local current = redis.call('ZCARD', key)
                if current >= limit then
                    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
                    local retryMs = window
                    if #oldest >= 2 then
                        retryMs = (tonumber(oldest[2]) + window) - now
                    end
                    if retryMs < 1000 then
                        retryMs = 1000
                    end
                    return {0, math.ceil(retryMs / 1000)}
                end

                redis.call('ZADD', key, now, member)
                redis.call('PEXPIRE', key, window)
                return {1, 0}
                """);
        return script;
    }

    private record RateLimitOutcome(boolean allowed, long retryAfterSeconds) {}

    private static final class WindowBucket {
        private final Deque<Long> timestamps = new ArrayDeque<>();
        private long lastAccessAt = System.currentTimeMillis();
    }
}