package com.tenant.utility.tenant_backend.payment.dto;

import lombok.Data;

@Data
public class PaymentRequest {
    private Long billId;
    private String paymentId;
    private String orderId;
    private String razorpaySignature;
    private String razorpayOrderId;
    private String razorpayPaymentId;
} 