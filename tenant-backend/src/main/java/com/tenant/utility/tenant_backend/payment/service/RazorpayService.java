package com.tenant.utility.tenant_backend.payment.service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.tenant.utility.tenant_backend.payment.dto.PaymentResponse;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Map;

@Service
public class RazorpayService {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayService.class);
    
    private final RazorpayClient client;
    private static final String CURRENCY = "INR";
    private static final int MAX_AMOUNT_RUPEES = 100000; // Maximum amount allowed by Razorpay (1 lakh)
    private static final int MIN_AMOUNT_RUPEES = 1; // Minimum amount

    public RazorpayService(
            @Value("${razorpay.key.id:rzp_test_2wE75fVTaHTxoF}") String keyId,
            @Value("${razorpay.key.secret:8ABU5nMcrbql5oEo9xBUUgg6}") String keySecret) throws RazorpayException {
        try {
            logger.info("Initializing Razorpay client with key ID: {}", keyId);
            this.client = new RazorpayClient(keyId, keySecret);
            logger.info("Razorpay client initialized successfully");
        } catch (RazorpayException e) {
            logger.error("Failed to initialize Razorpay client: {}", e.getMessage());
            throw new RazorpayException("Failed to initialize payment gateway: " + e.getMessage());
        }
    }

    public PaymentResponse createOrder(int amount, String receipt) throws RazorpayException {
        try {
            logger.info("Creating Razorpay order for amount: {} and receipt: {}", amount, receipt);
            
            // Validate amount
            if (amount < MIN_AMOUNT_RUPEES) {
                logger.warn("Amount too low: {} (minimum: {})", amount, MIN_AMOUNT_RUPEES);
                throw new RazorpayException("Amount must be at least ₹" + MIN_AMOUNT_RUPEES);
            }
            
            if (amount > MAX_AMOUNT_RUPEES) {
                logger.warn("Amount too high: {} (maximum: {})", amount, MAX_AMOUNT_RUPEES);
                throw new RazorpayException("Amount cannot exceed ₹" + MAX_AMOUNT_RUPEES + ". Please contact support for larger payments.");
            }

            JSONObject options = new JSONObject();
            options.put("amount", amount * 100); // amount in paise
            options.put("currency", CURRENCY);
            options.put("receipt", receipt);
            options.put("payment_capture", 1);

            logger.debug("Creating order with options: {}", options.toString());
            Order order = client.orders.create(options);
            logger.info("Order created successfully with ID: {}", order.get("id").toString());
            
            return PaymentResponse.builder()
                    .orderId(order.get("id").toString())
                    .currency(CURRENCY)
                    .amount(amount)
                    .status("created")
                    .message("Order created successfully")
                    .build();
        } catch (RazorpayException e) {
            logger.error("Razorpay order creation failed: {}", e.getMessage());
            // Provide more specific error messages
            String errorMessage = e.getMessage();
            if (errorMessage.contains("BAD_REQUEST_ERROR") && errorMessage.contains("Amount exceeds maximum amount allowed")) {
                throw new RazorpayException("Amount exceeds the maximum limit of ₹" + MAX_AMOUNT_RUPEES + ". Please contact support for larger payments.");
            } else if (errorMessage.contains("BAD_REQUEST_ERROR")) {
                throw new RazorpayException("Invalid payment request: " + errorMessage);
            } else {
                throw new RazorpayException("Failed to create order: " + errorMessage);
            }
        } catch (Exception e) {
            logger.error("Unexpected error during order creation: {}", e.getMessage(), e);
            throw new RazorpayException("Unexpected error during order creation: " + e.getMessage());
        }
    }

    public boolean verifyPayment(String orderId, String paymentId, String signature) {
        try {
            logger.info("Verifying payment for order: {} and payment: {}", orderId, paymentId);
            
            // Get secret from environment variable or use default
            String secret = System.getenv("RAZORPAY_KEY_SECRET");
            if (secret == null || secret.trim().isEmpty()) {
                secret = "8ABU5nMcrbql5oEo9xBUUgg6"; // Fallback to default for development
                logger.warn("Using default Razorpay secret key. Set RAZORPAY_KEY_SECRET environment variable in production.");
            }
            
            String payload = orderId + "|" + paymentId;
            Mac sha256_HMAC = Mac.getInstance("HmacSHA256");
            SecretKeySpec secret_key = new SecretKeySpec(secret.getBytes("UTF-8"), "HmacSHA256");
            sha256_HMAC.init(secret_key);
            byte[] hash = sha256_HMAC.doFinal(payload.getBytes("UTF-8"));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            String generatedSignature = hexString.toString();
            
            // Log for debugging (remove in production)
            logger.debug("Payment verification - Payload: {}, Generated Signature: {}, Razorpay Signature: {}", 
                        payload, generatedSignature, signature);
            
            // Compare in lowercase, trim whitespace
            boolean isValid = signature != null && generatedSignature.trim().toLowerCase().equals(signature.trim().toLowerCase());
            
            if (isValid) {
                logger.info("Payment verification successful for order: {}", orderId);
            } else {
                logger.warn("Payment verification failed for order: {}", orderId);
            }
            
            return isValid;
        } catch (Exception e) {
            logger.error("Error during payment verification: {}", e.getMessage(), e);
            return false;
        }
    }

    public Map<String, Object> getOrderDetails(String orderId) throws RazorpayException {
        try {
            logger.info("Fetching order details for order ID: {}", orderId);
            Order order = client.orders.fetch(orderId);
            
            Map<String, Object> orderDetails = new java.util.HashMap<>();
            orderDetails.put("id", order.get("id"));
            orderDetails.put("amount", order.get("amount"));
            orderDetails.put("currency", order.get("currency"));
            orderDetails.put("receipt", order.get("receipt"));
            orderDetails.put("status", order.get("status"));
            orderDetails.put("created_at", order.get("created_at"));
            
            logger.info("Order details fetched successfully for order: {}", orderId);
            return orderDetails;
        } catch (RazorpayException e) {
            logger.error("Failed to fetch order details for order {}: {}", orderId, e.getMessage());
            throw new RazorpayException("Failed to fetch order details: " + e.getMessage());
        }
    }
} 