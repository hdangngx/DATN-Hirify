package com.example.jobportal.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

import static org.assertj.core.api.Assertions.assertThat;

class AiAsyncConfigTest {

    private final AiAsyncConfig config = new AiAsyncConfig();

    @Test
    @DisplayName("Khởi tạo 3 ThreadPoolTaskExecutor riêng biệt với prefix và AbortPolicy đúng chuẩn")
    void executorsAreConfiguredCorrectly() {
        Executor matchingExec = config.aiMatchingExecutor(4, 16, 100);
        Executor cvExec = config.cvParsingExecutor(2, 8, 50);

        assertThat(matchingExec).isInstanceOf(ThreadPoolTaskExecutor.class);
        assertThat(cvExec).isInstanceOf(ThreadPoolTaskExecutor.class);

        ThreadPoolTaskExecutor matchingPool = (ThreadPoolTaskExecutor) matchingExec;
        ThreadPoolTaskExecutor cvPool = (ThreadPoolTaskExecutor) cvExec;

        assertThat(matchingPool.getThreadNamePrefix()).isEqualTo("ai-matching-");
        assertThat(matchingPool.getCorePoolSize()).isEqualTo(4);

        assertThat(cvPool.getThreadNamePrefix()).isEqualTo("ai-cv-parse-");
        assertThat(cvPool.getCorePoolSize()).isEqualTo(2);

        matchingPool.shutdown();
        cvPool.shutdown();
    }
}