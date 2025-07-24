package com.tenant.utility.tenant_backend.notification.repository;

import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Find notifications by recipient
    List<Notification> findByRecipient(User recipient);
    
    // Find notifications by sender
    List<Notification> findBySender(User sender);
    
    // Find notifications by status
    List<Notification> findByStatus(Notification.NotificationStatus status);
    
    // Find notifications by type
    List<Notification> findByType(Notification.NotificationType type);
    
    // Find notifications by priority
    List<Notification> findByPriority(Notification.NotificationPriority priority);
    
    // Find unread notifications for a user
    List<Notification> findByRecipientAndStatus(User recipient, Notification.NotificationStatus status);
    
    // Find notifications by recipient and type
    List<Notification> findByRecipientAndType(User recipient, Notification.NotificationType type);
    
    // Find notifications by recipient and priority
    List<Notification> findByRecipientAndPriority(User recipient, Notification.NotificationPriority priority);
    
    // Find notifications sent in date range
    List<Notification> findBySentAtBetween(LocalDateTime startDate, LocalDateTime endDate);
    
    // Find notifications by related entity
    List<Notification> findByRelatedEntityTypeAndRelatedEntityId(String relatedEntityType, Long relatedEntityId);
    
    // Find urgent notifications for a user
    @Query("SELECT n FROM Notification n WHERE n.recipient = :recipient AND n.priority IN ('HIGH', 'URGENT') AND n.status = 'UNREAD' ORDER BY n.sentAt DESC")
    List<Notification> findUrgentNotificationsForUser(@Param("recipient") User recipient);
    
    // Find recent notifications for a user
    @Query("SELECT n FROM Notification n WHERE n.recipient = :recipient ORDER BY n.sentAt DESC")
    List<Notification> findRecentNotificationsForUser(@Param("recipient") User recipient);
    
    // Count unread notifications for a user
    @Query("SELECT COUNT(n) FROM Notification n WHERE n.recipient = :recipient AND n.status = 'UNREAD'")
    Long countUnreadNotificationsForUser(@Param("recipient") User recipient);
    
    // Count notifications by type for a user
    @Query("SELECT n.type, COUNT(n) FROM Notification n WHERE n.recipient = :recipient GROUP BY n.type")
    List<Object[]> countNotificationsByTypeForUser(@Param("recipient") User recipient);
    
    // Find notifications that haven't expired
    @Query("SELECT n FROM Notification n WHERE n.expiresAt IS NULL OR n.expiresAt > :now")
    List<Notification> findNonExpiredNotifications(@Param("now") LocalDateTime now);
    
    // Find notifications for a user that haven't expired
    @Query("SELECT n FROM Notification n WHERE n.recipient = :recipient AND (n.expiresAt IS NULL OR n.expiresAt > :now) ORDER BY n.sentAt DESC")
    List<Notification> findNonExpiredNotificationsForUser(@Param("recipient") User recipient, @Param("now") LocalDateTime now);
    
    // Find system notifications (no sender)
    @Query("SELECT n FROM Notification n WHERE n.sender IS NULL")
    List<Notification> findSystemNotifications();
    
    // Find notifications by related entity type
    List<Notification> findByRelatedEntityType(String relatedEntityType);
    
    // Mark notifications as read
    @Query("UPDATE Notification n SET n.status = 'READ', n.readAt = :readAt WHERE n.recipient = :recipient AND n.status = 'UNREAD'")
    void markNotificationsAsRead(@Param("recipient") User recipient, @Param("readAt") LocalDateTime readAt);
    
    // Delete old notifications
    @Query("DELETE FROM Notification n WHERE n.sentAt < :cutoffDate")
    void deleteOldNotifications(@Param("cutoffDate") LocalDateTime cutoffDate);
} 