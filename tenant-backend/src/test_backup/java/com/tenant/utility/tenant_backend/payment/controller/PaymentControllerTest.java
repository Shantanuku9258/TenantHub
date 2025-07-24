package com.tenant.utility.tenant_backend.payment.controller;

import com.razorpay.RazorpayException;
import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.auth.service.AuthService;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.service.BillService;
import com.tenant.utility.tenant_backend.payment.dto.PaymentRequest;
import com.tenant.utility.tenant_backend.payment.dto.PaymentResponse;
import com.tenant.utility.tenant_backend.payment.service.PdfService;
import com.tenant.utility.tenant_backend.payment.service.RazorpayService;
import com.tenant.utility.tenant_backend.property.entity.Property;
import com.tenant.utility.tenant_backend.property.entity.Unit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.test.context.support.WithMockUser;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentControllerTest {

    @Mock
    private RazorpayService razorpayService;

    @Mock
    private BillService billService;

    @Mock
    private PdfService pdfService;

    @Mock
    private AuthService authService;

    @InjectMocks
    private PaymentController paymentController;

    private Bill testBill;
    private PaymentRequest testPaymentRequest;
    private PaymentResponse testPaymentResponse;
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
                .status(Bill.BillStatus.PENDING)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .createdAt(LocalDateTime.now())
                .build();

        testPaymentRequest = new PaymentRequest();
        testPaymentRequest.setRazorpayOrderId("order_123");
        testPaymentRequest.setRazorpayPaymentId("pay_123");
        testPaymentRequest.setRazorpaySignature("valid_signature");
        testPaymentRequest.setBillId(1L);

        testPaymentResponse = PaymentResponse.builder()
                .orderId("order_123")
                .amount(10000)
                .currency("INR")
                .status("created")
                .message("Order created successfully")
                .build();
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void createOrder_Success() throws RazorpayException {
        // Arrange
        when(razorpayService.createOrder(10000, anyString())).thenReturn(testPaymentResponse);

        // Act
        ResponseEntity<?> response = paymentController.createOrder(10000, 1L);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        verify(razorpayService).createOrder(10000, anyString());
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void createOrder_InvalidAmount() {
        // Act
        ResponseEntity<?> response = paymentController.createOrder(0, 1L);

        // Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("Invalid amount", body.get("error"));
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void createOrder_AmountTooHigh() {
        // Act
        ResponseEntity<?> response = paymentController.createOrder(200000, 1L);

        // Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("Amount too high", body.get("error"));
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void createOrder_RazorpayException() throws RazorpayException {
        // Arrange
        when(razorpayService.createOrder(10000, anyString()))
                .thenThrow(new RazorpayException("Amount exceeds the maximum limit"));

        // Act
        ResponseEntity<?> response = paymentController.createOrder(10000, 1L);

        // Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("Amount limit exceeded", body.get("error"));
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void createOrder_GenericException() throws RazorpayException {
        // Arrange
        when(razorpayService.createOrder(10000, anyString()))
                .thenThrow(new RuntimeException("Unexpected error"));

        // Act
        ResponseEntity<?> response = paymentController.createOrder(10000, 1L);

        // Assert
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("Unexpected error", body.get("error"));
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void verifyPayment_Success() {
        // Arrange
        when(razorpayService.verifyPayment("order_123", "pay_123", "valid_signature"))
                .thenReturn(true);
        doNothing().when(billService).markBillAsPaidWithPayment(1L, "pay_123", "order_123", any(LocalDateTime.class));

        // Act
        ResponseEntity<?> response = paymentController.verifyPayment(testPaymentRequest, null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("success", body.get("status"));
        verify(razorpayService).verifyPayment("order_123", "pay_123", "valid_signature");
        verify(billService).markBillAsPaidWithPayment(1L, "pay_123", "order_123", any(LocalDateTime.class));
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void verifyPayment_InvalidSignature() {
        // Arrange
        when(razorpayService.verifyPayment("order_123", "pay_123", "invalid_signature"))
                .thenReturn(false);

        testPaymentRequest.setRazorpaySignature("invalid_signature");

        // Act
        ResponseEntity<?> response = paymentController.verifyPayment(testPaymentRequest, null);

        // Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Invalid payment signature", response.getBody());
        verify(razorpayService).verifyPayment("order_123", "pay_123", "invalid_signature");
        verify(billService, never()).markBillAsPaidWithPayment(any(), any(), any(), any());
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void verifyPayment_Exception() {
        // Arrange
        when(razorpayService.verifyPayment("order_123", "pay_123", "valid_signature"))
                .thenThrow(new RuntimeException("Verification failed"));

        // Act
        ResponseEntity<?> response = paymentController.verifyPayment(testPaymentRequest, null);

        // Assert
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("Payment verification failed", response.getBody());
        verify(razorpayService).verifyPayment("order_123", "pay_123", "valid_signature");
        verify(billService, never()).markBillAsPaidWithPayment(any(), any(), any(), any());
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void getOrderDetails_Success() throws RazorpayException {
        // Arrange
        when(razorpayService.getOrderDetails("order_123")).thenReturn(testPaymentResponse);

        // Act
        ResponseEntity<?> response = paymentController.getOrderDetails("order_123");

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        verify(razorpayService).getOrderDetails("order_123");
    }

    @Test
    @WithMockUser(roles = "TENANT")
    void getOrderDetails_RazorpayException() throws RazorpayException {
        // Arrange
        when(razorpayService.getOrderDetails("order_123"))
                .thenThrow(new RazorpayException("Order not found"));

        // Act
        ResponseEntity<?> response = paymentController.getOrderDetails("order_123");

        // Assert
        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals("Order not found", response.getBody());
        verify(razorpayService).getOrderDetails("order_123");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void generateReceipt_Success() throws Exception {
        // Arrange
        byte[] pdfContent = "PDF content".getBytes();
        when(billService.getBillById(1L, "test@example.com")).thenReturn(testBill);
        when(pdfService.generateReceipt(testBill)).thenReturn(pdfContent);

        // Act
        ResponseEntity<?> response = paymentController.generateReceipt(1L, null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(MediaType.APPLICATION_PDF, response.getHeaders().getContentType());
        assertArrayEquals(pdfContent, (byte[]) response.getBody());
        verify(billService).getBillById(1L, "test@example.com");
        verify(pdfService).generateReceipt(testBill);
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void generateReceipt_AccessDenied() {
        // Arrange
        when(billService.getBillById(1L, "test@example.com"))
                .thenThrow(new RuntimeException("Access denied"));

        // Act
        ResponseEntity<?> response = paymentController.generateReceipt(1L, null);

        // Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals("Access denied", response.getBody());
        verify(billService).getBillById(1L, "test@example.com");
        verify(pdfService, never()).generateReceipt(any());
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void generateReceipt_AccessGrantedAsSharedUser() throws Exception {
        // Arrange
        byte[] pdfContent = "PDF content".getBytes();
        when(billService.getBillById(1L, "test@example.com")).thenReturn(testBill);
        when(pdfService.generateReceipt(testBill)).thenReturn(pdfContent);

        // Act
        ResponseEntity<?> response = paymentController.generateReceipt(1L, null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(MediaType.APPLICATION_PDF, response.getHeaders().getContentType());
        assertArrayEquals(pdfContent, (byte[]) response.getBody());
        verify(billService).getBillById(1L, "test@example.com");
        verify(pdfService).generateReceipt(testBill);
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void generateReceipt_Exception() {
        // Arrange
        when(billService.getBillById(1L, "test@example.com")).thenReturn(testBill);
        when(pdfService.generateReceipt(testBill)).thenThrow(new RuntimeException("PDF generation failed"));

        // Act
        ResponseEntity<?> response = paymentController.generateReceipt(1L, null);

        // Assert
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("Failed to generate receipt", response.getBody());
        verify(billService).getBillById(1L, "test@example.com");
        verify(pdfService).generateReceipt(testBill);
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistory_Success() {
        // Arrange
        List<Bill> expectedHistory = List.of(testBill);
        when(billService.getPaymentHistory("test@example.com")).thenReturn(expectedHistory);

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistory(null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(expectedHistory, response.getBody());
        verify(billService).getPaymentHistory("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistory_AccessDenied() {
        // Arrange
        when(billService.getPaymentHistory("test@example.com"))
                .thenThrow(new RuntimeException("Access denied"));

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistory(null);

        // Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals("Access denied", response.getBody());
        verify(billService).getPaymentHistory("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistory_Exception() {
        // Arrange
        when(billService.getPaymentHistory("test@example.com"))
                .thenThrow(new RuntimeException("Database error"));

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistory(null);

        // Assert
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("Failed to retrieve payment history", response.getBody());
        verify(billService).getPaymentHistory("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistoryWithFilters_Success() {
        // Arrange
        List<Bill> expectedHistory = List.of(testBill);
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billService.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity"))
                .thenReturn(expectedHistory);

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistoryWithFilters(startDate, endDate, "Electricity", null);

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(expectedHistory, response.getBody());
        verify(billService).getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistoryWithFilters_AccessDenied() {
        // Arrange
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billService.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity"))
                .thenThrow(new RuntimeException("Access denied"));

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistoryWithFilters(startDate, endDate, "Electricity", null);

        // Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals("Access denied", response.getBody());
        verify(billService).getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getPaymentHistoryWithFilters_Exception() {
        // Arrange
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billService.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity"))
                .thenThrow(new RuntimeException("Database error"));

        // Act
        ResponseEntity<?> response = paymentController.getPaymentHistoryWithFilters(startDate, endDate, "Electricity", null);

        // Assert
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("Failed to retrieve filtered payment history", response.getBody());
        verify(billService).getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");
    }
} 