package com.example.jobportal.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@Configuration
@EnableJpaAuditing
public class JpaConfig {
    // Tách @EnableJpaAuditing khỏi JobportalApplication để không làm hỏng @WebMvcTest
}