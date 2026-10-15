package com.example.jobportal.config;

import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.SkillRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initMasterData(
            RoleRepository roleRepository,
            SkillRepository skillRepository
    ) {
        return args -> {
            createRoleIfNotFound(roleRepository, RoleName.ROLE_CANDIDATE, "Quyền dành cho Ứng viên");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_RECRUITER, "Quyền dành cho Nhà tuyển dụng");
            createRoleIfNotFound(roleRepository, RoleName.ROLE_ADMIN, "Quyền dành cho Quản trị viên");

            createSkillIfNotFound(skillRepository, "Java", "Backend");
            createSkillIfNotFound(skillRepository, "Spring Boot", "Backend");
            createSkillIfNotFound(skillRepository, "PostgreSQL", "Database");
            createSkillIfNotFound(skillRepository, "ReactJS", "Frontend");
            createSkillIfNotFound(skillRepository, "Docker", "DevOps");
            createSkillIfNotFound(skillRepository, "Python", "Backend");
            createSkillIfNotFound(skillRepository, "RESTful API", "Backend");
        };
    }

    private void createRoleIfNotFound(
            RoleRepository repository,
            RoleName roleName,
            String description
    ) {
        if (!repository.existsByName(roleName)) {
            Role role = new Role();
            role.setName(roleName);
            role.setDescription(description);
            repository.save(role);
        }
    }

    private void createSkillIfNotFound(
            SkillRepository repository,
            String name,
            String category
    ) {
        if (!repository.existsByName(name)) {
            Skill skill = Skill.builder()
                    .name(name)
                    .category(category)
                    .build();

            repository.save(skill);
        }
    }
}
