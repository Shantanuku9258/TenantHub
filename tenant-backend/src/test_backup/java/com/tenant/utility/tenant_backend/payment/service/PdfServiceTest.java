package com.tenant.utility.tenant_backend.payment.service;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.property.entity.Property;
import com.tenant.utility.tenant_backend.property.entity.Unit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class PdfServiceTest {

    @InjectMocks
    private PdfService pdfService;

    private Bill testBill;
    private User testUser;
    private Property testProperty;
    private Unit testUnit;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("test@example.com");
        testUser.setName("Test User");
        testUser.setRole(Role.TENANT);

        testProperty = new Property();
        testProperty.setId(1L);
        testProperty.setName("Test Property");

        testUnit = new Unit();
        testUnit.setId(1L);
        testUnit.setUnitNumber("A101");

        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    void generateReceipt_Success() {
        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        assertTrue(result.length > 0);
        
        String receiptContent = new String(result);
        
        // Verify receipt contains all required information
        assertTrue(receiptContent.contains("PAYMENT RECEIPT"));
        assertTrue(receiptContent.contains("Tenant Utility Management System"));
        assertTrue(receiptContent.contains("Receipt Number: RCP-1-"));
        assertTrue(receiptContent.contains("Tenant Name: Test User"));
        assertTrue(receiptContent.contains("Tenant Email: test@example.com"));
        assertTrue(receiptContent.contains("Utility: Electricity"));
        assertTrue(receiptContent.contains("Amount Paid: ₹100.00"));
        assertTrue(receiptContent.contains("Payment ID: pay_123"));
        assertTrue(receiptContent.contains("Order ID: order_123"));
        assertTrue(receiptContent.contains("Payment Status: PAID"));
        assertTrue(receiptContent.contains("Thank you for your payment!"));
        assertTrue(receiptContent.contains("This is a computer generated receipt."));
    }

    @Test
    void generateReceipt_WithDifferentAmount() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(250.75)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Amount Paid: ₹250.75"));
        assertTrue(receiptContent.contains("Tenant Name: Test User"));
    }

    @Test
    void generateReceipt_WithDifferentUtility() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Water")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Utility: Water"));
        assertTrue(receiptContent.contains("Tenant Name: Test User"));
    }

    @Test
    void generateReceipt_WithNullTenantName() {
        // Arrange
        testUser.setName(null);
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Tenant Name: null"));
    }

    @Test
    void generateReceipt_WithEmptyTenantName() {
        // Arrange
        testUser.setName("");
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Tenant Name: "));
    }

    @Test
    void generateReceipt_WithSpecialCharactersInTenantName() {
        // Arrange
        testUser.setName("José María O'Connor-Smith");
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Tenant Name: José María O'Connor-Smith"));
    }

    @Test
    void generateReceipt_WithLongTenantName() {
        // Arrange
        testUser.setName("Very Long Tenant Name That Exceeds Normal Length Expectations");
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Tenant Name: Very Long Tenant Name That Exceeds Normal Length Expectations"));
    }

    @Test
    void generateReceipt_WithZeroAmount() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(0.0)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Amount Paid: ₹0.00"));
    }

    @Test
    void generateReceipt_WithLargeAmount() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(999999.99)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Amount Paid: ₹999999.99"));
    }

    @Test
    void generateReceipt_WithDecimalAmount() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(123.45)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Amount Paid: ₹123.45"));
    }

    @Test
    void generateReceipt_WithNullPaymentId() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId(null)
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Payment ID: N/A"));
    }

    @Test
    void generateReceipt_WithNullOrderId() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId(null)
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Order ID: N/A"));
    }

    @Test
    void generateReceipt_WithNullPaymentDate() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(null)
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Payment Date: N/A"));
    }

    @Test
    void generateReceipt_WithNullDueDate() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(null)
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Due Date: N/A"));
    }

    @Test
    void generateReceipt_WithNullUtilityName() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName(null)
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Utility: N/A"));
    }

    @Test
    void generateReceipt_WithNullTenantEmail() {
        // Arrange
        testUser.setEmail(null);
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(100.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Tenant Email: N/A"));
    }

    @Test
    void generateReceipt_WithNullAmount() {
        // Arrange
        testBill = Bill.builder()
                .id(1L)
                .utilityName("Electricity")
                .amount(null)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .paymentId("pay_123")
                .orderId("order_123")
                .paymentDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        assertTrue(receiptContent.contains("Amount Paid: ₹0.00"));
    }

    @Test
    void generateReceipt_ReceiptFormatValidation() {
        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        
        // Check for required sections
        assertTrue(receiptContent.contains("PAYMENT RECEIPT"));
        assertTrue(receiptContent.contains("Tenant Utility Management System"));
        assertTrue(receiptContent.contains("Receipt Details"));
        assertTrue(receiptContent.contains("Payment Information"));
        assertTrue(receiptContent.contains("Thank you for your payment!"));
        assertTrue(receiptContent.contains("This is a computer generated receipt."));
    }

    @Test
    void generateReceipt_ReceiptNumberFormat() {
        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        
        // Check receipt number format: RCP-{billId}-{timestamp}
        assertTrue(receiptContent.matches(".*Receipt Number: RCP-1-\\d+.*"));
    }

    @Test
    void generateReceipt_DateFormatValidation() {
        // Act
        byte[] result = pdfService.generateReceipt(testBill);

        // Assert
        assertNotNull(result);
        String receiptContent = new String(result);
        
        // Check date format (should be in readable format)
        assertTrue(receiptContent.contains("Payment Date:"));
        assertTrue(receiptContent.contains("Due Date:"));
    }
} 