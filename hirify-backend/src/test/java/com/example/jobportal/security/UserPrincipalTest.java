package com.example.jobportal.security;

import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("null")
class UserPrincipalTest {
    @Test
    void createsPrincipalWithRoleAuthorityAndUserFields() {
        Role role = Role.builder().name(RoleName.ROLE_CANDIDATE).build();
        User user = User.builder()
                .id(7L)
                .email("candidate@example.com")
                .password("secret")
                .isActive(true)
                .role(role)
                .build();

        UserPrincipal principal = UserPrincipal.create(user);
        assertThat(principal.getId()).isEqualTo(7L);
        assertThat(principal.getUsername()).isEqualTo("candidate@example.com");
        assertThat(principal.getPassword()).isEqualTo("secret");
        assertThat(principal.getAuthorities()).extracting(Object::toString).containsExactly("ROLE_CANDIDATE"); // 👈 Đã chỉnh chuẩn
        assertThat(principal.isEnabled()).isTrue();
        assertThat(principal.isAccountNonExpired()).isTrue();
        assertThat(principal.isAccountNonLocked()).isTrue();
        assertThat(principal.isCredentialsNonExpired()).isTrue();
    }

    @Test
    void inactiveUserProducesDisabledPrincipal() {
        Role role = Role.builder().name(RoleName.ROLE_RECRUITER).build();
        User user = User.builder()
                .email("recruiter@example.com")
                .password("secret")
                .isActive(false)
                .role(role)
                .build();

        assertThat(UserPrincipal.create(user).isEnabled()).isFalse();
    }
}