package com.tenant.utility.tenant_backend.auth.repository;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    
    // Find users by role
    List<User> findByRole(Role role);
}
