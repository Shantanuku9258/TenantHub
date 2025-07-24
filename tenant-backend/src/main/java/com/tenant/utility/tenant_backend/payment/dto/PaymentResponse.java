package com.tenant.utility.tenant_backend.payment.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PaymentResponse {
    private String orderId;
    private String currency;
    private int amount;
    private String status;
    private String message;
} 