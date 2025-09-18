package com.tenant.utility.tenant_backend.payment.service;

import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.auth.repository.UserRepository;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.repository.BillRepository;
import com.tenant.utility.tenant_backend.billing.entity.BillPaidTenant;
import com.tenant.utility.tenant_backend.billing.repository.BillPaidTenantRepository;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Service
public class PdfService {

    private final BillRepository billRepository;
    private final UserRepository userRepository;
    private final BillPaidTenantRepository billPaidTenantRepository;

    public PdfService(BillRepository billRepository, UserRepository userRepository, BillPaidTenantRepository billPaidTenantRepository) {
        this.billRepository = billRepository;
        this.userRepository = userRepository;
        this.billPaidTenantRepository = billPaidTenantRepository;
    }

    public byte[] generateReceipt(Long billId, String userEmail) throws Exception {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Allow access if user is creator or a shared tenant
        boolean isCreator = bill.getCreatedBy() != null && bill.getCreatedBy().getEmail().equals(userEmail);
        boolean isSharedTenant = bill.getSharedWithTenants() != null && bill.getSharedWithTenants().stream().anyMatch(u -> u.getEmail().equals(userEmail));
        if (!isCreator && !isSharedTenant) {
            throw new RuntimeException("Unauthorized to access this bill");
        }

        // Find all payers for the bill
        java.util.List<BillPaidTenant> paidTenants = billPaidTenantRepository.findByBill(bill);

        StringBuilder receipt = new StringBuilder();
        receipt.append("==========================================\n");
        receipt.append("           PAYMENT RECEIPT\n");
        receipt.append("==========================================\n\n");
        
        receipt.append("Receipt Number: ").append(bill.getPaymentId()).append("\n");
        receipt.append("Date: ").append(bill.getPaymentDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))).append("\n\n");
        
        receipt.append("BILL DETAILS:\n");
        receipt.append("Utility: ").append(bill.getUtilityName()).append("\n");
        receipt.append("Amount: ₹").append(bill.getAmount()).append("\n");
        receipt.append("Due Date: ").append(bill.getDueDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"))).append("\n\n");
        
        receipt.append("CREATED BY:\n");
        if (bill.getCreatedBy() != null) {
            receipt.append("Name: ").append(bill.getCreatedBy().getName()).append("\n");
            receipt.append("Email: ").append(bill.getCreatedBy().getEmail()).append("\n\n");
        }
        
        receipt.append("PAYMENT DETAILS:\n");
        receipt.append("Payment Method: Razorpay\n");
        receipt.append("Transaction ID: ").append(bill.getPaymentId()).append("\n");
        receipt.append("Order ID: ").append(bill.getOrderId()).append("\n\n");
        
        receipt.append("PAID BY:\n");
        if (paidTenants != null && !paidTenants.isEmpty()) {
            for (BillPaidTenant paidTenant : paidTenants) {
                var payer = paidTenant.getTenant();
                receipt.append("Name: ").append(payer.getName()).append("\n");
                receipt.append("Email: ").append(payer.getEmail()).append("\n");
                receipt.append("-----------------------------\n");
            }
        } else {
            // Fallback: use the current user (owner/admin)
            receipt.append("Name: ").append(user.getName()).append("\n");
            receipt.append("Email: ").append(user.getEmail()).append("\n");
        }
        receipt.append("\n");
        
        receipt.append("Status: PAID\n");
        receipt.append("==========================================\n");

        return receipt.toString().getBytes("UTF-8");
    }
} 