package com.tenant.utility.tenant_backend.billing.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BillRequest {
    
    @NotBlank(message = "Utility name is required")
    @Size(min = 2, max = 100, message = "Utility name must be between 2 and 100 characters")
    private String utilityName;

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be positive")
    @DecimalMax(value = "999999.99", message = "Amount cannot exceed 999,999.99")
    private Double amount;

    @NotNull(message = "Due date is required")
    @FutureOrPresent(message = "Due date must be today or in the future")
    private LocalDate dueDate;

    private String description;

    private String billNumber;

    @Pattern(regexp = "^(INDIVIDUAL|SHARED|PROPERTY_WIDE)$", message = "Bill type must be INDIVIDUAL, SHARED, or PROPERTY_WIDE")
    @Builder.Default
    private String billType = "INDIVIDUAL";

    // For shared bills: list of tenant emails
    private java.util.List<String> sharedTenantEmails;

    // Manual getters and setters to fix Lombok issues
    public String getUtilityName() { return utilityName; }
    public void setUtilityName(String utilityName) { this.utilityName = utilityName; }
    
    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }
    
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    
    public String getBillNumber() { return billNumber; }
    public void setBillNumber(String billNumber) { this.billNumber = billNumber; }
    
    public String getBillType() { return billType; }
    public void setBillType(String billType) { this.billType = billType; }
    
    public java.util.List<String> getSharedTenantEmails() { return sharedTenantEmails; }
    public void setSharedTenantEmails(java.util.List<String> sharedTenantEmails) { this.sharedTenantEmails = sharedTenantEmails; }

    // Static builder method to fix Lombok issues
    public static BillRequestBuilder builder() {
        return new BillRequestBuilder();
    }

    // Builder class
    public static class BillRequestBuilder {
        private String utilityName;
        private Double amount;
        private LocalDate dueDate;
        private String description;
        private String billNumber;
        private String billType = "INDIVIDUAL";
        private java.util.List<String> sharedTenantEmails;

        public BillRequestBuilder utilityName(String utilityName) { this.utilityName = utilityName; return this; }
        public BillRequestBuilder amount(Double amount) { this.amount = amount; return this; }
        public BillRequestBuilder dueDate(LocalDate dueDate) { this.dueDate = dueDate; return this; }
        public BillRequestBuilder description(String description) { this.description = description; return this; }
        public BillRequestBuilder billNumber(String billNumber) { this.billNumber = billNumber; return this; }
        public BillRequestBuilder billType(String billType) { this.billType = billType; return this; }
        public BillRequestBuilder sharedTenantEmails(java.util.List<String> sharedTenantEmails) { this.sharedTenantEmails = sharedTenantEmails; return this; }

        public BillRequest build() {
            BillRequest billRequest = new BillRequest();
            billRequest.utilityName = this.utilityName;
            billRequest.amount = this.amount;
            billRequest.dueDate = this.dueDate;
            billRequest.description = this.description;
            billRequest.billNumber = this.billNumber;
            billRequest.billType = this.billType;
            billRequest.sharedTenantEmails = this.sharedTenantEmails;
            return billRequest;
        }
    }
}
