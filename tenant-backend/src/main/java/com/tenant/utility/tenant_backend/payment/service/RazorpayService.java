package com.tenant.utility.tenant_backend.payment.service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.tenant.utility.tenant_backend.payment.dto.PaymentResponse;
import org.json.JSONObject;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Map;

@Service
public class RazorpayService {

    private final RazorpayClient client;
    private static final String CURRENCY = "INR";
    private static final int MAX_AMOUNT_RUPEES = 100000; // Maximum amount allowed by Razorpay (1 lakh)
    private static final int MIN_AMOUNT_RUPEES = 1; // Minimum amount

    public RazorpayService() throws RazorpayException {
        this.client = new RazorpayClient("rzp_test_2wE75fVTaHTxoF", "8ABU5nMcrbql5oEo9xBUUgg6");
    }

    public PaymentResponse createOrder(int amount, String receipt) throws RazorpayException {
        try {
            // Validate amount
            if (amount < MIN_AMOUNT_RUPEES) {
                throw new RazorpayException("Amount must be at least ₹" + MIN_AMOUNT_RUPEES);
            }
            
            if (amount > MAX_AMOUNT_RUPEES) {
                throw new RazorpayException("Amount cannot exceed ₹" + MAX_AMOUNT_RUPEES + ". Please contact support for larger payments.");
            }

            JSONObject options = new JSONObject();
            options.put("amount", amount * 100); // amount in paise
            options.put("currency", CURRENCY);
            options.put("receipt", receipt);
            options.put("payment_capture", 1);

            Order order = client.orders.create(options);
            
            return PaymentResponse.builder()
                    .orderId(order.get("id").toString())
                    .currency(CURRENCY)
                    .amount(amount)
                    .status("created")
                    .message("Order created successfully")
                    .build();
        } catch (RazorpayException e) {
            // Provide more specific error messages
            String errorMessage = e.getMessage();
            if (errorMessage.contains("BAD_REQUEST_ERROR") && errorMessage.contains("Amount exceeds maximum amount allowed")) {
                throw new RazorpayException("Amount exceeds the maximum limit of ₹" + MAX_AMOUNT_RUPEES + ". Please contact support for larger payments.");
            } else if (errorMessage.contains("BAD_REQUEST_ERROR")) {
                throw new RazorpayException("Invalid payment request: " + errorMessage);
            } else {
                throw new RazorpayException("Failed to create order: " + errorMessage);
            }
        }
    }

    public boolean verifyPayment(String orderId, String paymentId, String signature) {
        try {
            String secret = "8ABU5nMcrbql5oEo9xBUUgg6"; // TODO: Use env/config, not hardcoded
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
            // Log for debugging
            System.out.println("Payload: " + payload);
            System.out.println("Generated Signature: " + generatedSignature);
            System.out.println("Razorpay Signature: " + signature);
            // Compare in lowercase, trim whitespace
            return signature != null && generatedSignature.trim().toLowerCase().equals(signature.trim().toLowerCase());
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    public Map<String, Object> getOrderDetails(String orderId) throws RazorpayException {
        try {
            Order order = client.orders.fetch(orderId);
            Map<String, Object> orderDetails = new java.util.HashMap<>();
            orderDetails.put("id", order.get("id"));
            orderDetails.put("amount", order.get("amount"));
            orderDetails.put("currency", order.get("currency"));
            orderDetails.put("receipt", order.get("receipt"));
            orderDetails.put("status", order.get("status"));
            orderDetails.put("created_at", order.get("created_at"));
            return orderDetails;
        } catch (RazorpayException e) {
            throw new RazorpayException("Failed to fetch order details: " + e.getMessage());
        }
    }
} 