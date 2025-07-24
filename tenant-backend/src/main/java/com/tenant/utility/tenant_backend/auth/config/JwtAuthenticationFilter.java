package com.tenant.utility.tenant_backend.auth.config;

import com.tenant.utility.tenant_backend.auth.service.CustomUserDetailsService;
import com.tenant.utility.tenant_backend.auth.util.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        // Skip JWT filtering for public endpoints
        return path.startsWith("/api/v1/auth/login") || 
               path.startsWith("/api/v1/auth/register") ||
               path.equals("/error") ||
               path.equals("/favicon.ico") ||
               path.equals("/h2-console");
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        try {
            String authHeader = request.getHeader("Authorization");
            String token = null;
            String email = null;

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                token = authHeader.substring(7);
                
                // Validate token format
                if (token.trim().isEmpty()) {
                    logger.warn("Empty JWT token provided");
                    filterChain.doFilter(request, response);
                    return;
                }

                try {
                    email = jwtUtil.extractEmail(token);
                } catch (Exception e) {
                    logger.warn("Error extracting email from token: {}", e.getMessage());
                    filterChain.doFilter(request, response);
                    return;
                }
            }

            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                try {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                    if (jwtUtil.isValidToken(token) && jwtUtil.isAccessToken(token)) {
                        UsernamePasswordAuthenticationToken authToken =
                                new UsernamePasswordAuthenticationToken(
                                        userDetails, null, userDetails.getAuthorities()
                                );
                        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authToken);
                        logger.debug("Authentication successful for user: {}", email);
                    } else {
                        logger.warn("Invalid or expired token for user: {}", email);
                    }
                } catch (Exception e) {
                    logger.error("Error processing authentication for user {}: {}", email, e.getMessage());
                }
            }

            filterChain.doFilter(request, response);
        } catch (Exception e) {
            logger.error("Unexpected error in JWT filter: {}", e.getMessage());
            filterChain.doFilter(request, response);
        }
    }
}
