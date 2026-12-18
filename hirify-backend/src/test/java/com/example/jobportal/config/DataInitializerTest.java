package com.example.jobportal.config;

import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
class DataInitializerTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void skipsWhenDisabledOrMissingCredentialsOrShortPassword() {
        RoleRepository roleRepo = mock(RoleRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, false, "admin@hirify.local", "StrongPass123!", "Admin", true);
        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, true, "", "StrongPass123!", "Admin", true);
        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, true, "admin@hirify.local", "short", "Admin", true);

        verify(userRepo, never()).save(any());
    }

    @Test
    void skipsWhenActiveAdminAlreadyExistsAndOnlyIfNoAdminIsTrue() {
        RoleRepository roleRepo = mock(RoleRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        when(userRepo.countActiveUsersByRole(RoleName.ROLE_ADMIN)).thenReturn(1L);

        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, true, "newadmin@hirify.local", "StrongPass123!", "Admin", true);

        verify(userRepo, never()).save(any());
    }

    @Test
    void skipsWhenEmailAlreadyExistsWithoutOverwritingPassword() {
        RoleRepository roleRepo = mock(RoleRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        when(userRepo.countActiveUsersByRole(RoleName.ROLE_ADMIN)).thenReturn(0L);
        when(userRepo.existsByEmail("admin@hirify.local")).thenReturn(true);

        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, true, "Admin@Hirify.local", "StrongPass123!", "Admin", true);

        verify(userRepo, never()).save(any());
    }

    @Test
    void createsEncodedAdminWhenDatabaseHasNoActiveAdmin() {
        RoleRepository roleRepo = mock(RoleRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        Role adminRole = new Role();
        adminRole.setId(1L);
        adminRole.setName(RoleName.ROLE_ADMIN);

        when(userRepo.countActiveUsersByRole(RoleName.ROLE_ADMIN)).thenReturn(0L);
        when(userRepo.existsByEmail("admin@hirify.local")).thenReturn(false);
        when(roleRepo.findByName(RoleName.ROLE_ADMIN)).thenReturn(Optional.of(adminRole));

        DataInitializer.bootstrapAdminIfConfigured(
                roleRepo, userRepo, passwordEncoder, true, "Admin@Hirify.local", "StrongPass123!", "Quản Trị Viên", true);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepo).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("admin@hirify.local");
        assertThat(saved.getFullName()).isEqualTo("Quản Trị Viên");
        assertThat(saved.getRole()).isEqualTo(adminRole);
        assertThat(saved.getIsActive()).isTrue();
        assertThat(passwordEncoder.matches("StrongPass123!", saved.getPassword())).isTrue();
    }
}
