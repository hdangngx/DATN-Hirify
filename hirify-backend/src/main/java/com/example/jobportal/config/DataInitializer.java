package com.example.jobportal.config;

import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.repository.RoleRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initRoles(RoleRepository roleRepository) {
        return args -> {
            createRoleIfNotFound(roleRepository, RoleName.ROLE_CANDIDATE, "Quyền dành cho Ứng viên");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_RECRUITER, "Quyền dành cho Nhà tuyển dụng");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_ADMIN, "Quyền dành cho Quản trị viên");
        };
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
