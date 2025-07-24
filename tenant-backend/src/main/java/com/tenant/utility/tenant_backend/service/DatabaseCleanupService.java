package com.tenant.utility.tenant_backend.service;

import com.tenant.utility.tenant_backend.auth.repository.UserRepository;
import com.tenant.utility.tenant_backend.billing.repository.BillRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
public class DatabaseCleanupService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BillRepository billRepository;

    /**
     * Complete database cleanup - deletes all data
     * @return Map with cleanup results
     */
    @Transactional
    public Map<String, Object> cleanupDatabase() {
        Map<String, Object> result = new HashMap<>();
        
        try {
            // Get counts before deletion
            long userCount = userRepository.count();
            long billCount = billRepository.count();
            
            // Delete all data (in correct order to avoid foreign key issues)
            userRepository.deleteAll();
            billRepository.deleteAll();
            
            // Clear any cached data
            userRepository.flush();
            billRepository.flush();
            
            result.put("success", true);
            result.put("message", "Database cleaned successfully");
            result.put("deletedUsers", userCount);
            result.put("deletedBills", billCount);
            result.put("timestamp", System.currentTimeMillis());
            
        } catch (Exception e) {
            result.put("success", false);
            result.put("message", "Error cleaning database: " + e.getMessage());
            result.put("error", e.getClass().getSimpleName());
        }
        
        return result;
    }

    /**
     * Get current database statistics
     * @return Map with current data counts
     */
    public Map<String, Object> getDatabaseStats() {
        Map<String, Object> stats = new HashMap<>();
        
        stats.put("userCount", userRepository.count());
        stats.put("billCount", billRepository.count());
        stats.put("timestamp", System.currentTimeMillis());
        
        return stats;
    }
} 