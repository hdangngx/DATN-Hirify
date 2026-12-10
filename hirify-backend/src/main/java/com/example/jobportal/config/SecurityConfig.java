package com.example.jobportal.config;

import com.example.jobportal.security.JwtAuthenticationFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .exceptionHandling(exception -> exception
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setContentType("application/json; charset=UTF-8");
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.getWriter().write(
                        "{\"success\":false,\"message\":\"Chưa đăng nhập hoặc token đã hết hạn\"}"
                    );
                })
                .accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setContentType("application/json; charset=UTF-8");
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.getWriter().write(
                        "{\"success\":false,\"message\":\"Không có quyền truy cập\"}"
                    );
                })
            )
            .authorizeHttpRequests(auth -> auth
                // Cho phép các dispatch nội bộ ASYNC và ERROR (bắt buộc trong Spring Security 6 khi dùng SseEmitter/Async)
                .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()

                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public APIs & Healthcheck
                .requestMatchers(
                    "/actuator/health",
                    "/actuator/health/**",
                    "/api/v1/auth/**",
                    "/v3/api-docs/**",
                    "/swagger-ui/**",
                    "/swagger-ui.html"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/jobs/**",
                    "/api/v1/companies/**",
                    "/api/v1/skills/**",
                    "/api/v1/home/**"
                ).permitAll()

                // Chatbot AI - Hỗ trợ đầy đủ tất cả vai trò (Ứng viên, Nhà tuyển dụng, Quản trị viên)
                .requestMatchers("/api/v1/chat/**")
                    .hasAnyAuthority("ROLE_CANDIDATE", "ROLE_RECRUITER", "ROLE_ADMIN", "ADMIN")

                // Shared skill catalog is also used by recruiter job forms.
                .requestMatchers(HttpMethod.GET, "/api/v1/candidate/skills").authenticated()

                // Candidate-only profile, CV, applications and matching workflows.
                .requestMatchers(
                    "/api/v1/candidate/**",
                    "/api/v1/recommendations/**",
                    "/api/v1/applications/apply",
                    "/api/v1/applications/my-applications"
                ).hasAuthority("ROLE_CANDIDATE")

                .requestMatchers("/api/v1/applications/companies/**")
                    .hasAuthority("ROLE_RECRUITER")

                // Recruiter
                .requestMatchers("/api/v1/recruiter/**")
                    .hasAuthority("ROLE_RECRUITER")

                // Admin
                .requestMatchers("/api/v1/admin/**")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN")

                // Các API còn lại yêu cầu đăng nhập
                .anyRequest().authenticated()
            )
            .headers(headers -> headers
                .frameOptions(frame -> frame.disable())
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOriginPatterns(List.of("*"));
        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ));
        configuration.setAllowedHeaders(List.of(
            "Authorization",
            "Content-Type",
            "X-Requested-With"
        ));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
