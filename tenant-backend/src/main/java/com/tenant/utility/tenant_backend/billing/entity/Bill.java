package com.tenant.utility.tenant_backend.billing.entity;

import com.tenant.utility.tenant_backend.auth.entity.User;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;

@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Entity
@Table(name = "bills")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Bill details
    @Column(nullable = false)
    private String utilityName; // e.g., Rent, Electricity, Water, Maintenance

    @Column(nullable = false)
    private Double amount;

    @Column(nullable = false)
    private LocalDate dueDate;

    @Column(nullable = false)
    private LocalDate billDate;

    private String description;
    private String billNumber;
    private String invoiceNumber;

    // Bill status
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private BillStatus status = BillStatus.PENDING;

    // Bill creator (optional)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = true)
    private User createdBy;

    // Shared with tenants (for SHARED bills)
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "bill_shared_tenants",
        joinColumns = @JoinColumn(name = "bill_id"),
        inverseJoinColumns = @JoinColumn(name = "tenant_id")
    )
    @Builder.Default
    private java.util.List<User> sharedWithTenants = new ArrayList<>();

    // Bill type
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private BillType billType = BillType.INDIVIDUAL;

    // Payment information
    private String paymentId; // Razorpay payment ID
    private String orderId; // Razorpay order ID
    private LocalDateTime paymentDate;
    private String paymentMethod;
    private String transactionId;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (billDate == null) {
            billDate = LocalDate.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Manual getters and setters to fix Lombok issues
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getUtilityName() { return utilityName; }
    public void setUtilityName(String utilityName) { this.utilityName = utilityName; }
    
    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }
    
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    
    public LocalDate getBillDate() { return billDate; }
    public void setBillDate(LocalDate billDate) { this.billDate = billDate; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    
    public String getBillNumber() { return billNumber; }
    public void setBillNumber(String billNumber) { this.billNumber = billNumber; }
    
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    
    public BillStatus getStatus() { return status; }
    public void setStatus(BillStatus status) { this.status = status; }
    
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }
    
    public java.util.List<User> getSharedWithTenants() { return sharedWithTenants; }
    public void setSharedWithTenants(java.util.List<User> sharedWithTenants) { this.sharedWithTenants = sharedWithTenants; }
    
    public BillType getBillType() { return billType; }
    public void setBillType(BillType billType) { this.billType = billType; }
    
    public String getPaymentId() { return paymentId; }
    public void setPaymentId(String paymentId) { this.paymentId = paymentId; }
    
    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }
    
    public LocalDateTime getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; }
    
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    
    public String getTransactionId() { return transactionId; }
    public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
    
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    @JsonProperty("paid")
    public boolean isPaid() {
        return this.status == BillStatus.PAID;
    }

    // Static builder method to fix Lombok issues
    public static BillBuilder builder() {
        return new BillBuilder();
    }

    // Builder class
    public static class BillBuilder {
        private Long id;
        private String utilityName;
        private Double amount;
        private LocalDate dueDate;
        private LocalDate billDate;
        private String description;
        private String billNumber;
        private String invoiceNumber;
        private BillStatus status = BillStatus.PENDING;
        private User createdBy;
        private java.util.List<User> sharedWithTenants = new ArrayList<>();
        private BillType billType = BillType.INDIVIDUAL;
        private String paymentId;
        private String orderId;
        private LocalDateTime paymentDate;
        private String paymentMethod;
        private String transactionId;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public BillBuilder id(Long id) { this.id = id; return this; }
        public BillBuilder utilityName(String utilityName) { this.utilityName = utilityName; return this; }
        public BillBuilder amount(Double amount) { this.amount = amount; return this; }
        public BillBuilder dueDate(LocalDate dueDate) { this.dueDate = dueDate; return this; }
        public BillBuilder billDate(LocalDate billDate) { this.billDate = billDate; return this; }
        public BillBuilder description(String description) { this.description = description; return this; }
        public BillBuilder billNumber(String billNumber) { this.billNumber = billNumber; return this; }
        public BillBuilder invoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; return this; }
        public BillBuilder status(BillStatus status) { this.status = status; return this; }
        public BillBuilder createdBy(User createdBy) { this.createdBy = createdBy; return this; }
        public BillBuilder sharedWithTenants(java.util.List<User> sharedWithTenants) { this.sharedWithTenants = sharedWithTenants; return this; }
        public BillBuilder billType(BillType billType) { this.billType = billType; return this; }
        public BillBuilder paymentId(String paymentId) { this.paymentId = paymentId; return this; }
        public BillBuilder orderId(String orderId) { this.orderId = orderId; return this; }
        public BillBuilder paymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; return this; }
        public BillBuilder paymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; return this; }
        public BillBuilder transactionId(String transactionId) { this.transactionId = transactionId; return this; }
        public BillBuilder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public BillBuilder updatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; return this; }

        public Bill build() {
            Bill bill = new Bill();
            bill.id = this.id;
            bill.utilityName = this.utilityName;
            bill.amount = this.amount;
            bill.dueDate = this.dueDate;
            bill.billDate = this.billDate;
            bill.description = this.description;
            bill.billNumber = this.billNumber;
            bill.invoiceNumber = this.invoiceNumber;
            bill.status = this.status;
            bill.createdBy = this.createdBy;
            bill.sharedWithTenants = this.sharedWithTenants;
            bill.billType = this.billType;
            bill.paymentId = this.paymentId;
            bill.orderId = this.orderId;
            bill.paymentDate = this.paymentDate;
            bill.paymentMethod = this.paymentMethod;
            bill.transactionId = this.transactionId;
            bill.createdAt = this.createdAt;
            bill.updatedAt = this.updatedAt;
            return bill;
        }
    }

    public enum BillStatus {
        PENDING, PAID, OVERDUE, CANCELLED, PARTIALLY_PAID
    }

    public enum BillType {
        INDIVIDUAL, SHARED, PROPERTY_WIDE
    }
}
