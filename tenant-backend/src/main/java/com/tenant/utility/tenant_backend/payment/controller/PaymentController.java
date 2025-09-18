package com.tenant.utility.tenant_backend.payment.controller;

import com.razorpay.RazorpayException;

import com.tenant.utility.tenant_backend.auth.service.AuthService;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.service.BillService;
import com.tenant.utility.tenant_backend.payment.dto.PaymentRequest;
import com.tenant.utility.tenant_backend.payment.dto.PaymentResponse;
import com.tenant.utility.tenant_backend.payment.service.PdfService;
import com.tenant.utility.tenant_backend.payment.service.RazorpayService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger logger = LoggerFactory.getLogger(PaymentController.class);
    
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
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<?> createOrder(@RequestParam int amount, @RequestParam(required = false) Long billId, Principal principal) {
        try {
            logger.info("Creating payment order for user: {}, amount: {}, billId: {}", 
                       principal != null ? principal.getName() : "unknown", amount, billId);
            
            // Validate amount before creating order
            if (amount <= 0) {
                logger.warn("Invalid amount requested: {} for user: {}", amount, principal != null ? principal.getName() : "unknown");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid amount",
                    "message", "Amount must be greater than 0"
                ));
            }
            
            if (amount > 100000) {
                logger.warn("Amount too high: {} for user: {}", amount, principal != null ? principal.getName() : "unknown");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Amount too high",
                    "message", "Amount cannot exceed ₹1,00,000. Please contact support for larger payments."
                ));
            }
            
            String receipt = billId != null ? "bill_" + billId + "_" + System.currentTimeMillis() : "receipt_" + System.currentTimeMillis();
            logger.debug("Creating order with receipt: {}", receipt);
            
            PaymentResponse order = razorpayService.createOrder(amount, receipt);
            logger.info("Order created successfully: {} for user: {}", order.getOrderId(), principal != null ? principal.getName() : "unknown");
            
            return ResponseEntity.ok(order);
        } catch (RazorpayException e) {
            logger.error("Razorpay order creation failed for user {}: {}", 
                        principal != null ? principal.getName() : "unknown", e.getMessage());
            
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
            logger.error("Unexpected error during order creation for user {}: {}", 
                        principal != null ? principal.getName() : "unknown", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                "error", "Unexpected error",
                "message", "An unexpected error occurred: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<?> verifyPayment(@RequestBody PaymentRequest paymentRequest, Principal principal) {
        try {
            logger.info("Verifying payment for user: {} with request: {}", 
                       principal != null ? principal.getName() : "unknown", paymentRequest);
            
            // Log all incoming values for debugging
            logger.debug("PaymentRequest: billId={}, paymentId={}, orderId={}, razorpayOrderId={}, razorpayPaymentId={}, razorpaySignature={}", 
                        paymentRequest.getBillId(), paymentRequest.getPaymentId(), paymentRequest.getOrderId(),
                        paymentRequest.getRazorpayOrderId(), paymentRequest.getRazorpayPaymentId(), paymentRequest.getRazorpaySignature());

            // Defensive null checks
            if (paymentRequest.getRazorpayOrderId() == null || paymentRequest.getRazorpayPaymentId() == null || 
                paymentRequest.getRazorpaySignature() == null || paymentRequest.getPaymentId() == null || 
                paymentRequest.getOrderId() == null) {
                logger.warn("Missing payment verification fields for user: {}", principal != null ? principal.getName() : "unknown");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Missing payment verification fields",
                    "message", "One or more required fields (orderId, paymentId, signature) are missing in the payment verification request."
                ));
            }

            // Verify the payment signature
            logger.debug("Verifying payment signature for order: {}", paymentRequest.getRazorpayOrderId());
            boolean isValid = razorpayService.verifyPayment(
                paymentRequest.getRazorpayOrderId(),
                paymentRequest.getRazorpayPaymentId(),
                paymentRequest.getRazorpaySignature()
            );

            if (!isValid) {
                logger.warn("Payment verification failed for order: {} by user: {}", 
                           paymentRequest.getRazorpayOrderId(), principal != null ? principal.getName() : "unknown");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid payment signature",
                    "message", "Payment verification failed"
                ));
            }

            // Update the bill with payment information
            if (paymentRequest.getBillId() != null) {
                String payerEmail = principal.getName();
                logger.info("Processing payment for bill: {} by user: {}", paymentRequest.getBillId(), payerEmail);
                
                Bill updatedBill = billService.processPayment(
                    paymentRequest.getBillId(),
                    paymentRequest.getPaymentId(),
                    paymentRequest.getOrderId(),
                    "Razorpay",
                    payerEmail
                );
                
                logger.info("Payment processed successfully for bill: {} by user: {}", 
                           paymentRequest.getBillId(), payerEmail);
                
                return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Payment verified and bill updated successfully",
                    "paymentId", paymentRequest.getPaymentId()
                ));
            }

            logger.info("Payment verified successfully for user: {}", principal != null ? principal.getName() : "unknown");
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Payment verified and bill updated successfully",
                "paymentId", paymentRequest.getPaymentId()
            ));
        } catch (Exception e) {
            logger.error("Payment verification failed for user {}: {}", 
                        principal != null ? principal.getName() : "unknown", e.getMessage(), e);
            String msg = e.getMessage() != null ? e.getMessage() : "Unknown error occurred during payment verification.";
            return ResponseEntity.status(500).body(Map.of(
                "error", "Payment verification failed",
                "message", "Error verifying payment: " + msg
            ));
        }
    }

    @GetMapping("/order/{orderId}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<?> getOrderDetails(@PathVariable String orderId, Principal principal) {
        try {
            logger.info("Fetching order details for order: {} by user: {}", 
                       orderId, principal != null ? principal.getName() : "unknown");
            
            var orderDetails = razorpayService.getOrderDetails(orderId);
            logger.debug("Order details fetched successfully for order: {}", orderId);
            
            return ResponseEntity.ok(orderDetails);
        } catch (RazorpayException e) {
            logger.error("Failed to fetch order details for order {} by user {}: {}", 
                        orderId, principal != null ? principal.getName() : "unknown", e.getMessage());
            return ResponseEntity.status(500).body(Map.of(
                "error", "Order details fetch failed",
                "message", "Error fetching order details: " + e.getMessage()
            ));
        }
    }

    // Generate receipt
    @GetMapping("/receipt/{billId}")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<byte[]> generateReceipt(@PathVariable Long billId, Principal principal) {
        try {
            String userEmail = principal.getName();
            logger.info("Generating receipt for bill: {} by user: {}", billId, userEmail);
            
            byte[] receiptBytes = pdfService.generateReceipt(billId, userEmail);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.TEXT_PLAIN);
            headers.setContentDispositionFormData("attachment", "receipt_" + billId + ".txt");
            
            logger.info("Receipt generated successfully for bill: {} by user: {}", billId, userEmail);
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(receiptBytes);
        } catch (Exception e) {
            logger.error("Failed to generate receipt for bill: {} by user {}: {}", 
                        billId, principal != null ? principal.getName() : "unknown", e.getMessage(), e);
            return ResponseEntity.status(500).build();
        }
    }

    // Get payment history for current user
    @GetMapping("/history")
    @PreAuthorize("hasAnyRole('TENANT', 'ADMIN', 'OWNER')")
    public ResponseEntity<List<Bill>> getPaymentHistory(Principal principal) {
        try {
            String userEmail = principal.getName();
            logger.debug("Fetching payment history for user: {}", userEmail);
            
            List<Bill> history = billService.getPaymentHistory(userEmail);
            logger.debug("Payment history fetched successfully for user: {}, count: {}", userEmail, history.size());
            
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            logger.error("Failed to fetch payment history for user {}: {}", 
                        principal != null ? principal.getName() : "unknown", e.getMessage(), e);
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
            logger.debug("Fetching filtered payment history for user: {} with filters: startDate={}, endDate={}, minAmount={}, maxAmount={}", 
                        userEmail, startDate, endDate, minAmount, maxAmount);
            
            List<Bill> history = billService.getPaymentHistoryWithFilters(userEmail, startDate, endDate, minAmount, maxAmount);
            logger.debug("Filtered payment history fetched successfully for user: {}, count: {}", userEmail, history.size());
            
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            logger.error("Failed to fetch filtered payment history for user {}: {}", 
                        principal != null ? principal.getName() : "unknown", e.getMessage(), e);
            return ResponseEntity.status(500).build();
        }
    }
} 