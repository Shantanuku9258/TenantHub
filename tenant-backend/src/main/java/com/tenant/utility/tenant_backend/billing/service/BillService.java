package com.tenant.utility.tenant_backend.billing.service;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.auth.repository.UserRepository;
import com.tenant.utility.tenant_backend.billing.dto.BillRequest;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.entity.BillPaidTenant;
import com.tenant.utility.tenant_backend.billing.entity.BillPaidTenantId;
import com.tenant.utility.tenant_backend.billing.repository.BillPaidTenantRepository;
import com.tenant.utility.tenant_backend.billing.repository.BillRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BillService {

    private static final Logger logger = LoggerFactory.getLogger(BillService.class);
    private final BillRepository billRepository;
    private final UserRepository userRepository;
    private final BillPaidTenantRepository billPaidTenantRepository;

    public BillService(BillRepository billRepository, UserRepository userRepository, BillPaidTenantRepository billPaidTenantRepository) {
        this.billRepository = billRepository;
        this.userRepository = userRepository;
        this.billPaidTenantRepository = billPaidTenantRepository;
    }

    // Create a bill (admin only)
    public Bill createBill(BillRequest billRequest) {
        logger.info("Creating bill: {}", billRequest.getUtilityName());
        
        // Generate bill number if not provided
        String billNumber = billRequest.getBillNumber();
        if (billNumber == null || billNumber.trim().isEmpty()) {
            billNumber = "BILL-" + System.currentTimeMillis();
        }

        Bill bill = Bill.builder()
                .utilityName(billRequest.getUtilityName())
                .amount(billRequest.getAmount())
                .dueDate(billRequest.getDueDate())
                .billDate(java.time.LocalDate.now())
                .description(billRequest.getDescription())
                .billNumber(billNumber)
                .billType(Bill.BillType.valueOf(billRequest.getBillType()))
                .status(Bill.BillStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        return billRepository.save(bill);
    }

    // Create a shared bill (tenant only)
    public Bill createSharedBill(BillRequest billRequest, String userEmail) {
        userEmail = userEmail.trim().toLowerCase();
        logger.info("Creating shared bill by: {}", userEmail);
        
        User creator = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Defensive: If creator is OWNER, always set createdBy
        boolean isOwner = creator.getRole() != null && creator.getRole().name().equalsIgnoreCase("OWNER");

        // Validate and fetch shared tenants (exclude creator)
        List<User> sharedTenants = new ArrayList<>();
        if (billRequest.getSharedTenantEmails() != null && !billRequest.getSharedTenantEmails().isEmpty()) {
            logger.info("Shared tenant emails received: {}", billRequest.getSharedTenantEmails());
            for (String email : billRequest.getSharedTenantEmails()) {
                String cleanEmail = email.trim().toLowerCase();
                if (!cleanEmail.equals(userEmail)) {
                    Optional<User> userOpt = userRepository.findByEmail(cleanEmail);
                    if (userOpt.isPresent()) {
                        sharedTenants.add(userOpt.get());
                        logger.info("Found user for email: {}", cleanEmail);
                    } else {
                        logger.warn("No user found for email: {}", cleanEmail);
                    }
                }
            }
        }
        logger.info("Total shared tenants found: {}", sharedTenants.size());
        // Remove the restriction that requires at least one shared tenant
        // Allow bills to be created without shared tenants initially

        // Generate bill number if not provided
        String billNumber = billRequest.getBillNumber();
        if (billNumber == null || billNumber.trim().isEmpty()) {
            billNumber = "SHARED-" + System.currentTimeMillis();
        }

        Bill.BillType billType = Bill.BillType.SHARED;
        if (billRequest.getBillType() != null) {
            try {
                billType = Bill.BillType.valueOf(billRequest.getBillType());
            } catch (Exception ignored) {}
        }

        Bill.BillBuilder billBuilder = Bill.builder()
                .utilityName(billRequest.getUtilityName())
                .amount(billRequest.getAmount())
                .dueDate(billRequest.getDueDate())
                .billDate(java.time.LocalDate.now())
                .description(billRequest.getDescription())
                .billNumber(billNumber)
                .billType(billType)
                .status(Bill.BillStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .sharedWithTenants(sharedTenants);

        // Defensive: Always set createdBy if user is OWNER
        if (isOwner) {
            billBuilder.createdBy(creator);
        } else if (billType == Bill.BillType.SHARED) {
            billBuilder.createdBy(creator); // Also set for tenants creating shared bills
        }

        Bill bill = billBuilder.build();
        return billRepository.save(bill);
    }

    // Create an owner bill (owner creates bill for tenants)
    public Bill createOwnerBill(BillRequest billRequest, String userEmail) {
        userEmail = userEmail.trim().toLowerCase();
        logger.info("Creating owner bill by: {}", userEmail);
        
        User creator = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Validate and fetch shared tenants
        List<User> sharedTenants = new ArrayList<>();
        if (billRequest.getSharedTenantEmails() != null) {
            logger.info("Shared tenant emails received: {}", billRequest.getSharedTenantEmails());
            for (String email : billRequest.getSharedTenantEmails()) {
                String cleanEmail = email.trim().toLowerCase();
                Optional<User> userOpt = userRepository.findByEmail(cleanEmail);
                if (userOpt.isPresent()) {
                    sharedTenants.add(userOpt.get());
                    logger.info("Found user for email: {}", cleanEmail);
                } else {
                    logger.warn("No user found for email: {}", cleanEmail);
                }
            }
        }
        logger.info("Total shared tenants found: {}", sharedTenants.size());

        // Generate bill number if not provided
        String billNumber = billRequest.getBillNumber();
        if (billNumber == null || billNumber.trim().isEmpty()) {
            billNumber = "OWNER-" + System.currentTimeMillis();
        }

        Bill bill = Bill.builder()
                .utilityName(billRequest.getUtilityName())
                .amount(billRequest.getAmount())
                .dueDate(billRequest.getDueDate())
                .billDate(java.time.LocalDate.now())
                .description(billRequest.getDescription())
                .billNumber(billNumber)
                .billType(Bill.BillType.SHARED)
                .status(Bill.BillStatus.PENDING)
                .createdBy(creator)
                .createdAt(LocalDateTime.now())
                .sharedWithTenants(sharedTenants)
                .build();

        return billRepository.save(bill);
    }

    // Get bills for a specific tenant
    public List<Bill> getBillsForTenant(String tenantEmail) {
        tenantEmail = tenantEmail.trim().toLowerCase();
        User tenant = userRepository.findByEmail(tenantEmail)
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        logger.info("Fetching bills for tenant: {}", tenantEmail);
        
        // Get bills created by this tenant OR shared with them
        List<Bill> bills = billRepository.findBillsInvolvingTenant(tenant);
        
        logger.info("Found {} bills for tenant: {}", bills.size(), tenantEmail);
        
        // Log details for debugging
        for (Bill bill : bills) {
            logger.debug("Bill ID: {}, Created by: {}, Shared with: {}, Type: {}", 
                bill.getId(), 
                bill.getCreatedBy() != null ? bill.getCreatedBy().getEmail() : "null",
                bill.getSharedWithTenants() != null ? bill.getSharedWithTenants().size() : 0,
                bill.getBillType());
        }
        
        return bills.stream()
                .sorted(Comparator.comparing(Bill::getCreatedAt).reversed())
                .collect(Collectors.toList());
    }

    // Get bills by role
    public List<Bill> getBillsByRole(String role) {
        return billRepository.findByCreatedByRole(Role.valueOf(role));
    }

    // Filter bills
    public List<Bill> filterBills(String userEmail, Boolean paid, String utilityName, 
                                 LocalDate startDueDate, LocalDate endDueDate) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Bill> bills = getBillsForTenant(userEmail);
        
        return bills.stream()
                .filter(bill -> paid == null || 
                        (paid && bill.getStatus() == Bill.BillStatus.PAID) ||
                        (!paid && bill.getStatus() != Bill.BillStatus.PAID))
                .filter(bill -> utilityName == null || 
                        bill.getUtilityName().toLowerCase().contains(utilityName.toLowerCase()))
                .filter(bill -> startDueDate == null || !bill.getDueDate().isBefore(startDueDate))
                .filter(bill -> endDueDate == null || !bill.getDueDate().isAfter(endDueDate))
                .collect(Collectors.toList());
    }

    // Update bill
    public Bill updateBill(Long billId, BillRequest billRequest, String userEmail) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user has permission to update this bill (creator only for now)
        if (bill.getCreatedBy() == null || !bill.getCreatedBy().equals(user)) {
            throw new RuntimeException("Unauthorized to update this bill");
        }
        // Prevent editing if bill is already paid
        if (bill.getStatus() == Bill.BillStatus.PAID) {
            throw new RuntimeException("Cannot edit a paid bill");
        }

        bill.setUtilityName(billRequest.getUtilityName());
        bill.setAmount(billRequest.getAmount());
        bill.setDueDate(billRequest.getDueDate());
        bill.setDescription(billRequest.getDescription());
        if (billRequest.getBillNumber() != null) {
            bill.setBillNumber(billRequest.getBillNumber());
        }
        if (billRequest.getBillType() != null) {
            bill.setBillType(Bill.BillType.valueOf(billRequest.getBillType()));
        }
        bill.setUpdatedAt(LocalDateTime.now());

        return billRepository.save(bill);
    }

    // Delete bill
    public void deleteBill(Long billId, String userEmail) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user has permission to delete this bill (creator only)
        if (bill.getCreatedBy() == null || !bill.getCreatedBy().equals(user)) {
            throw new RuntimeException("Unauthorized to delete this bill");
        }
        // Prevent deleting if bill is already paid
        if (bill.getStatus() == Bill.BillStatus.PAID) {
            throw new RuntimeException("Cannot delete a paid bill");
        }

        billRepository.deleteById(billId);
    }

    // Mark bill as paid
    public Bill markBillAsPaid(Long billId, String userEmail) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Allow creator or shared tenants to mark as paid
        boolean isCreator = bill.getCreatedBy() != null && bill.getCreatedBy().equals(user);
        boolean isSharedTenant = bill.getSharedWithTenants() != null && 
            bill.getSharedWithTenants().stream().anyMatch(tenant -> tenant.equals(user));
        
        if (!isCreator && !isSharedTenant) {
            throw new RuntimeException("Unauthorized to mark this bill as paid");
        }

        bill.setStatus(Bill.BillStatus.PAID);
        bill.setPaymentDate(LocalDateTime.now());
        bill.setUpdatedAt(LocalDateTime.now());

        return billRepository.save(bill);
    }

    // Get payment history
    public List<Bill> getPaymentHistory(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Bills the user created and are paid
        List<Bill> createdPaid = billRepository.findByCreatedBy(user).stream()
                .filter(bill -> bill.getStatus() == Bill.BillStatus.PAID)
                .collect(Collectors.toList());

        // Bills where the user is a shared tenant and has paid (exists entry)
        List<BillPaidTenant> entries = billPaidTenantRepository.findByTenant(user);
        List<Bill> sharedPaid = entries.stream()
                .map(BillPaidTenant::getBill)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        // Merge and distinct
        Set<Long> seen = new HashSet<>();
        List<Bill> result = new ArrayList<>();
        for (Bill b : createdPaid) {
            if (b.getId() != null && seen.add(b.getId())) result.add(b);
        }
        for (Bill b : sharedPaid) {
            if (b.getId() != null && seen.add(b.getId())) result.add(b);
        }

        // Sort by paymentDate desc if available, else createdAt desc
        result.sort(Comparator.comparing((Bill b) -> b.getPaymentDate() != null ? b.getPaymentDate() : b.getCreatedAt(), Comparator.reverseOrder()));
        return result;
    }

    // Get payment history with filters
    public List<Bill> getPaymentHistoryWithFilters(String userEmail, String startDate, 
                                                  String endDate, Double minAmount, Double maxAmount) {
        // Start from combined payment history (created + shared paid)
        List<Bill> paidBills = getPaymentHistory(userEmail);

        final LocalDateTime[] range = new LocalDateTime[2]; // [0]=start, [1]=end
        try {
            if (startDate != null && !startDate.isBlank()) {
                range[0] = LocalDateTime.parse(startDate);
            }
        } catch (Exception ignored) {}
        try {
            if (endDate != null && !endDate.isBlank()) {
                range[1] = LocalDateTime.parse(endDate);
            }
        } catch (Exception ignored) {}

        return paidBills.stream()
                .filter(bill -> minAmount == null || bill.getAmount() >= minAmount)
                .filter(bill -> maxAmount == null || bill.getAmount() <= maxAmount)
                .filter(bill -> range[0] == null || (bill.getPaymentDate() != null && !bill.getPaymentDate().isBefore(range[0])))
                .filter(bill -> range[1] == null || (bill.getPaymentDate() != null && !bill.getPaymentDate().isAfter(range[1])))
                .collect(Collectors.toList());
    }

    // Analytics methods
    public Map<String, Object> getTotalBills() {
        long totalBills = billRepository.count();
        long paidBills = billRepository.countByStatus(Bill.BillStatus.PAID);
        long unpaidBills = billRepository.countByStatus(Bill.BillStatus.PENDING);
        double paymentRate = (paidBills + unpaidBills) > 0 ? (double) paidBills / (paidBills + unpaidBills) * 100 : 0;
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalBills", totalBills);
        stats.put("paidBills", paidBills);
        stats.put("unpaidBills", unpaidBills);
        stats.put("paymentRate", Math.round(paymentRate * 100.0) / 100.0);
        
        return stats;
    }

    public Map<String, Object> getTotalAmount() {
        List<Bill> paidBills = billRepository.findByStatus(Bill.BillStatus.PAID);
        List<Bill> unpaidBills = billRepository.findByStatus(Bill.BillStatus.PENDING);
        
        double totalAmount = paidBills.stream().mapToDouble(Bill::getAmount).sum();
        double unpaidAmount = unpaidBills.stream().mapToDouble(Bill::getAmount).sum();
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalAmount", totalAmount);
        stats.put("unpaidAmount", unpaidAmount);
        
        return stats;
    }

    public Map<String, Object> getPaidVsUnpaidStats() {
        long paidBills = billRepository.countByStatus(Bill.BillStatus.PAID);
        long unpaidBills = billRepository.countByStatus(Bill.BillStatus.PENDING);
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("paid", paidBills);
        stats.put("unpaid", unpaidBills);
        
        return stats;
    }

    public Map<String, Object> getMonthlyRevenue() {
        List<Bill> paidBills = billRepository.findByStatus(Bill.BillStatus.PAID);
        Map<String, Double> monthlyRevenue = new HashMap<>();
        
        for (Bill bill : paidBills) {
            if (bill.getPaymentDate() != null) {
                String month = bill.getPaymentDate().getYear() + "-" + 
                             String.format("%02d", bill.getPaymentDate().getMonthValue());
                monthlyRevenue.merge(month, bill.getAmount(), Double::sum);
            }
        }
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("monthlyRevenue", monthlyRevenue);
        
        return stats;
    }

    public Map<String, Object> getUtilityBreakdown() {
        List<Bill> bills = billRepository.findAll();
        Map<String, Double> utilityBreakdown = new HashMap<>();
        
        for (Bill bill : bills) {
            utilityBreakdown.merge(bill.getUtilityName(), bill.getAmount(), Double::sum);
        }
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("utilityBreakdown", utilityBreakdown);
        
        return stats;
    }

    public Map<String, Object> getBillStatsForUser(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Bill> userBills = billRepository.findByCreatedBy(user);
        long totalBills = userBills.size();
        long paidBills = userBills.stream().filter(b -> b.getStatus() == Bill.BillStatus.PAID).count();
        long unpaidBills = totalBills - paidBills;
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalBills", totalBills);
        stats.put("paidBills", paidBills);
        stats.put("unpaidBills", unpaidBills);
        
        return stats;
    }

    // Get bill by ID
    public Bill getBillById(Long billId) {
        return billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));
    }

    // Process payment
    public Bill processPayment(Long billId, String paymentId, String orderId, String paymentMethod, String userEmail) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isCreator = bill.getCreatedBy() != null && bill.getCreatedBy().getEmail().equalsIgnoreCase(user.getEmail());
        boolean isSharedTenant = bill.getSharedWithTenants() != null &&
            bill.getSharedWithTenants().stream().anyMatch(u -> u.getEmail().equalsIgnoreCase(user.getEmail()));
        if (!isCreator && !isSharedTenant) {
            throw new RuntimeException("Unauthorized to pay this bill");
        }

        // Prevent double payment for this tenant
        if (billPaidTenantRepository.existsByBillAndTenant(bill, user)) {
            throw new RuntimeException("You have already paid this bill");
        }

        // Defensive null checks for paymentId and orderId
        if (paymentId == null || orderId == null) {
            throw new RuntimeException("Missing paymentId or orderId in payment verification.");
        }

        // Add entry to BillPaidTenant
        BillPaidTenantId id = new BillPaidTenantId();
        id.setBillId(bill.getId());
        id.setTenantId(user.getId());
        BillPaidTenant paidTenant = BillPaidTenant.builder()
                .id(id)
                .bill(bill)
                .tenant(user)
                .build();
        billPaidTenantRepository.save(paidTenant);

        // If all shared tenants have paid, mark bill as PAID
        List<User> sharedTenants = bill.getSharedWithTenants();
        long paidCount = billPaidTenantRepository.findByBill(bill).size();
        if (sharedTenants != null && paidCount == sharedTenants.size()) {
            bill.setStatus(Bill.BillStatus.PAID);
            bill.setPaymentDate(LocalDateTime.now());
            bill.setPaymentId(paymentId);
            bill.setOrderId(orderId);
            bill.setPaymentMethod(paymentMethod);
            bill.setUpdatedAt(LocalDateTime.now());
        }
        return billRepository.save(bill);
    }

    // Update bill sharing (add/remove tenants from shared list)
    public Bill updateBillSharing(Long billId, List<String> sharedEmails, String userEmail) {
        userEmail = userEmail.trim().toLowerCase();
        logger.info("Updating bill sharing for bill {} by: {}", billId, userEmail);
        
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user has permission to update this bill
        if (!bill.getCreatedBy().equals(user)) {
            throw new RuntimeException("Unauthorized to update this bill");
        }

        // Validate and fetch shared tenants
        List<User> sharedTenants = new ArrayList<>();
        if (sharedEmails != null) {
            for (String email : sharedEmails) {
                String cleanEmail = email.trim().toLowerCase();
                Optional<User> userOpt = userRepository.findByEmail(cleanEmail);
                if (userOpt.isPresent()) {
                    sharedTenants.add(userOpt.get());
                    logger.info("Found user for email: {}", cleanEmail);
                } else {
                    logger.warn("No user found for email: {}", cleanEmail);
                }
            }
        }

        bill.setSharedWithTenants(sharedTenants);
        bill.setUpdatedAt(LocalDateTime.now());

        return billRepository.save(bill);
    }

    // Remove a specific tenant from bill sharing
    public Bill removeTenantFromSharing(Long billId, String tenantEmail, String userEmail) {
        userEmail = userEmail.trim().toLowerCase();
        final String cleanTenantEmail = tenantEmail.trim().toLowerCase();
        logger.info("Removing tenant {} from bill {} sharing by: {}", cleanTenantEmail, billId, userEmail);
        
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user has permission to update this bill
        if (!bill.getCreatedBy().equals(user)) {
            throw new RuntimeException("Unauthorized to update this bill");
        }

        User tenantToRemove = userRepository.findByEmail(cleanTenantEmail)
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        List<User> currentSharedTenants = bill.getSharedWithTenants();
        if (currentSharedTenants != null) {
            currentSharedTenants.removeIf(tenant -> tenant.getEmail().equals(cleanTenantEmail));
            bill.setSharedWithTenants(currentSharedTenants);
            bill.setUpdatedAt(LocalDateTime.now());
        }

        return billRepository.save(bill);
    }

    // Add a tenant to bill sharing
    public Bill addTenantToSharing(Long billId, String tenantEmail, String userEmail) {
        userEmail = userEmail.trim().toLowerCase();
        final String cleanTenantEmail = tenantEmail.trim().toLowerCase();
        logger.info("Adding tenant {} to bill {} sharing by: {}", cleanTenantEmail, billId, userEmail);
        
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if user has permission to update this bill
        if (!bill.getCreatedBy().equals(user)) {
            throw new RuntimeException("Unauthorized to update this bill");
        }

        User tenantToAdd = userRepository.findByEmail(cleanTenantEmail)
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        List<User> currentSharedTenants = bill.getSharedWithTenants();
        if (currentSharedTenants == null) {
            currentSharedTenants = new ArrayList<>();
        }
        
        // Check if tenant is already in the list
        boolean alreadyExists = currentSharedTenants.stream()
                .anyMatch(tenant -> tenant.getEmail().equals(cleanTenantEmail));
        
        if (!alreadyExists) {
            currentSharedTenants.add(tenantToAdd);
            bill.setSharedWithTenants(currentSharedTenants);
            bill.setUpdatedAt(LocalDateTime.now());
        }

        return billRepository.save(bill);
    }

    // Helper method to get list of tenant emails who have paid for a bill
    public List<String> getPaidTenantEmailsForBill(Bill bill) {
        return billPaidTenantRepository.findByBill(bill).stream()
                .map(bpt -> bpt.getTenant().getEmail())
                .toList();
    }

    // Helper method to get map of tenant email -> paid (boolean) for a bill
    public Map<String, Boolean> getTenantPaymentStatusForBill(Bill bill) {
        List<String> paidEmails = getPaidTenantEmailsForBill(bill);
        Map<String, Boolean> status = new HashMap<>();
        if (bill.getSharedWithTenants() != null) {
            for (User tenant : bill.getSharedWithTenants()) {
                status.put(tenant.getEmail(), paidEmails.contains(tenant.getEmail()));
            }
        }
        return status;
    }

    // Update getBillsForTenant to include per-tenant payment status in the response (as a map)
    public List<Map<String, Object>> getBillsForTenantWithPaymentStatus(String tenantEmail) {
        tenantEmail = tenantEmail.trim().toLowerCase();
        User tenant = userRepository.findByEmail(tenantEmail)
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        List<Bill> bills = billRepository.findBillsInvolvingTenant(tenant);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Bill bill : bills) {
            Map<String, Object> billMap = new HashMap<>();
            billMap.put("id", bill.getId());
            billMap.put("utilityName", bill.getUtilityName());
            billMap.put("amount", bill.getAmount());
            billMap.put("dueDate", bill.getDueDate());
            billMap.put("billDate", bill.getBillDate());
            billMap.put("description", bill.getDescription());
            billMap.put("billNumber", bill.getBillNumber());
            billMap.put("status", bill.getStatus());
            billMap.put("createdBy", bill.getCreatedBy() != null ? bill.getCreatedBy().getEmail() : null);
            billMap.put("sharedWithTenants", bill.getSharedWithTenants().stream().map(User::getEmail).toList());
            billMap.put("billType", bill.getBillType());
            billMap.put("paymentId", bill.getPaymentId());
            billMap.put("orderId", bill.getOrderId());
            billMap.put("paymentDate", bill.getPaymentDate());
            billMap.put("paymentMethod", bill.getPaymentMethod());
            billMap.put("transactionId", bill.getTransactionId());
            billMap.put("createdAt", bill.getCreatedAt());
            billMap.put("updatedAt", bill.getUpdatedAt());
            // Per-tenant payment status
            billMap.put("tenantPaymentStatus", getTenantPaymentStatusForBill(bill));
            // For this tenant, are they paid?
            billMap.put("paid", getPaidTenantEmailsForBill(bill).contains(tenantEmail));
            result.add(billMap);
        }
        return result.stream()
                .sorted(Comparator.comparing(m -> (Comparable) m.get("createdAt"), Comparator.reverseOrder()))
                .toList();
    }

    // Get all bills created by the owner, with per-tenant payment status
    public List<Map<String, Object>> getBillsCreatedByOwnerWithPaymentStatus(String ownerEmailParam) {
        final String ownerEmail = ownerEmailParam.trim().toLowerCase();
        logger.info("[DEBUG] Fetching bills created by owner: {}", ownerEmail);
        User owner;
        try {
            owner = userRepository.findByEmail(ownerEmail)
                .orElseThrow(() -> new RuntimeException("Owner not found: " + ownerEmail));
        } catch (Exception e) {
            logger.error("[ERROR] Owner not found for email: {}. Exception: {}", ownerEmail, e.getMessage());
            throw e;
        }
        List<Bill> bills = billRepository.findByCreatedBy(owner);
        logger.info("[DEBUG] getBillsCreatedByOwnerWithPaymentStatus: ownerEmail={}, found bills={}", ownerEmail, bills.size());
        List<Map<String, Object>> result = new ArrayList<>();
        for (Bill bill : bills) {
            Map<String, Object> billMap = new HashMap<>();
            billMap.put("id", bill.getId());
            billMap.put("utilityName", bill.getUtilityName());
            billMap.put("amount", bill.getAmount());
            billMap.put("dueDate", bill.getDueDate());
            billMap.put("billDate", bill.getBillDate());
            billMap.put("description", bill.getDescription());
            billMap.put("billNumber", bill.getBillNumber());
            billMap.put("status", bill.getStatus());
            billMap.put("createdBy", bill.getCreatedBy() != null ? bill.getCreatedBy().getEmail() : null);
            // Include both name and email for tenants
            List<Map<String, String>> tenantList = new ArrayList<>();
            if (bill.getSharedWithTenants() != null) {
                for (User tenant : bill.getSharedWithTenants()) {
                    Map<String, String> tenantInfo = new HashMap<>();
                    tenantInfo.put("email", tenant.getEmail());
                    tenantInfo.put("name", tenant.getName() != null ? tenant.getName() : tenant.getEmail());
                    tenantList.add(tenantInfo);
                }
            }
            billMap.put("sharedWithTenants", tenantList);
            billMap.put("billType", bill.getBillType());
            billMap.put("paymentId", bill.getPaymentId());
            billMap.put("orderId", bill.getOrderId());
            billMap.put("paymentDate", bill.getPaymentDate());
            billMap.put("paymentMethod", bill.getPaymentMethod());
            billMap.put("transactionId", bill.getTransactionId());
            billMap.put("createdAt", bill.getCreatedAt());
            billMap.put("updatedAt", bill.getUpdatedAt());
            // Enhanced tenantPaymentStatus: email -> { paid, name }
            Map<String, Object> tenantPaymentStatus = new HashMap<>();
            List<String> paidEmails = getPaidTenantEmailsForBill(bill);
            if (bill.getSharedWithTenants() != null) {
                for (User tenant : bill.getSharedWithTenants()) {
                    Map<String, Object> statusObj = new HashMap<>();
                    statusObj.put("paid", paidEmails.contains(tenant.getEmail()));
                    statusObj.put("name", tenant.getName() != null ? tenant.getName() : tenant.getEmail());
                    tenantPaymentStatus.put(tenant.getEmail(), statusObj);
                }
            }
            billMap.put("tenantPaymentStatus", tenantPaymentStatus);
            // Bill is paid only if status is PAID
            billMap.put("paid", bill.getStatus() == Bill.BillStatus.PAID);
            result.add(billMap);
        }
        logger.info("[DEBUG] Returning {} bills for owner {}", result.size(), ownerEmail);
        return result.stream()
                .sorted(Comparator.comparing(m -> (Comparable) m.get("createdAt"), Comparator.reverseOrder()))
                .toList();
    }

    // Get payment tracking for shared bills created by this tenant
    public List<Map<String, Object>> getTenantPaymentTracking(String tenantEmail) {
        tenantEmail = tenantEmail.trim().toLowerCase();
        User tenant = userRepository.findByEmail(tenantEmail)
                .orElseThrow(() -> new RuntimeException("Tenant not found"));
        List<Bill> createdSharedBills = billRepository.findByCreatedBy(tenant).stream()
                .filter(bill -> bill.getBillType() == Bill.BillType.SHARED)
                .collect(Collectors.toList());
        List<Map<String, Object>> result = new ArrayList<>();
        for (Bill bill : createdSharedBills) {
            Map<String, Object> billMap = new HashMap<>();
            billMap.put("id", bill.getId());
            billMap.put("utilityName", bill.getUtilityName());
            billMap.put("amount", bill.getAmount());
            billMap.put("dueDate", bill.getDueDate());
            billMap.put("status", bill.getStatus());
            billMap.put("sharedWithTenants", bill.getSharedWithTenants().stream().map(User::getEmail).toList());
            billMap.put("tenantPaymentStatus", getTenantPaymentStatusForBill(bill));
            result.add(billMap);
        }
        return result;
    }

    // Utility method to fix legacy bills: set createdBy to owner for bills with null createdBy and shared tenants
    public void fixOwnerCreatedByForLegacyBills(String ownerEmail) {
        User owner = userRepository.findByEmail(ownerEmail)
            .orElseThrow(() -> new RuntimeException("Owner not found"));
        List<Bill> bills = billRepository.findAll();
        for (Bill bill : bills) {
            if (bill.getCreatedBy() == null && bill.getSharedWithTenants() != null && !bill.getSharedWithTenants().isEmpty()) {
                bill.setCreatedBy(owner);
                billRepository.save(bill);
            }
        }
    }
} 