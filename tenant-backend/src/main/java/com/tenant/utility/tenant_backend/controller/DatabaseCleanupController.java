package com.tenant.utility.tenant_backend.controller;

import com.tenant.utility.tenant_backend.service.DatabaseCleanupService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class DatabaseCleanupController {

    @Autowired
    private DatabaseCleanupService cleanupService;

    /**
     * Get current database statistics
     */
    @GetMapping("/database/stats")
    public ResponseEntity<Map<String, Object>> getDatabaseStats() {
        Map<String, Object> stats = cleanupService.getDatabaseStats();
        return ResponseEntity.ok(stats);
    }

    /**
     * Clean the entire database (ADMIN only)
     */
    @PostMapping("/database/cleanup")
    public ResponseEntity<Map<String, Object>> cleanupDatabase() {
        Map<String, Object> result = cleanupService.cleanupDatabase();
        
        if ((Boolean) result.get("success")) {
            return ResponseEntity.ok(result);
        } else {
            return ResponseEntity.badRequest().body(result);
        }
    }

    /**
     * Health check endpoint
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        Map<String, Object> health = Map.of(
            "status", "UP",
            "service", "Database Cleanup Service",
            "timestamp", System.currentTimeMillis()
        );
        return ResponseEntity.ok(health);
    }
}
