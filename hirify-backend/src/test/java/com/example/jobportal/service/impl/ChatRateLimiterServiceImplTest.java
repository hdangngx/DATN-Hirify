package com.example.jobportal.service.impl;

import com.example.jobportal.exception.RateLimitExceededException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings({"null", "unchecked"})
class ChatRateLimiterServiceImplTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    private ChatRateLimiterServiceImpl rateLimiter;

    @BeforeEach
    void setUp() {
        rateLimiter = new ChatRateLimiterServiceImpl();
        ReflectionTestUtils.setField(rateLimiter, "enabled", true);
        ReflectionTestUtils.setField(rateLimiter, "userMaxRequests", 3);
        ReflectionTestUtils.setField(rateLimiter, "ipMaxRequests", 5);
        ReflectionTestUtils.setField(rateLimiter, "windowSeconds", 60);
    }

    @Test
    @DisplayName("In-Memory fallback: Cho phép trong ngưỡng và chặn 429 khi vượt quá số request của User")
    void checkChatRateLimit_InMemoryUserLimit_Throws429() {
        for (int i = 0; i < 3; i++) {
            assertThatCode(() -> rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1"))
                    .doesNotThrowAnyException();
        }

        assertThatThrownBy(() -> rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class)
                .hasMessageContaining("quá nhiều tin nhắn");
    }

    @Test
    @DisplayName("In-Memory fallback: Chặn theo IP khi nhiều user khác nhau spam từ cùng một IP")
    void checkChatRateLimit_InMemoryIpLimit_Throws429() {
        ReflectionTestUtils.setField(rateLimiter, "userMaxRequests", 10);
        ReflectionTestUtils.setField(rateLimiter, "ipMaxRequests", 2);

        rateLimiter.checkChatRateLimit("user1@hirify.vn", "10.0.0.99");
        rateLimiter.checkChatRateLimit("user2@hirify.vn", "10.0.0.99");

        assertThatThrownBy(() -> rateLimiter.checkChatRateLimit("user3@hirify.vn", "10.0.0.99"))
                .isInstanceOf(RateLimitExceededException.class)
                .hasMessageContaining("Địa chỉ mạng");
    }

    @Test
    @DisplayName("Redis sẵn sàng: Chặn khi Lua script trả về {0, retryAfter}")
    void checkChatRateLimit_RedisBlocksWhenExceeded() {
        ReflectionTestUtils.setField(rateLimiter, "redisTemplate", redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), anyList(), any(), any(), any(), any()))
                .thenReturn(List.of(0L, 42L));

        assertThatThrownBy(() -> rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class)
                .satisfies(ex -> {
                    RateLimitExceededException rle = (RateLimitExceededException) ex;
                    org.assertj.core.api.Assertions.assertThat(rle.getRetryAfterSeconds()).isEqualTo(42L);
                });
    }

    @Test
    @DisplayName("Tự động fallback sang In-Memory an toàn khi Redis mất kết nối")
    void checkChatRateLimit_RedisDown_FallbacksToInMemory() {
        ReflectionTestUtils.setField(rateLimiter, "redisTemplate", redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), anyList(), any(), any(), any(), any()))
                .thenThrow(new RedisConnectionFailureException("Redis down"));

        rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1");
        rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1");
        rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1");

        assertThatThrownBy(() -> rateLimiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class);
    }
}