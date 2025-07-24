package com.tenant.utility.tenant_backend.auth.dto;

import com.tenant.utility.tenant_backend.auth.entity.Role;

public class AuthResponse {
    private String accessToken;
    private String refreshToken;
    private String token; // For backward compatibility
    private String email;
    private String name;
    private Role role;

    public AuthResponse() {}

    public AuthResponse(String token) {
        this.token = token;
        this.accessToken = token;
    }

    public AuthResponse(String accessToken, String refreshToken) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.token = accessToken; // For backward compatibility
    }

    public AuthResponse(String accessToken, String refreshToken, String email, String name, Role role) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.token = accessToken; // For backward compatibility
        this.email = email;
        this.name = name;
        this.role = role;
    }

    // Getters & Setters
    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
        this.accessToken = token;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
        this.token = accessToken; // For backward compatibility
    }

    public String getRefreshToken() {
        return refreshToken;
    }

    public void setRefreshToken(String refreshToken) {
        this.refreshToken = refreshToken;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }
}
