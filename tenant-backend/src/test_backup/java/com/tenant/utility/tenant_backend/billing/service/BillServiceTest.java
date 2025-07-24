package com.tenant.utility.tenant_backend.billing.service;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.billing.dto.BillRequest;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.repository.BillRepository;
import com.tenant.utility.tenant_backend.property.entity.Property;
import com.tenant.utility.tenant_backend.property.entity.Unit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BillServiceTest {

    @Mock
    private BillRepository billRepository;

    @InjectMocks
    private BillService billService;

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
        Bill sharedBill = Bill.builder()
                .id(2L)
                .utilityName("Water")
                .amount(50.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PENDING)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.SHARED)
                .sharedWithTenants(Arrays.asList(testUser))
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, sharedBill));

        // Act
        List<Bill> result = billService.getBillsForTenant("test@example.com");

        // Assert
        assertEquals(2, result.size());
        assertTrue(result.contains(testBill));
        assertTrue(result.contains(sharedBill));
        verify(billRepository).findAll();
    }

    @Test
    void getBillsForTenant_NoBills() {
        // Arrange
        when(billRepository.findAll()).thenReturn(Arrays.asList());

        // Act
        List<Bill> result = billService.getBillsForTenant("test@example.com");

        // Assert
        assertEquals(0, result.size());
        verify(billRepository).findAll();
    }

    @Test
    void getBillsByRole_Success() {
        // Arrange
        User adminUser = new User();
        adminUser.setId(2L);
        adminUser.setEmail("admin@example.com");
        adminUser.setRole(Role.ADMIN);

        Bill adminBill = Bill.builder()
                .id(2L)
                .utilityName("Water")
                .amount(50.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PENDING)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(adminUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, adminBill));

        // Act
        List<Bill> result = billService.getBillsByRole("ADMIN");

        // Assert
        assertEquals(1, result.size());
        assertEquals(adminBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void filterBills_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .utilityName("Water")
                .amount(50.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        List<Bill> result = billService.filterBills("test@example.com", false, "Electricity", LocalDate.now(), LocalDate.now().plusDays(60));

        // Assert
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void filterBills_WithDateRange() {
        // Arrange
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(60);
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill));

        // Act
        List<Bill> result = billService.filterBills("test@example.com", null, null, startDate, endDate);

        // Assert
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void createBill_Success() {
        // Arrange
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.createBill(testBillRequest);

        // Assert
        assertNotNull(result);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void createSharedBill_Success() {
        // Arrange
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.createSharedBill(testBillRequest, "tenant@example.com");

        // Assert
        assertNotNull(result);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void markBillAsPaid_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.markBillAsPaid(1L);

        // Assert
        assertEquals(Bill.BillStatus.PAID, result.getStatus());
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void markBillAsPaid_BillNotFound() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.markBillAsPaid(1L));
        verify(billRepository).findById(1L);
        verify(billRepository, never()).save(any(Bill.class));
    }

    @Test
    void markBillAsPaidWithPayment_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.markBillAsPaidWithPayment(1L, "pay_123", "order_123", LocalDateTime.now());

        // Assert
        assertEquals(Bill.BillStatus.PAID, result.getStatus());
        assertEquals("pay_123", result.getPaymentId());
        assertEquals("order_123", result.getOrderId());
        assertNotNull(result.getPaymentDate());
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void markBillAsPaidWithPayment_BillNotFound() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.markBillAsPaidWithPayment(1L, "pay_123", "order_123", LocalDateTime.now()));
        verify(billRepository).findById(1L);
        verify(billRepository, never()).save(any(Bill.class));
    }

    @Test
    void getPaymentHistory_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .utilityName("Water")
                .amount(50.00)
                .dueDate(LocalDate.now().plusDays(30))
                .billDate(LocalDate.now())
                .status(Bill.BillStatus.PAID)
                .property(testProperty)
                .unit(testUnit)
                .createdBy(testUser)
                .billType(Bill.BillType.INDIVIDUAL)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        List<Bill> result = billService.getPaymentHistory("test@example.com");

        // Assert
        assertEquals(1, result.size());
        assertEquals(paidBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void getPaymentHistoryWithFilters_Success() {
        // Arrange
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(30);
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill));

        // Act
        List<Bill> result = billService.getPaymentHistoryWithFilters("test@example.com", startDate, endDate, "Electricity");

        // Assert
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void updateBill_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.updateBill(1L, testBillRequest, "test@example.com");

        // Assert
        assertNotNull(result);
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void updateBill_Unauthorized() {
        // Arrange
        Bill otherUserBill = Bill.builder()
                .id(1L)
                .createdBy(new User())
                .build();
        when(billRepository.findById(1L)).thenReturn(Optional.of(otherUserBill));

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.updateBill(1L, testBillRequest, "test@example.com"));
        verify(billRepository).findById(1L);
        verify(billRepository, never()).save(any(Bill.class));
    }

    @Test
    void updateBill_BillNotFound() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.updateBill(1L, testBillRequest, "test@example.com"));
        verify(billRepository).findById(1L);
        verify(billRepository, never()).save(any(Bill.class));
    }

    @Test
    void deleteBill_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        doNothing().when(billRepository).deleteById(1L);

        // Act & Assert
        assertDoesNotThrow(() -> billService.deleteBill(1L, "test@example.com"));
        verify(billRepository).findById(1L);
        verify(billRepository).deleteById(1L);
    }

    @Test
    void deleteBill_Unauthorized() {
        // Arrange
        Bill otherUserBill = Bill.builder()
                .id(1L)
                .createdBy(new User())
                .build();
        when(billRepository.findById(1L)).thenReturn(Optional.of(otherUserBill));

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.deleteBill(1L, "test@example.com"));
        verify(billRepository).findById(1L);
        verify(billRepository, never()).deleteById(any());
    }

    @Test
    void getBillById_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));

        // Act
        Bill result = billService.getBillById(1L, "test@example.com");

        // Assert
        assertNotNull(result);
        assertEquals(testBill, result);
        verify(billRepository).findById(1L);
    }

    @Test
    void getBillById_NotFound() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(RuntimeException.class, () -> billService.getBillById(1L, "test@example.com"));
        verify(billRepository).findById(1L);
    }

    @Test
    void getTotalBills_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .status(Bill.BillStatus.PAID)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        Map<String, Object> result = billService.getTotalBills();

        // Assert
        assertNotNull(result);
        assertEquals(2, result.get("totalBills"));
        assertEquals(1, result.get("paidBills"));
        assertEquals(1, result.get("pendingBills"));
        verify(billRepository).findAll();
    }

    @Test
    void getTotalAmount_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .amount(50.00)
                .status(Bill.BillStatus.PAID)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        Map<String, Object> result = billService.getTotalAmount();

        // Assert
        assertNotNull(result);
        assertEquals(150.0, result.get("totalAmount"));
        assertEquals(50.0, result.get("paidAmount"));
        assertEquals(100.0, result.get("pendingAmount"));
        verify(billRepository).findAll();
    }

    @Test
    void getPaidVsUnpaidStats_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .status(Bill.BillStatus.PAID)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        Map<String, Object> result = billService.getPaidVsUnpaidStats();

        // Assert
        assertNotNull(result);
        assertEquals(1, result.get("paid"));
        assertEquals(1, result.get("unpaid"));
        verify(billRepository).findAll();
    }

    @Test
    void getMonthlyRevenue_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .amount(50.00)
                .status(Bill.BillStatus.PAID)
                .paymentDate(LocalDateTime.now())
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(paidBill));

        // Act
        List<Map<String, Object>> result = billService.getMonthlyRevenue();

        // Assert
        assertNotNull(result);
        verify(billRepository).findAll();
    }

    @Test
    void getUtilityBreakdown_Success() {
        // Arrange
        Bill waterBill = Bill.builder()
                .id(2L)
                .utilityName("Water")
                .amount(50.00)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, waterBill));

        // Act
        Map<String, Object> result = billService.getUtilityBreakdown();

        // Assert
        assertNotNull(result);
        assertEquals(100.0, result.get("Electricity"));
        assertEquals(50.0, result.get("Water"));
        verify(billRepository).findAll();
    }

    @Test
    void getMyBills_Success() {
        // Arrange
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill));

        // Act
        List<Bill> result = billService.getMyBills("test@example.com");

        // Assert
        assertEquals(1, result.size());
        assertEquals(testBill, result.get(0));
        verify(billRepository).findAll();
    }

    @Test
    void getMyPaymentTracking_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .status(Bill.BillStatus.PAID)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        Map<String, Object> result = billService.getMyPaymentTracking("test@example.com");

        // Assert
        assertNotNull(result);
        assertEquals(2, result.get("totalBills"));
        assertEquals(1, result.get("paidBills"));
        assertEquals(1, result.get("pendingBills"));
        verify(billRepository).findAll();
    }

    @Test
    void updateBillSharing_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.updateBillSharing(1L, Arrays.asList("tenant1@example.com", "tenant2@example.com"), "test@example.com");

        // Assert
        assertNotNull(result);
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void removeTenantFromSharing_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.removeTenantFromSharing(1L, "tenant1@example.com", "test@example.com");

        // Assert
        assertNotNull(result);
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void addTenantToSharing_Success() {
        // Arrange
        when(billRepository.findById(1L)).thenReturn(Optional.of(testBill));
        when(billRepository.save(any(Bill.class))).thenReturn(testBill);

        // Act
        Bill result = billService.addTenantToSharing(1L, "tenant1@example.com", "test@example.com");

        // Assert
        assertNotNull(result);
        verify(billRepository).findById(1L);
        verify(billRepository).save(any(Bill.class));
    }

    @Test
    void getMyBillStats_Success() {
        // Arrange
        Bill paidBill = Bill.builder()
                .id(2L)
                .amount(50.00)
                .status(Bill.BillStatus.PAID)
                .build();
        
        when(billRepository.findAll()).thenReturn(Arrays.asList(testBill, paidBill));

        // Act
        Map<String, Object> result = billService.getMyBillStats("test@example.com");

        // Assert
        assertNotNull(result);
        assertEquals(150.0, result.get("totalAmount"));
        assertEquals(50.0, result.get("paidAmount"));
        assertEquals(100.0, result.get("pendingAmount"));
        verify(billRepository).findAll();
    }
} 