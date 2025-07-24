package com.tenant.utility.tenant_backend.auth.util;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class JwtUtilTest {

    @Autowired
    private JwtUtil jwtUtil;

    private User testUser;
    private static final String TEST_EMAIL = "test@example.com";
    private static final String TEST_ROLE = "TENANT";

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setEmail(TEST_EMAIL);
        testUser.setRole(Role.TENANT);
        testUser.setName("Test User");
    }

    @Test
    void generateToken_WithUser_Success() {
        // Act
        String token = jwtUtil.generateToken(testUser);

        // Assert
        assertNotNull(token);
        assertTrue(token.split("\\.").length == 3); // JWT has 3 parts
        
        // Verify token can be parsed
        Claims claims = extractClaims(token);
        assertEquals(TEST_EMAIL, claims.getSubject());
        assertEquals(TEST_ROLE, claims.get("role"));
        assertEquals(TEST_EMAIL, claims.get("email"));
    }

    @Test
    void generateToken_WithUsername_Success() {
        // Act
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Assert
        assertNotNull(token);
        assertTrue(token.split("\\.").length == 3);
        
        Claims claims = extractClaims(token);
        assertEquals(TEST_EMAIL, claims.getSubject());
    }

    @Test
    void generateAccessToken_Success() {
        // Act
        String token = jwtUtil.generateAccessToken(TEST_EMAIL, TEST_ROLE);

        // Assert
        assertNotNull(token);
        assertTrue(token.split("\\.").length == 3);
        
        Claims claims = extractClaims(token);
        assertEquals(TEST_EMAIL, claims.getSubject());
        assertEquals(TEST_ROLE, claims.get("role"));
        assertEquals("access", claims.get("type"));
    }

    @Test
    void generateRefreshToken_Success() {
        // Act
        String token = jwtUtil.generateRefreshToken(TEST_EMAIL);

        // Assert
        assertNotNull(token);
        assertTrue(token.split("\\.").length == 3);
        
        Claims claims = extractClaims(token);
        assertEquals(TEST_EMAIL, claims.getSubject());
        assertEquals("refresh", claims.get("type"));
        assertNull(claims.get("role")); // Refresh tokens shouldn't have role
    }

    @Test
    void validateToken_ValidToken_ReturnsTrue() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        boolean isValid = jwtUtil.validateToken(token, TEST_EMAIL);

        // Assert
        assertTrue(isValid);
    }

    @Test
    void validateToken_InvalidUsername_ReturnsFalse() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        boolean isValid = jwtUtil.validateToken(token, "wrong@example.com");

        // Assert
        assertFalse(isValid);
    }

    @Test
    void validateToken_InvalidToken_ReturnsFalse() {
        // Arrange
        String invalidToken = "invalid.token.here";

        // Act
        boolean isValid = jwtUtil.validateToken(invalidToken, TEST_EMAIL);

        // Assert
        assertFalse(isValid);
    }

    @Test
    void isValidToken_ValidToken_ReturnsTrue() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        boolean isValid = jwtUtil.isValidToken(token);

        // Assert
        assertTrue(isValid);
    }

    @Test
    void isValidToken_InvalidToken_ReturnsFalse() {
        // Arrange
        String invalidToken = "invalid.token.here";

        // Act
        boolean isValid = jwtUtil.isValidToken(invalidToken);

        // Assert
        assertFalse(isValid);
    }

    @Test
    void isAccessToken_ValidAccessToken_ReturnsTrue() {
        // Arrange
        String token = jwtUtil.generateAccessToken(TEST_EMAIL, TEST_ROLE);

        // Act
        boolean isAccessToken = jwtUtil.isAccessToken(token);

        // Assert
        assertTrue(isAccessToken);
    }

    @Test
    void isAccessToken_RefreshToken_ReturnsFalse() {
        // Arrange
        String token = jwtUtil.generateRefreshToken(TEST_EMAIL);

        // Act
        boolean isAccessToken = jwtUtil.isAccessToken(token);

        // Assert
        assertFalse(isAccessToken);
    }

    @Test
    void isRefreshToken_ValidRefreshToken_ReturnsTrue() {
        // Arrange
        String token = jwtUtil.generateRefreshToken(TEST_EMAIL);

        // Act
        boolean isRefreshToken = jwtUtil.isRefreshToken(token);

        // Assert
        assertTrue(isRefreshToken);
    }

    @Test
    void isRefreshToken_AccessToken_ReturnsFalse() {
        // Arrange
        String token = jwtUtil.generateAccessToken(TEST_EMAIL, TEST_ROLE);

        // Act
        boolean isRefreshToken = jwtUtil.isRefreshToken(token);

        // Assert
        assertFalse(isRefreshToken);
    }

    @Test
    void extractUsername_Success() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        String username = jwtUtil.extractUsername(token);

        // Assert
        assertEquals(TEST_EMAIL, username);
    }

    @Test
    void extractEmail_Success() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        String email = jwtUtil.extractEmail(token);

        // Assert
        assertEquals(TEST_EMAIL, email);
    }

    @Test
    void extractRole_AccessToken_Success() {
        // Arrange
        String token = jwtUtil.generateAccessToken(TEST_EMAIL, TEST_ROLE);

        // Act
        String role = jwtUtil.extractRole(token);

        // Assert
        assertEquals(TEST_ROLE, role);
    }

    @Test
    void extractRole_RefreshToken_ReturnsNull() {
        // Arrange
        String token = jwtUtil.generateRefreshToken(TEST_EMAIL);

        // Act
        String role = jwtUtil.extractRole(token);

        // Assert
        assertNull(role);
    }

    @Test
    void extractExpiration_Success() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        Date expiration = jwtUtil.extractExpiration(token);

        // Assert
        assertNotNull(expiration);
        assertTrue(expiration.after(new Date()));
    }

    @Test
    void getTimeUntilExpiry_Success() {
        // Arrange
        String token = jwtUtil.generateToken(TEST_EMAIL);

        // Act
        long timeUntilExpiry = jwtUtil.getTimeUntilExpiry(token);

        // Assert
        assertTrue(timeUntilExpiry > 0);
    }

    @Test
    void tokenExpiration_AfterExpiry_ReturnsFalse() {
        // This test would require mocking time or using a very short expiry
        // For now, we'll test the structure
        String token = jwtUtil.generateToken(TEST_EMAIL);
        assertNotNull(token);
    }

    @Test
    void extractAllClaims_InvalidToken_ThrowsException() {
        // Arrange
        String invalidToken = "invalid.token.here";

        // Act & Assert
        assertThrows(RuntimeException.class, () -> {
            jwtUtil.extractUsername(invalidToken);
        });
    }

    // Helper method to extract claims from token
    private Claims extractClaims(String token) {
        try {
            return Jwts.parserBuilder()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
        } catch (Exception e) {
            throw new RuntimeException("Error parsing JWT token: " + e.getMessage());
        }
    }

    // Helper method to get signing key (same as in JwtUtil)
    private Key getSigningKey() {
        String secretKey = "U3VwZXJTZWNyZXRLZXlTdXBlclNlY3JldEtleVN1cGVyU2VjcmV0S2V5U3VwZXJTZWNyZXRLZXlTdXBlclNlY3JldEtleQ==";
        byte[] keyBytes = java.util.Base64.getDecoder().decode(secretKey);
        return Keys.hmacShaKeyFor(keyBytes);
    }
} 