package com.example.jobportal.config;

import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.GeminiChatService;
import com.example.jobportal.service.impl.AiJobMatchingServiceImpl;
import com.example.jobportal.service.impl.ChatRateLimiterServiceImpl;
import com.example.jobportal.service.impl.CvParsingServiceImpl;
import com.example.jobportal.service.impl.JobModerationGatewayImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.NONE,
        properties = {
                "app.upload.resume-dir=target/test-uploads/resumes",
                "spring.data.redis.host=127.0.0.1",
                "spring.data.redis.port=16379",
                "app.ai.gemini.api-key=",
                "app.ai.openai.api-key=",
                "spring.mail.password=",
                "app.ai.moderation.enabled=false"
        }
)
@ActiveProfiles("dev")
@SuppressWarnings("null")
class ApplicationStartupSmokeTest {

    @Autowired private ApplicationContext context;
    @Autowired private Environment environment;
    @Autowired private JwtTokenProvider jwtTokenProvider;
    @Autowired private JobModerationGatewayImpl moderationGateway;
    @Autowired private ChatRateLimiterServiceImpl chatRateLimiter;
    @Autowired private CvParsingServiceImpl cvParsingService;
    @Autowired private AiJobMatchingServiceImpl aiJobMatchingService;
    @Autowired private GeminiChatService geminiChatService;

    @Test
    @DisplayName("Full Spring context starts in isolated dev config with Redis down and optional AI/Mail keys empty")
    void applicationContext_StartsCleanlyInIsolatedConfig() {
        assertThat(context).isNotNull();
        assertThat(environment.getActiveProfiles()).containsExactly("dev");

        assertThat(context.getBean("aiMatchingExecutor", ThreadPoolTaskExecutor.class).getCorePoolSize()).isEqualTo(4);
        assertThat(context.getBean("aiStreamExecutor", ThreadPoolTaskExecutor.class).getQueueCapacity()).isEqualTo(64);
        assertThat(context.getBean("cvParsingExecutor", ThreadPoolTaskExecutor.class).getCorePoolSize()).isEqualTo(2);

        assertThat(ReflectionTestUtils.getField(moderationGateway, "enabled")).isEqualTo(false);
        assertThat(ReflectionTestUtils.getField(chatRateLimiter, "enabled")).isEqualTo(true);
        assertThat(ReflectionTestUtils.getField(cvParsingService, "apiKey")).isEqualTo("");
        assertThat(ReflectionTestUtils.getField(aiJobMatchingService, "matchingStrategy")).isEqualTo("BOTH");
        assertThat(ReflectionTestUtils.getField(geminiChatService, "apikey")).isEqualTo("");
        assertThat(jwtTokenProvider.validateToken(jwtTokenProvider.generateAccessToken("smoke@hirify.vn"))).isTrue();
    }
}
