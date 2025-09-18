package com.tenant.utility.tenant_backend.notification.entity;

import com.tenant.utility.tenant_backend.auth.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {
    
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Notification details
    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private NotificationPriority priority = NotificationPriority.NORMAL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private NotificationStatus status = NotificationStatus.UNREAD;

    // Recipient
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient;

    // Sender (optional for system notifications)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id")
    private User sender;

    // Related entities (optional)
    private String relatedEntityType; // BILL, PAYMENT, MAINTENANCE, etc.
    private Long relatedEntityId;

    // Action information
    private String actionUrl;
    private String actionText;

    // Delivery information
    private LocalDateTime sentAt;
    private LocalDateTime readAt;
    private LocalDateTime expiresAt;

    // Additional data (JSON format)
    private String metadata;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (sentAt == null) {
            sentAt = LocalDateTime.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum NotificationType {
        BILL_DUE, PAYMENT_RECEIVED, MAINTENANCE_UPDATE, 
        LEASE_EXPIRY, GENERAL_ANNOUNCEMENT, SYSTEM_ALERT
    }

    public enum NotificationPriority {
        LOW, NORMAL, HIGH, URGENT
    }

    public enum NotificationStatus {
        UNREAD, READ, ARCHIVED, DELETED
    }
} 