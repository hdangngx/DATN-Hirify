package com.example.jobportal.service;

public record PendingRegistration(
        String email,
        String encodedPassword,
        String fullName,
        String roleName
) {
}
