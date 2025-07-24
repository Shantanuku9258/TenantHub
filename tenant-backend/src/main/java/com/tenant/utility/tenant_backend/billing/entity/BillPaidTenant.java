package com.tenant.utility.tenant_backend.billing.entity;

import com.tenant.utility.tenant_backend.auth.entity.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "bill_paid_tenants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BillPaidTenant {
    @EmbeddedId
    private BillPaidTenantId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("billId")
    @JoinColumn(name = "bill_id")
    private Bill bill;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("tenantId")
    @JoinColumn(name = "tenant_id")
    private User tenant;

    // Optionally, add payment date or other info here
} 