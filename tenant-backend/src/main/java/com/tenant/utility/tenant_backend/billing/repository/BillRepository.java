package com.tenant.utility.tenant_backend.billing.repository;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {

    // Find bills by creator
    List<Bill> findByCreatedBy(User createdBy);
    
    // Find bills by status
    List<Bill> findByStatus(Bill.BillStatus status);
    
    // Find bills by bill type
    List<Bill> findByBillType(Bill.BillType billType);
    
    // Find bills by utility name
    List<Bill> findByUtilityNameContainingIgnoreCase(String utilityName);
    
    // Find bills by due date range
    List<Bill> findByDueDateBetween(LocalDate startDate, LocalDate endDate);
    
    // Find bills where tenant is involved (as creator or shared tenant)
    @Query("SELECT DISTINCT b FROM Bill b WHERE b.createdBy = :tenant OR :tenant MEMBER OF b.sharedWithTenants")
    List<Bill> findBillsInvolvingTenant(@Param("tenant") User tenant);
    
    // Find overdue bills
    @Query("SELECT b FROM Bill b WHERE b.dueDate < :today AND b.status IN ('PENDING', 'PARTIALLY_PAID')")
    List<Bill> findOverdueBills(@Param("today") LocalDate today);
    
    // Find bills due soon (within next 7 days)
    @Query("SELECT b FROM Bill b WHERE b.dueDate BETWEEN :today AND :weekFromNow AND b.status IN ('PENDING', 'PARTIALLY_PAID')")
    List<Bill> findBillsDueSoon(@Param("today") LocalDate today, @Param("weekFromNow") LocalDate weekFromNow);
    
    // Find bills by creator role
    @Query("SELECT b FROM Bill b WHERE b.createdBy.role = :role")
    List<Bill> findByCreatedByRole(@Param("role") Role role);
    
    // Count bills by status
    long countByStatus(Bill.BillStatus status);
    
    // Count bills by creator role
    long countByCreatedByRole(Role role);
    
    // Find bills by payment date after and status
    @Query("SELECT b FROM Bill b WHERE b.paymentDate > :startDate AND b.status = :status")
    List<Bill> findByPaymentDateAfterAndStatus(@Param("startDate") LocalDateTime startDate, @Param("status") Bill.BillStatus status);
    
    // Find bills by payment date range
    @Query("SELECT b FROM Bill b WHERE b.paymentDate BETWEEN :startDate AND :endDate")
    List<Bill> findByPaymentDateBetween(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    // Find bills by amount range
    @Query("SELECT b FROM Bill b WHERE b.amount BETWEEN :minAmount AND :maxAmount")
    List<Bill> findByAmountBetween(@Param("minAmount") Double minAmount, @Param("maxAmount") Double maxAmount);
    
    // Find bills by creator and payment date range
    @Query("SELECT b FROM Bill b WHERE b.createdBy = :creator AND b.paymentDate BETWEEN :startDate AND :endDate")
    List<Bill> findByCreatedByAndPaymentDateBetween(@Param("creator") User creator, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    // Find bills by creator and status
    List<Bill> findByCreatedByAndStatus(User createdBy, Bill.BillStatus status);
    
    // Find bills by creator and bill type
    List<Bill> findByCreatedByAndBillType(User createdBy, Bill.BillType billType);
    
    // Find paid bills by creator
    @Query("SELECT b FROM Bill b WHERE b.createdBy = :creator AND b.status = 'PAID'")
    List<Bill> findPaidBillsByCreator(@Param("creator") User creator);
    
    // Find bills shared with a specific tenant
    @Query("SELECT b FROM Bill b WHERE :tenant MEMBER OF b.sharedWithTenants")
    List<Bill> findBySharedWithTenantsContaining(@Param("tenant") User tenant);
    
    // Debug query to check all bills with their shared tenants
    @Query("SELECT b FROM Bill b LEFT JOIN FETCH b.sharedWithTenants")
    List<Bill> findAllWithSharedTenants();
    
    // Debug query to check bills created by a specific user
    @Query("SELECT b FROM Bill b WHERE b.createdBy = :user")
    List<Bill> findByCreatedByWithDetails(@Param("user") User user);
}
