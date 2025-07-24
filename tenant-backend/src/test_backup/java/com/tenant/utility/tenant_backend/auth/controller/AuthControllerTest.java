package com.tenant.utility.tenant_backend.auth.controller;

import com.tenant.utility.tenant_backend.auth.dto.AuthResponse;
import com.tenant.utility.tenant_backend.auth.dto.LoginRequest;
import com.tenant.utility.tenant_backend.auth.dto.RegisterRequest;
import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    @InjectMocks
    private AuthController authController;

    private LoginRequest loginRequest;
    private RegisterRequest registerRequest;
    private AuthResponse authResponse;
    private Authentication authentication;

    @BeforeEach
    void setUp() {
        loginRequest = new LoginRequest();
        loginRequest.setEmail("test@example.com");
        loginRequest.setPassword("password123");

        registerRequest = new RegisterRequest();
        registerRequest.setEmail("new@example.com");
        registerRequest.setPassword("password123");
        registerRequest.setName("New User");
        registerRequest.setRole(Role.TENANT);

        authResponse = new AuthResponse();
        authResponse.setAccessToken("accessToken");
        authResponse.setRefreshToken("refreshToken");
        authResponse.setEmail("test@example.com");
        authResponse.setName("Test User");
        authResponse.setRole(Role.TENANT);

        authentication = new UsernamePasswordAuthenticationToken(
                "test@example.com",
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_TENANT"))
        );
    }

    @Test
    void login_Success() {
        // Arrange
        when(authService.login(loginRequest)).thenReturn(authResponse);

        // Act
        ResponseEntity<AuthResponse> response = authController.login(loginRequest);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(authResponse, response.getBody());
        verify(authService).login(loginRequest);
    }

    @Test
    void login_ServiceThrowsException() {
        // Arrange
        when(authService.login(loginRequest))
                .thenThrow(new RuntimeException("Authentication failed"));

        // Act & Assert
        assertThrows(RuntimeException.class, () -> authController.login(loginRequest));
        verify(authService).login(loginRequest);
    }

    @Test
    void register_Success() {
        // Arrange
        when(authService.register(registerRequest)).thenReturn(authResponse);

        // Act
        ResponseEntity<AuthResponse> response = authController.register(registerRequest);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(authResponse, response.getBody());
        verify(authService).register(registerRequest);
    }

    @Test
    void register_ServiceThrowsException() {
        // Arrange
        when(authService.register(registerRequest))
                .thenThrow(new RuntimeException("Registration failed"));

        // Act & Assert
        assertThrows(RuntimeException.class, () -> authController.register(registerRequest));
        verify(authService).register(registerRequest);
    }

    @Test
    void refreshToken_Success() {
        // Arrange
        Map<String, String> request = Map.of("refreshToken", "validRefreshToken");
        when(authService.refreshToken("validRefreshToken")).thenReturn(authResponse);

        // Act
        ResponseEntity<AuthResponse> response = authController.refreshToken(request);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(authResponse, response.getBody());
        verify(authService).refreshToken("validRefreshToken");
    }

    @Test
    void refreshToken_NullToken() {
        // Arrange
        Map<String, String> request = new HashMap<>();
        request.put("refreshToken", null);

        // Act & Assert
        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class,
                () -> authController.refreshToken(request));
        assertEquals("Refresh token is required", exception.getMessage());
        verify(authService, never()).refreshToken(anyString());
    }

    @Test
    void refreshToken_EmptyToken() {
        // Arrange
        Map<String, String> request = Map.of("refreshToken", "");

        // Act & Assert
        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class,
                () -> authController.refreshToken(request));
        assertEquals("Refresh token is required", exception.getMessage());
        verify(authService, never()).refreshToken(anyString());
    }

    @Test
    void refreshToken_WhitespaceToken() {
        // Arrange
        Map<String, String> request = Map.of("refreshToken", "   ");

        // Act & Assert
        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class,
                () -> authController.refreshToken(request));
        assertEquals("Refresh token is required", exception.getMessage());
        verify(authService, never()).refreshToken(anyString());
    }

    @Test
    void refreshToken_ServiceThrowsException() {
        // Arrange
        Map<String, String> request = Map.of("refreshToken", "validRefreshToken");
        when(authService.refreshToken("validRefreshToken"))
                .thenThrow(new RuntimeException("Token refresh failed"));

        // Act & Assert
        assertThrows(RuntimeException.class, () -> authController.refreshToken(request));
        verify(authService).refreshToken("validRefreshToken");
    }

    @Test
    void logout_Success() {
        // Arrange
        doNothing().when(authService).logout("test@example.com");

        // Act
        ResponseEntity<Map<String, String>> response = authController.logout(authentication);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Logged out successfully", response.getBody().get("message"));
        verify(authService).logout("test@example.com");
    }

    @Test
    void logout_NullAuthentication() {
        // Act
        ResponseEntity<Map<String, String>> response = authController.logout(null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Logged out successfully", response.getBody().get("message"));
        verify(authService, never()).logout(anyString());
    }

    @Test
    void logout_ServiceThrowsException() {
        // Arrange
        doThrow(new RuntimeException("Logout failed")).when(authService).logout("test@example.com");

        // Act & Assert
        assertThrows(RuntimeException.class, () -> authController.logout(authentication));
        verify(authService).logout("test@example.com");
    }

    @Test
    void validateToken_ValidAuthentication() {
        // Act
        ResponseEntity<Map<String, Object>> response = authController.validateToken(authentication);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue((Boolean) response.getBody().get("valid"));
        assertEquals("test@example.com", response.getBody().get("user"));
        assertNotNull(response.getBody().get("authorities"));
    }

    @Test
    void validateToken_NullAuthentication() {
        // Act
        ResponseEntity<Map<String, Object>> response = authController.validateToken(null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertFalse((Boolean) response.getBody().get("valid"));
        assertNull(response.getBody().get("user"));
        assertNull(response.getBody().get("authorities"));
    }

    @Test
    void validateToken_AuthenticationWithMultipleAuthorities() {
        // Arrange
        Authentication multiAuth = new UsernamePasswordAuthenticationToken(
                "test@example.com",
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );

        // Act
        ResponseEntity<Map<String, Object>> response = authController.validateToken(multiAuth);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue((Boolean) response.getBody().get("valid"));
        assertEquals("test@example.com", response.getBody().get("user"));
        assertNotNull(response.getBody().get("authorities"));
    }
} 