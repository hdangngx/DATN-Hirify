package com.example.jobportal.config;

import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.exception.RateLimitExceededException;
import com.example.jobportal.exception.RedisUnavailableException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CandidateProfileRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.ChatPersistenceService;
import com.example.jobportal.service.GeminiChatService;
import com.example.jobportal.service.JobModerationGateway;
import com.example.jobportal.service.impl.AiJobMatchingServiceImpl;
import com.example.jobportal.service.impl.ChatRateLimiterServiceImpl;
import com.example.jobportal.service.impl.CvParsingServiceImpl;
import com.example.jobportal.service.impl.EmailServiceImpl;
import com.example.jobportal.service.impl.JobModerationGatewayImpl;
import com.example.jobportal.service.impl.OtpStorageServiceImpl;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.Environment;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings({"null", "unchecked"})
class ConfigurationBindingRegressionTest {

    private final ApplicationContextRunner baseRunner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer());

    @Test
    @DisplayName("Default profile binds app.ai.executor.*, app.ai.moderation.enabled=false, OTP and reset-token defaults")
    void defaultProfile_BindsAiExecutorsAndSafeDefaults() {
        baseRunner
                .withUserConfiguration(AiAsyncConfig.class, JwtTokenProvider.class, JobModerationGatewayImpl.class)
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    Environment env = context.getEnvironment();

                    assertThat(env.getProperty("app.ai.moderation.enabled", Boolean.class)).isFalse();
                    assertThat(env.getProperty("app.ai.matching.strategy")).isEqualTo("BOTH");
                    assertThat(env.getProperty("app.reset-token.expiration-ms", Long.class)).isEqualTo(600000L);
                    assertThat(env.getProperty("app.ai.rate-limit.chat.enabled", Boolean.class)).isTrue();

                    ThreadPoolTaskExecutor matching = context.getBean("aiMatchingExecutor", ThreadPoolTaskExecutor.class);
                    ThreadPoolTaskExecutor stream = context.getBean("aiStreamExecutor", ThreadPoolTaskExecutor.class);
                    ThreadPoolTaskExecutor cvParsing = context.getBean("cvParsingExecutor", ThreadPoolTaskExecutor.class);

                    assertThat(matching.getCorePoolSize()).isEqualTo(4);
                    assertThat(matching.getMaxPoolSize()).isEqualTo(16);
                    assertThat(matching.getQueueCapacity()).isEqualTo(100);

                    assertThat(stream.getCorePoolSize()).isEqualTo(8);
                    assertThat(stream.getMaxPoolSize()).isEqualTo(32);
                    assertThat(stream.getQueueCapacity()).isEqualTo(64);

                    assertThat(cvParsing.getCorePoolSize()).isEqualTo(2);
                    assertThat(cvParsing.getMaxPoolSize()).isEqualTo(8);
                    assertThat(cvParsing.getQueueCapacity()).isEqualTo(50);

                    JobModerationGatewayImpl gateway = context.getBean(JobModerationGatewayImpl.class);
                    assertThat(ReflectionTestUtils.getField(gateway, "enabled")).isEqualTo(false);
                });
    }

    @Test
    @DisplayName("Dev profile binds H2 datasource, app.jwt.* (not dead spring.jwt.*) and app.ai.executor.*")
    void devProfile_BindsAppJwtAndExecutorsCleanly() {
        baseRunner
                .withPropertyValues("spring.profiles.active=dev")
                .withUserConfiguration(AiAsyncConfig.class, JwtTokenProvider.class)
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    Environment env = context.getEnvironment();

                    assertThat(env.getProperty("spring.datasource.url")).startsWith("jdbc:h2:mem:");
                    assertThat(env.getProperty("spring.jwt.secret")).isNull();
                    assertThat(env.getProperty("app.jwt.secret")).isNotBlank();
                    assertThat(env.getProperty("app.jwt.expiration-ms", Long.class)).isEqualTo(86400000L);
                    assertThat(env.getProperty("app.ai.executor.stream.queue-capacity", Integer.class)).isEqualTo(64);

                    JwtTokenProvider tokenProvider = context.getBean(JwtTokenProvider.class);
                    String token = tokenProvider.generateAccessToken("dev-check@hirify.vn");
                    assertThat(tokenProvider.validateToken(token)).isTrue();
                    assertThat(tokenProvider.getEmailFromToken(token)).isEqualTo("dev-check@hirify.vn");
                });
    }

    @Test
    @DisplayName("Canonical app.ai.* properties take precedence over legacy ai.*/ml.*/app.rate-limit.* namespaces")
    void canonicalNamespaces_OverrideLegacyFallbacks() {
        ApplicationContextRunner runner = new ApplicationContextRunner()
                .withPropertyValues(
                        "app.ai.gemini.api-key=canonical-gemini",
                        "ai.gemini.api-key=legacy-gemini",
                        "app.ai.gemini.model=canonical-model",
                        "ai.gemini.model=legacy-model",
                        "app.ai.gemini.fallback-models=m1,m2",
                        "ai.gemini.fallback-models=legacy1",
                        "app.ai.matching.strategy=CANONICAL_ONLY",
                        "ai.matching.strategy=LEGACY_ONLY",
                        "app.ai.moderation.enabled=true",
                        "ml.moderation.enabled=false",
                        "app.ai.moderation.base-url=http://127.0.0.1:9991",
                        "ml.moderation.base-url=http://127.0.0.1:8888",
                        "app.ai.moderation.api-key=canonical-ml-key",
                        "ml.moderation.api-key=legacy-ml-key",
                        "app.ai.moderation.timeout-ms=3500",
                        "ml.moderation.timeout-ms=1000",
                        "app.ai.rate-limit.chat.enabled=false",
                        "app.rate-limit.chat.enabled=true",
                        "app.ai.rate-limit.chat.user-max-requests=42",
                        "app.rate-limit.chat.user-max-requests=5",
                        "app.ai.rate-limit.chat.ip-max-requests=84",
                        "app.rate-limit.chat.ip-max-requests=9",
                        "app.ai.rate-limit.chat.window-seconds=120",
                        "app.rate-limit.chat.window-seconds=30"
                )
                .withBean(ChatPersistenceService.class, () -> mock(ChatPersistenceService.class))
                .withBean(UserRepository.class, () -> mock(UserRepository.class))
                .withBean(CandidateProfileRepository.class, () -> mock(CandidateProfileRepository.class))
                .withBean(CompanyRecruiterRepository.class, () -> mock(CompanyRecruiterRepository.class))
                .withBean(JobRepository.class, () -> mock(JobRepository.class))
                .withBean(ApplicationRepository.class, () -> mock(ApplicationRepository.class))
                .withUserConfiguration(
                        CvParsingServiceImpl.class,
                        AiJobMatchingServiceImpl.class,
                        GeminiChatService.class,
                        JobModerationGatewayImpl.class,
                        ChatRateLimiterServiceImpl.class
                );

        runner.run(context -> {
            assertThat(context).hasNotFailed();

            CvParsingServiceImpl cv = context.getBean(CvParsingServiceImpl.class);
            assertThat(ReflectionTestUtils.getField(cv, "apiKey")).isEqualTo("canonical-gemini");
            assertThat(ReflectionTestUtils.getField(cv, "primaryModel")).isEqualTo("canonical-model");
            assertThat(ReflectionTestUtils.getField(cv, "fallbackModelsStr")).isEqualTo("m1,m2");

            AiJobMatchingServiceImpl matching = context.getBean(AiJobMatchingServiceImpl.class);
            assertThat(ReflectionTestUtils.getField(matching, "apiKey")).isEqualTo("canonical-gemini");
            assertThat(ReflectionTestUtils.getField(matching, "matchingStrategy")).isEqualTo("CANONICAL_ONLY");

            GeminiChatService chat = context.getBean(GeminiChatService.class);
            assertThat(ReflectionTestUtils.getField(chat, "apikey")).isEqualTo("canonical-gemini");

            JobModerationGatewayImpl gateway = context.getBean(JobModerationGatewayImpl.class);
            assertThat(ReflectionTestUtils.getField(gateway, "enabled")).isEqualTo(true);
            assertThat(ReflectionTestUtils.getField(gateway, "baseUrl")).isEqualTo("http://127.0.0.1:9991");
            assertThat(ReflectionTestUtils.getField(gateway, "apiKey")).isEqualTo("canonical-ml-key");
            assertThat(ReflectionTestUtils.getField(gateway, "timeoutMs")).isEqualTo(3500);

            ChatRateLimiterServiceImpl limiter = context.getBean(ChatRateLimiterServiceImpl.class);
            assertThat(ReflectionTestUtils.getField(limiter, "enabled")).isEqualTo(false);
            assertThat(ReflectionTestUtils.getField(limiter, "userMaxRequests")).isEqualTo(42);
            assertThat(ReflectionTestUtils.getField(limiter, "ipMaxRequests")).isEqualTo(84);
            assertThat(ReflectionTestUtils.getField(limiter, "windowSeconds")).isEqualTo(120);
        });
    }

    @Test
    @DisplayName("Legacy ai.*/ml.*/app.rate-limit.* properties remain supported when canonical keys are omitted")
    void legacyNamespaces_StillBindWhenCanonicalOmitted() {
        ApplicationContextRunner runner = new ApplicationContextRunner()
                .withPropertyValues(
                        "ai.gemini.api-key=legacy-gemini",
                        "ai.matching.strategy=LEGACY_STRATEGY",
                        "ml.moderation.enabled=true",
                        "ml.moderation.base-url=http://127.0.0.1:8099",
                        "app.rate-limit.chat.enabled=false",
                        "app.rate-limit.chat.user-max-requests=7"
                )
                .withBean(UserRepository.class, () -> mock(UserRepository.class))
                .withBean(CandidateProfileRepository.class, () -> mock(CandidateProfileRepository.class))
                .withBean(CompanyRecruiterRepository.class, () -> mock(CompanyRecruiterRepository.class))
                .withBean(JobRepository.class, () -> mock(JobRepository.class))
                .withBean(ApplicationRepository.class, () -> mock(ApplicationRepository.class))
                .withUserConfiguration(
                        CvParsingServiceImpl.class,
                        AiJobMatchingServiceImpl.class,
                        JobModerationGatewayImpl.class,
                        ChatRateLimiterServiceImpl.class
                );

        runner.run(context -> {
            assertThat(context).hasNotFailed();

            assertThat(ReflectionTestUtils.getField(context.getBean(CvParsingServiceImpl.class), "apiKey"))
                    .isEqualTo("legacy-gemini");
            assertThat(ReflectionTestUtils.getField(context.getBean(AiJobMatchingServiceImpl.class), "matchingStrategy"))
                    .isEqualTo("LEGACY_STRATEGY");
            assertThat(ReflectionTestUtils.getField(context.getBean(JobModerationGatewayImpl.class), "enabled"))
                    .isEqualTo(true);
            assertThat(ReflectionTestUtils.getField(context.getBean(JobModerationGatewayImpl.class), "baseUrl"))
                    .isEqualTo("http://127.0.0.1:8099");
            assertThat(ReflectionTestUtils.getField(context.getBean(ChatRateLimiterServiceImpl.class), "enabled"))
                    .isEqualTo(false);
            assertThat(ReflectionTestUtils.getField(context.getBean(ChatRateLimiterServiceImpl.class), "userMaxRequests"))
                    .isEqualTo(7);
        });
    }

    @Test
    @DisplayName("Missing optional Gemini/OpenAI/SMTP keys degrade safely without paid network calls")
    void missingOptionalApiKeys_DegradeSafely() {
        CvParsingServiceImpl cv = new CvParsingServiceImpl();
        ReflectionTestUtils.setField(cv, "apiKey", "");
        CvParsedDataResponse parsed = cv.parseCvText("Candidate resume text with Java and Spring Boot");
        assertThat(parsed).isNotNull();
        assertThat(parsed.getFullName()).isNull();

        JavaMailSender mailSender = mock(JavaMailSender.class);
        EmailServiceImpl emailService = new EmailServiceImpl(mailSender);
        ReflectionTestUtils.setField(emailService, "fromEmail", "");
        ReflectionTestUtils.setField(emailService, "mailPassword", "");
        assertThatCode(() -> emailService.sendOtpEmail("user@hirify.vn", "123456")).doesNotThrowAnyException();
        verify(mailSender, never()).createMimeMessage();
    }

    @Test
    @DisplayName("Redis unavailability triggers In-Memory rate-limit fallback and safe OTP RedisUnavailableException")
    void redisUnavailability_HandledGracefully() {
        StringRedisTemplate brokenRedis = mock(StringRedisTemplate.class);
        when(brokenRedis.execute(any(RedisScript.class), anyList(), any(), any(), any(), any()))
                .thenThrow(new RedisConnectionFailureException("Redis connection refused"));

        ChatRateLimiterServiceImpl limiter = new ChatRateLimiterServiceImpl();
        ReflectionTestUtils.setField(limiter, "redisTemplate", brokenRedis);
        ReflectionTestUtils.setField(limiter, "enabled", true);
        ReflectionTestUtils.setField(limiter, "userMaxRequests", 2);
        ReflectionTestUtils.setField(limiter, "ipMaxRequests", 10);
        ReflectionTestUtils.setField(limiter, "windowSeconds", 60);

        limiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1");
        limiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1");
        assertThatThrownBy(() -> limiter.checkChatRateLimit("candidate@hirify.vn", "127.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class);

        ValueOperations<String, String> valueOps = mock(ValueOperations.class);
        when(brokenRedis.opsForValue()).thenReturn(valueOps);
        when(valueOps.setIfAbsent(anyString(), anyString(), anyLong(), any()))
                .thenThrow(new RedisConnectionFailureException("Redis offline"));

        OtpStorageServiceImpl otpStorage = new OtpStorageServiceImpl(brokenRedis, new ObjectMapper());
        ReflectionTestUtils.setField(otpStorage, "otpExpirationMs", 180000L);
        ReflectionTestUtils.setField(otpStorage, "resendCooldownMs", 60000L);
        ReflectionTestUtils.setField(otpStorage, "maxAttempts", 5);

        assertThatThrownBy(() -> otpStorage.saveOtp("user@hirify.vn", "123456"))
                .isInstanceOf(RedisUnavailableException.class)
                .hasMessageContaining("Redis");
    }

    @Test
    @DisplayName("ML Moderation honors feature flag and falls back safely on HTTP 503 while parsing 200 responses")
    void mlModeration_FeatureFlagAndMockServerContract() throws Exception {
        JobModerationGatewayImpl gateway = new JobModerationGatewayImpl();
        ReflectionTestUtils.setField(gateway, "enabled", false);
        ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:65431");
        ReflectionTestUtils.setField(gateway, "timeoutMs", 1500);

        JobModerationGateway.ModerationDecision disabled = gateway.checkJob("Tuyển Java Developer");
        assertThat(disabled.available()).isFalse();
        assertThat(disabled.label()).isNull();

        AtomicReference<String> receivedApiKey = new AtomicReference<>();
        AtomicReference<Integer> statusCode = new AtomicReference<>(503);
        AtomicReference<String> bodyRef = new AtomicReference<>("{\"detail\":\"Model checkpoint not loaded\"}");

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/moderation/jobs", exchange -> {
            receivedApiKey.set(exchange.getRequestHeaders().getFirst("x-api-key"));
            byte[] bytes = bodyRef.get().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(statusCode.get(), bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            int port = server.getAddress().getPort();
            ReflectionTestUtils.setField(gateway, "enabled", true);
            ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:" + port);
            ReflectionTestUtils.setField(gateway, "apiKey", "internal-ml-secret");

            // Case 1: HTTP 503 missing checkpoint -> manual-review fallback
            JobModerationGateway.ModerationDecision unavailable = gateway.checkJob("Tuyển kỹ sư phần mềm");
            assertThat(unavailable.available()).isFalse();
            assertThat(unavailable.label()).isNull();
            assertThat(unavailable.confidence()).isNull();
            assertThat(receivedApiKey.get()).isEqualTo("internal-ml-secret");

            // Case 2: HTTP 200 -> parses label, confidence, scores, model_version
            statusCode.set(200);
            bodyRef.set("{\"label\":\"SCAM\",\"confidence\":0.94,\"model_version\":\"phobert-v2\",\"scores\":{\"SCAM\":0.94,\"SAFE\":0.06}}");
            JobModerationGateway.ModerationDecision scam = gateway.checkJob("Tuyển việc nhẹ lương cao đóng phí 500k");
            assertThat(scam.available()).isTrue();
            assertThat(scam.label()).isEqualTo("SCAM");
            assertThat(scam.confidence()).isEqualTo(0.94);
            assertThat(scam.modelVersion()).isEqualTo("phobert-v2");
            assertThat(scam.scores()).containsEntry("SCAM", 0.94);
        } finally {
            server.stop(0);
        }
    }
}
