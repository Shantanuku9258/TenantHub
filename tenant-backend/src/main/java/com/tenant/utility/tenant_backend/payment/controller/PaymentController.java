package com.tenant.utility.tenant_backend.payment.controller;

import com.razorpay.RazorpayException;

import com.tenant.utility.tenant_backend.auth.service.AuthService;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.service.BillService;
import com.tenant.utility.tenant_backend.payment.dto.PaymentRequest;
import com.tenant.utility.tenant_backend.payment.dto.PaymentResponse;
import com.tenant.utility.tenant_backend.payment.service.PdfService;
import com.tenant.utility.tenant_backend.payment.service.RazorpayService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {

    private final RazorpayService razorpayService;
    private final BillService billService;
    private final PdfService pdfService;


    public PaymentController(RazorpayService razorpayService, BillService billService, 
                           PdfService pdfService) {
        this.razorpayService = razorpayService;
        this.billService = billService;
        this.pdfService = pdfService;
    }

    @PostMapping("/create-order")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<?> createOrder(@RequestParam int amount, @RequestParam(required = false) Long billId) {
        try {
            // Validate amount before creating order
            if (amount <= 0) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid amount",
                    "message", "Amount must be greater than 0"
                ));
            }
            
            if (amount > 100000) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Amount too high",
                    "message", "Amount cannot exceed ₹1,00,000. Please contact support for larger payments."
                ));
            }
            
            String receipt = billId != null ? "bill_" + billId + "_" + System.currentTimeMillis() : "receipt_" + System.currentTimeMillis();
            PaymentResponse order = razorpayService.createOrder(amount, receipt);
            return ResponseEntity.ok(order);
        } catch (RazorpayException e) {
            String errorMessage = e.getMessage();
            if (errorMessage.contains("Amount exceeds the maximum limit")) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Amount limit exceeded",
                    "message", errorMessage
                ));
            } else if (errorMessage.contains("Invalid payment request")) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid request",
                    "message", errorMessage
                ));
            } else {
                return ResponseEntity.status(500).body(Map.of(
                    "error", "Payment initialization failed",
                    "message", "Error creating Razorpay order: " + errorMessage
                ));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "error", "Unexpected error",
                "message", "An unexpected error occurred: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<?> verifyPayment(@RequestBody PaymentRequest paymentRequest, Principal principal) {
        try {
            // Log all incoming values for debugging
            System.out.println("PaymentRequest: billId=" + paymentRequest.getBillId()
                + ", paymentId=" + paymentRequest.getPaymentId()
                + ", orderId=" + paymentRequest.getOrderId()
                + ", razorpayOrderId=" + paymentRequest.getRazorpayOrderId()
                + ", razorpayPaymentId=" + paymentRequest.getRazorpayPaymentId()
                + ", razorpaySignature=" + paymentRequest.getRazorpaySignature());

            // Defensive null checks
            if (paymentRequest.getRazorpayOrderId() == null || paymentRequest.getRazorpayPaymentId() == null || paymentRequest.getRazorpaySignature() == null || paymentRequest.getPaymentId() == null || paymentRequest.getOrderId() == null) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Missing payment verification fields",
                    "message", "One or more required fields (orderId, paymentId, signature) are missing in the payment verification request."
                ));
            }

            // Verify the payment signature
            boolean isValid = razorpayService.verifyPayment(
                paymentRequest.getRazorpayOrderId(),
                paymentRequest.getRazorpayPaymentId(),
                paymentRequest.getRazorpaySignature()
            );

            if (!isValid) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid payment signature",
                    "message", "Payment verification failed"
                ));
            }

            // Update the bill with payment information
            if (paymentRequest.getBillId() != null) {
                String payerEmail = principal.getName();
                Bill updatedBill = billService.processPayment(
                    paymentRequest.getBillId(),
                    paymentRequest.getPaymentId(),
                    paymentRequest.getOrderId(),
                    "Razorpay",
                    payerEmail
                );
                
                return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Payment verified and bill updated successfully",
                    "paymentId", paymentRequest.getPaymentId()
                ));
            }

            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Payment verified and bill updated successfully",
                "paymentId", paymentRequest.getPaymentId()
            ));
        } catch (Exception e) {
            e.printStackTrace();
            String msg = e.getMessage() != null ? e.getMessage() : "Unknown error occurred during payment verification.";
            return ResponseEntity.status(500).body(Map.of(
                "error", "Payment verification failed",
                "message", "Error verifying payment: " + msg
            ));
        }
    }

    @GetMapping("/order/{orderId}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<?> getOrderDetails(@PathVariable String orderId) {
        try {
            var orderDetails = razorpayService.getOrderDetails(orderId);
            return ResponseEntity.ok(orderDetails);
        } catch (RazorpayException e) {
            return ResponseEntity.status(500).body(Map.of(
                "error", "Order details fetch failed",
                "message", "Error fetching order details: " + e.getMessage()
            ));
        }
    }

    // Generate receipt
    @GetMapping("/receipt/{billId}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN')")
    public ResponseEntity<byte[]> generateReceipt(@PathVariable Long billId, Principal principal) {
        try {
            String userEmail = principal.getName();
            byte[] receiptBytes = pdfService.generateReceipt(billId, userEmail);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.TEXT_PLAIN);
            headers.setContentDispositionFormData("attachment", "receipt_" + billId + ".txt");
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(receiptBytes);
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // Get payment history for current user
    @GetMapping("/history")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<List<Bill>> getPaymentHistory(Principal principal) {
        try {
            String userEmail = principal.getName();
            List<Bill> history = billService.getPaymentHistory(userEmail);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // Get payment history with filters for current user
    @GetMapping("/history/filter")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<List<Bill>> getPaymentHistoryWithFilters(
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
            return ResponseEntity.status(500).build();
        }
    }
} 