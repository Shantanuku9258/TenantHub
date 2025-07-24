package com.tenant.utility.tenant_backend.billing.controller;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.billing.dto.BillRequest;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.service.BillService;
import com.tenant.utility.tenant_backend.property.entity.Property;
import com.tenant.utility.tenant_backend.property.entity.Unit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BillControllerTest {

    @Mock
    private BillService billService;

    @InjectMocks
    private BillController billController;

    private Bill testBill;
    private BillRequest testBillRequest;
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

        testBillRequest = new BillRequest();
        testBillRequest.setTenantEmail("test@example.com");
        testBillRequest.setUtilityName("Electricity");
        testBillRequest.setAmount(100.00);
        testBillRequest.setDueDate(LocalDate.now().plusDays(30));
        testBillRequest.setPropertyId(1L);
        testBillRequest.setUnitId(1L);
    }

    @Test
    void getBillsForTenant_Success() {
        // Arrange
        List<Bill> expectedBills = Arrays.asList(testBill);
        when(billService.getBillsForTenant("test@example.com")).thenReturn(expectedBills);

        // Act
        List<Bill> result = billController.getBillsForTenant("test@example.com");

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).getBillsForTenant("test@example.com");
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getBillsByRole_Success() {
        // Arrange
        List<Bill> expectedBills = Arrays.asList(testBill);
        when(billService.getBillsByRole("TENANT")).thenReturn(expectedBills);

        // Act
        List<Bill> result = billController.getBillsByRole("TENANT");

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).getBillsByRole("TENANT");
    }

    @Test
    void filterBills_Success() {
        // Arrange
        List<Bill> expectedBills = Arrays.asList(testBill);
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billService.filterBills("test@example.com", false, "Electricity", startDate, endDate))
                .thenReturn(expectedBills);

        // Act
        List<Bill> result = billController.filterBills("test@example.com", false, "Electricity", startDate, endDate);

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).filterBills("test@example.com", false, "Electricity", startDate, endDate);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createBill_Success() {
        // Arrange
        when(billService.createBill(testBillRequest)).thenReturn(testBill);

        // Act
        Bill result = billController.createBill(testBillRequest);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).createBill(testBillRequest);
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void createSharedBill_Success() {
        // Arrange
        when(billService.createSharedBill(testBillRequest, "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.createSharedBill(testBillRequest, null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).createSharedBill(testBillRequest, "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void updateBill_Success() {
        // Arrange
        when(billService.updateBill(1L, testBillRequest, "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.updateBill(1L, testBillRequest, null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).updateBill(1L, testBillRequest, "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void deleteBill_Success() {
        // Arrange
        doNothing().when(billService).deleteBill(1L, "test@example.com");

        // Act & Assert
        assertDoesNotThrow(() -> billController.deleteBill(1L, null));
        verify(billService).deleteBill(1L, "test@example.com");
    }

    @Test
    void markBillAsPaid_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(1L)
                .status(Bill.BillStatus.PAID)
                .build();
        when(billService.markBillAsPaid(1L)).thenReturn(paidBill);

        // Act
        Bill result = billController.markBillAsPaid(1L);

        // Assert
        assertNotNull(result);
        assertEquals(Bill.BillStatus.PAID, result.getStatus());
        verify(billService).markBillAsPaid(1L);
    }

    @Test
    void getPaymentHistory_Success() {
        // Arrange
        List<Bill> expectedHistory = Arrays.asList(testBill);
        when(billService.getPaymentHistory("test@example.com")).thenReturn(expectedHistory);

        // Act
        List<Bill> result = billController.getPaymentHistory("test@example.com");

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).getPaymentHistory("test@example.com");
    }

    @Test
    void getPaymentHistoryWithFilters_Success() {
        // Arrange
        List<Bill> expectedHistory = Arrays.asList(testBill);
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billService.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity"))
                .thenReturn(expectedHistory);

        // Act
        List<Bill> result = billController.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getTotalBills_Success() {
        // Arrange
        Map<String, Object> expectedStats = Map.of("totalBills", 10, "paidBills", 5, "pendingBills", 5);
        when(billService.getTotalBills()).thenReturn(expectedStats);

        // Act
        Map<String, Object> result = billController.getTotalBills();

        // Assert
        assertNotNull(result);
        assertEquals(expectedStats, result);
        verify(billService).getTotalBills();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getTotalAmount_Success() {
        // Arrange
        Map<String, Object> expectedStats = Map.of("totalAmount", 10000.0, "paidAmount", 5000.0, "pendingAmount", 5000.0);
        when(billService.getTotalAmount()).thenReturn(expectedStats);

        // Act
        Map<String, Object> result = billController.getTotalAmount();

        // Assert
        assertNotNull(result);
        assertEquals(expectedStats, result);
        verify(billService).getTotalAmount();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getPaidVsUnpaidStats_Success() {
        // Arrange
        Map<String, Object> expectedStats = Map.of("paid", 5, "unpaid", 5);
        when(billService.getPaidVsUnpaidStats()).thenReturn(expectedStats);

        // Act
        Map<String, Object> result = billController.getPaidVsUnpaidStats();

        // Assert
        assertNotNull(result);
        assertEquals(expectedStats, result);
        verify(billService).getPaidVsUnpaidStats();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getMonthlyRevenue_Success() {
        // Arrange
        List<Map<String, Object>> expectedRevenue = Arrays.asList(
            Map.of("month", "January", "revenue", 5000.0)
        );
        when(billService.getMonthlyRevenue()).thenReturn(expectedRevenue);

        // Act
        List<Map<String, Object>> result = billController.getMonthlyRevenue();

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(expectedRevenue, result);
        verify(billService).getMonthlyRevenue();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void getUtilityBreakdown_Success() {
        // Arrange
        Map<String, Object> expectedBreakdown = Map.of("Electricity", 3000.0, "Water", 2000.0);
        when(billService.getUtilityBreakdown()).thenReturn(expectedBreakdown);

        // Act
        Map<String, Object> result = billController.getUtilityBreakdown();

        // Assert
        assertNotNull(result);
        assertEquals(expectedBreakdown, result);
        verify(billService).getUtilityBreakdown();
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getMyBills_Success() {
        // Arrange
        List<Bill> expectedBills = Arrays.asList(testBill);
        when(billService.getMyBills("test@example.com")).thenReturn(expectedBills);

        // Act
        List<Bill> result = billController.getMyBills(null);

        // Assert
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billService).getMyBills("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getMyPaymentTracking_Success() {
        // Arrange
        Map<String, Object> expectedTracking = Map.of("totalBills", 5, "paidBills", 3, "pendingBills", 2);
        when(billService.getMyPaymentTracking("test@example.com")).thenReturn(expectedTracking);

        // Act
        Map<String, Object> result = billController.getMyPaymentTracking(null);

        // Assert
        assertNotNull(result);
        assertEquals(expectedTracking, result);
        verify(billService).getMyPaymentTracking("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getMyBillStats_Success() {
        // Arrange
        Map<String, Object> expectedStats = Map.of("totalAmount", 5000.0, "paidAmount", 3000.0, "pendingAmount", 2000.0);
        when(billService.getMyBillStats("test@example.com")).thenReturn(expectedStats);

        // Act
        Map<String, Object> result = billController.getMyBillStats(null);

        // Assert
        assertNotNull(result);
        assertEquals(expectedStats, result);
        verify(billService).getMyBillStats("test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void updateBillSharing_Success() {
        // Arrange
        List<String> tenantEmails = Arrays.asList("tenant1@example.com", "tenant2@example.com");
        when(billService.updateBillSharing(1L, tenantEmails, "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.updateBillSharing(1L, tenantEmails, null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).updateBillSharing(1L, tenantEmails, "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void removeTenantFromSharing_Success() {
        // Arrange
        when(billService.removeTenantFromSharing(1L, "tenant1@example.com", "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.removeTenantFromSharing(1L, "tenant1@example.com", null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).removeTenantFromSharing(1L, "tenant1@example.com", "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void addTenantToSharing_Success() {
        // Arrange
        when(billService.addTenantToSharing(1L, "tenant1@example.com", "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.addTenantToSharing(1L, "tenant1@example.com", null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).addTenantToSharing(1L, "tenant1@example.com", "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getBillById_Success() {
        // Arrange
        when(billService.getBillById(1L, "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.getBillById(1L, null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).getBillById(1L, "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getBillById_AccessDenied() {
        // Arrange
        when(billService.getBillById(1L, "test@example.com"))
                .thenThrow(new AccessDeniedException("Access denied"));

        // Act & Assert
        assertThrows(ResponseStatusException.class, () -> billController.getBillById(1L, null));
        verify(billService).getBillById(1L, "test@example.com");
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void getBillById_AccessGrantedAsSharedUser() {
        // Arrange
        when(billService.getBillById(1L, "test@example.com")).thenReturn(testBill);

        // Act
        Bill result = billController.getBillById(1L, null);

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billService).getBillById(1L, "test@example.com");
    }
} 