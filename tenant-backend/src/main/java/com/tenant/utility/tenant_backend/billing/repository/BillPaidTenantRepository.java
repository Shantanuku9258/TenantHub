package com.tenant.utility.tenant_backend.billing.repository;

import com.tenant.utility.tenant_backend.billing.entity.BillPaidTenant;
import com.tenant.utility.tenant_backend.billing.entity.BillPaidTenantId;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BillPaidTenantRepository extends JpaRepository<BillPaidTenant, BillPaidTenantId> {
    List<BillPaidTenant> findByBill(Bill bill);
    List<BillPaidTenant> findByTenant(User tenant);
    boolean existsByBillAndTenant(Bill bill, User tenant);
} 