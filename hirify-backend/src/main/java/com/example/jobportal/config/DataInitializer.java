package com.example.jobportal.config;

import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Locale;

@Configuration
@SuppressWarnings("null")
public class DataInitializer {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    CommandLineRunner initRoles(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin.enabled:false}") boolean adminBootstrapEnabled,
            @Value("${app.bootstrap.admin.email:}") String adminEmail,
            @Value("${app.bootstrap.admin.password:}") String adminPassword,
            @Value("${app.bootstrap.admin.full-name:Quản Trị Viên Hệ Thống}") String adminFullName,
            @Value("${app.bootstrap.admin.only-if-no-admin:true}") boolean onlyIfNoAdmin) {
        return args -> {
            createRoleIfNotFound(roleRepository, RoleName.ROLE_CANDIDATE, "Quyền dành cho Ứng viên");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_RECRUITER, "Quyền dành cho Nhà tuyển dụng");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_ADMIN, "Quyền dành cho Quản trị viên");

            bootstrapAdminIfConfigured(
                    roleRepository,
                    userRepository,
                    passwordEncoder,
                    adminBootstrapEnabled,
                    adminEmail,
                    adminPassword,
                    adminFullName,
                    onlyIfNoAdmin);
        };
    }

    static void bootstrapAdminIfConfigured(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            boolean enabled,
            String rawEmail,
            String rawPassword,
            String rawFullName,
            boolean onlyIfNoAdmin) {
        if (!enabled) {
            return;
        }

        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
        String password = rawPassword == null ? "" : rawPassword;
        if (email.isBlank() || password.isBlank()) {
            log.info("Admin bootstrap skipped because email or password is not configured.");
            return;
        }
        if (password.length() < 8) {
            log.warn("Admin bootstrap skipped because password does not meet the minimum 8-character length.");
            return;
        }

        if (onlyIfNoAdmin && userRepository.countActiveUsersByRole(RoleName.ROLE_ADMIN) > 0) {
            log.info("Admin bootstrap skipped because an active ROLE_ADMIN account already exists.");
            return;
        }

        if (userRepository.existsByEmail(email)) {
            log.info("Admin bootstrap skipped because account '{}' already exists.", email);
            return;
        }

        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseThrow(() -> new IllegalStateException("ROLE_ADMIN is not initialized."));

        String fullName = (rawFullName == null || rawFullName.isBlank())
                ? "Quản Trị Viên Hệ Thống"
                : rawFullName.trim();

        User adminUser = User.builder()
                .email(email)
                .password(passwordEncoder.encode(password))
                .fullName(fullName)
                .role(adminRole)
                .isActive(true)
                .build();

        userRepository.save(adminUser);
        log.info("Bootstrapped initial ROLE_ADMIN account '{}'.", email);
    }

    private void createRoleIfNotFound(RoleRepository repository, RoleName roleName, String description) {
        if (!repository.existsByName(roleName)) {
            Role role = new Role();
            role.setName(roleName);
            role.setDescription(description);
            repository.save(role);
        }
    }
}
