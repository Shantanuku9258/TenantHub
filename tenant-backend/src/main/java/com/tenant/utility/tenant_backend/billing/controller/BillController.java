package com.tenant.utility.tenant_backend.billing.controller;

import com.tenant.utility.tenant_backend.billing.dto.BillRequest;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.service.BillService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;
import java.util.stream.Collectors;
import com.tenant.utility.tenant_backend.auth.entity.User;

@RestController
@RequestMapping("/api/bills")
@Validated
public class BillController {

    private static final Logger logger = LoggerFactory.getLogger(BillController.class);
    private final BillService billService;

    public BillController(BillService billService) {
        this.billService = billService;
    }

    // Get all bills for current user (direct + shared)
    @GetMapping("/my-bills")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<List<Bill>> getMyBills(Principal principal) {
        if (principal == null) {
            logger.error("Principal is null in getMyBills. User is not authenticated or token is missing.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            String userEmail = principal.getName();
            logger.info("Fetching bills for user: {}", userEmail);
            
            List<Bill> bills = billService.getBillsForTenant(userEmail);
            
            logger.info("Retrieved {} bills for user: {}", bills.size(), userEmail);
            
            // Log bill details for debugging
            for (Bill bill : bills) {
                logger.debug("Bill ID: {}, Utility: {}, Amount: {}, Status: {}, Created by: {}, Shared with: {} tenants", 
                    bill.getId(), 
                    bill.getUtilityName(), 
                    bill.getAmount(), 
                    bill.getStatus(),
                    bill.getCreatedBy() != null ? bill.getCreatedBy().getEmail() : "null",
                    bill.getSharedWithTenants() != null ? bill.getSharedWithTenants().size() : 0);
            }
            
            return ResponseEntity.ok(bills);
        } catch (IllegalArgumentException e) {
            logger.error("Invalid request for user: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            logger.error("Error fetching bills: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Get bills by role (ADMIN only)
    @GetMapping("/role/{role}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Bill>> getBillsByRole(@PathVariable String role) {
        try {
            List<Bill> bills = billService.getBillsByRole(role);
            return ResponseEntity.ok(bills);
        } catch (Exception e) {
            logger.error("Error fetching bills by role {}: {}", role, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Filter bills for current user
    @GetMapping("/my-bills/filter")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<List<Bill>> filterMyBills(
            @RequestParam(required = false) Boolean paid,
            @RequestParam(required = false) String utilityName,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDueDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDueDate,
            Principal principal
    ) {
        try {
            String userEmail = principal.getName();
            List<Bill> bills = billService.filterBills(userEmail, paid, utilityName, startDueDate, endDueDate);
            return ResponseEntity.ok(bills);
        } catch (Exception e) {
            logger.error("Error filtering bills for user {}: {}", principal.getName(), e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Admin creates a bill for a specific unit
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Bill> createBill(@Valid @RequestBody BillRequest billRequest) {
        try {
            Bill bill = billService.createBill(billRequest);
            return ResponseEntity.status(HttpStatus.CREATED).body(bill);
        } catch (Exception e) {
            logger.error("Error creating bill: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Owner or Tenant creates a shared bill
    @PostMapping("/shared")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Bill> createSharedBill(@Valid @RequestBody BillRequest billRequest, Principal principal) {
        try {
            logger.info("Creating shared bill by: {}", principal.getName());
            logger.info("Bill request details: utilityName={}, amount={}, dueDate={}, sharedTenants={}", 
                billRequest.getUtilityName(), 
                billRequest.getAmount(), 
                billRequest.getDueDate(),
                billRequest.getSharedTenantEmails());
            
            Bill result = billService.createSharedBill(billRequest, principal.getName());
            
            logger.info("Successfully created shared bill with ID: {} for user: {}", result.getId(), principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(result);
        } catch (Exception e) {
            logger.error("Error creating shared bill for user {}: {}", principal.getName(), e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Owner creates a bill for tenants
    @PostMapping("/owner")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<Bill> createOwnerBill(@Valid @RequestBody BillRequest billRequest, Principal principal) {
        try {
            logger.info("Creating owner bill by: {}", principal.getName());
            Bill result = billService.createOwnerBill(billRequest, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(result);
        } catch (Exception e) {
            logger.error("Error creating owner bill: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Update bill
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Bill> updateBill(@PathVariable Long id, @Valid @RequestBody BillRequest billRequest, Principal principal) {
        try {
            Bill bill = billService.updateBill(id, billRequest, principal.getName());
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            logger.error("Error updating bill {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Delete bill
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Void> deleteBill(@PathVariable Long id, Principal principal) {
        try {
            billService.deleteBill(id, principal.getName());
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            logger.error("Error deleting bill {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // Mark bill as paid
    @PutMapping("/{id}/pay")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Bill> markBillAsPaid(@PathVariable Long id, Principal principal) {
        try {
            String userEmail = principal.getName();
            Bill bill = billService.markBillAsPaid(id, userEmail);
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            logger.error("Error marking bill {} as paid: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Get payment history for current user
    @GetMapping("/my-payments")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<List<Bill>> getMyPaymentHistory(Principal principal) {
        try {
            String userEmail = principal.getName();
            List<Bill> history = billService.getPaymentHistory(userEmail);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            logger.error("Error fetching payment history for {}: {}", principal.getName(), e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Get payment history with filters for current user
    @GetMapping("/my-payments/filter")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<List<Bill>> getMyPaymentHistoryWithFilters(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) String startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) String endDate,
            @RequestParam(required = false) Double minAmount,
            @RequestParam(required = false) Double maxAmount,
            Principal principal
    ) {
        try {
            String userEmail = principal.getName();
            List<Bill> history = billService.getPaymentHistoryWithFilters(userEmail, startDate, endDate, minAmount, maxAmount);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            logger.error("Error fetching filtered payment history for {}: {}", principal.getName(), e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Analytics endpoints for admin dashboard
    @GetMapping("/analytics/total-bills")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getTotalBills() {
        try {
            Map<String, Object> stats = billService.getTotalBills();
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching total bills analytics: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/analytics/total-amount")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getTotalAmount() {
        try {
            Map<String, Object> stats = billService.getTotalAmount();
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching total amount analytics: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/analytics/paid-vs-unpaid")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getPaidVsUnpaidStats() {
        try {
            Map<String, Object> stats = billService.getPaidVsUnpaidStats();
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching paid vs unpaid stats: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/analytics/monthly-revenue")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getMonthlyRevenue() {
        try {
            Map<String, Object> stats = billService.getMonthlyRevenue();
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching monthly revenue: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/analytics/utility-breakdown")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getUtilityBreakdown() {
        try {
            Map<String, Object> stats = billService.getUtilityBreakdown();
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching utility breakdown: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Get my bill statistics
    @GetMapping("/my-stats")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> getMyBillStats(Principal principal) {
        try {
            String userEmail = principal.getName();
            Map<String, Object> stats = billService.getBillStatsForUser(userEmail);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            logger.error("Error fetching bill stats for {}: {}", principal.getName(), e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Get specific bill by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Bill> getBillById(@PathVariable Long id, Principal principal) {
        try {
            String userEmail = principal.getName();
            Bill bill = billService.getBillById(id);
            
            // Check if user has access to this bill
            if (!bill.getCreatedBy().getEmail().equals(userEmail)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            logger.error("Error fetching bill {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Update bill sharing (add/remove tenants from shared list)
    @PutMapping("/{billId}/sharing")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<Bill> updateBillSharing(@PathVariable Long billId, @RequestBody List<String> sharedEmails, Principal principal) {
        try {
            logger.info("Updating bill sharing for bill {} by: {}", billId, principal.getName());
            Bill result = billService.updateBillSharing(billId, sharedEmails, principal.getName());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error updating bill sharing: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Remove a specific tenant from bill sharing
    @DeleteMapping("/{billId}/sharing/{tenantEmail}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<Bill> removeTenantFromSharing(@PathVariable Long billId, @PathVariable String tenantEmail, Principal principal) {
        try {
            logger.info("Removing tenant {} from bill {} sharing by: {}", tenantEmail, billId, principal.getName());
            Bill result = billService.removeTenantFromSharing(billId, tenantEmail, principal.getName());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error removing tenant from sharing: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Add a tenant to bill sharing
    @PostMapping("/{billId}/sharing/{tenantEmail}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<Bill> addTenantToSharing(@PathVariable Long billId, @PathVariable String tenantEmail, Principal principal) {
        try {
            Bill result = billService.addTenantToSharing(billId, tenantEmail, principal.getName());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error adding tenant to sharing: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    // Debug endpoint to check bill sharing status
    @GetMapping("/debug/sharing/{billId}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> debugBillSharing(@PathVariable Long billId, Principal principal) {
        try {
            Bill bill = billService.getBillById(billId);
            Map<String, Object> debugInfo = new HashMap<>();
            debugInfo.put("billId", bill.getId());
            debugInfo.put("utilityName", bill.getUtilityName());
            debugInfo.put("createdBy", bill.getCreatedBy() != null ? bill.getCreatedBy().getEmail() : "null");
            debugInfo.put("billType", bill.getBillType());
            debugInfo.put("sharedTenantsCount", bill.getSharedWithTenants() != null ? bill.getSharedWithTenants().size() : 0);
            debugInfo.put("sharedTenants", bill.getSharedWithTenants() != null ? 
                bill.getSharedWithTenants().stream().map(User::getEmail).collect(Collectors.toList()) : new ArrayList<>());
            debugInfo.put("currentUser", principal.getName());
            debugInfo.put("userCanSee", bill.getCreatedBy() != null && bill.getCreatedBy().getEmail().equals(principal.getName()) ||
                (bill.getSharedWithTenants() != null && bill.getSharedWithTenants().stream()
                    .anyMatch(user -> user.getEmail().equals(principal.getName()))));
            
            return ResponseEntity.ok(debugInfo);
        } catch (Exception e) {
            logger.error("Error in debug endpoint: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }

    // Test endpoint to verify database connectivity
    @GetMapping("/debug/test")
    public ResponseEntity<Map<String, Object>> testDatabase() {
        try {
            Map<String, Object> testInfo = new HashMap<>();
            testInfo.put("status", "Database connection successful");
            testInfo.put("timestamp", java.time.LocalDateTime.now());
            return ResponseEntity.ok(testInfo);
        } catch (Exception e) {
            logger.error("Database test failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }

    @GetMapping("/tenant/{email}")
    public Object getBillsForTenant(@PathVariable String email) {
        return billService.getBillsForTenantWithPaymentStatus(email);
    }

    @GetMapping("/owner/{email}")
    public Object getBillsCreatedByOwner(@PathVariable String email) {
        return billService.getBillsCreatedByOwnerWithPaymentStatus(email);
    }

}
