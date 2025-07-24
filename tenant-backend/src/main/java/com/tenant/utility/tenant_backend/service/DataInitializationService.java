package com.tenant.utility.tenant_backend.service;

import com.tenant.utility.tenant_backend.auth.entity.Role;
import com.tenant.utility.tenant_backend.auth.entity.User;
import com.tenant.utility.tenant_backend.auth.repository.UserRepository;
import com.tenant.utility.tenant_backend.billing.entity.Bill;
import com.tenant.utility.tenant_backend.billing.repository.BillRepository;
import com.tenant.utility.tenant_backend.notification.entity.Notification;
import com.tenant.utility.tenant_backend.notification.repository.NotificationRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class DataInitializationService implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // Only initialize if no users exist
        if (userRepository.count() == 0) {
            initializeSampleData();
        }
    }

    private void initializeSampleData() {
        // Only user and bill sample data initialization should remain here
        // Remove any property/unit/maintenance/tenant assignment logic
    }

    private User createUser(String name, String email, String password, String phone, Role role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setPhone(phone);
        user.setRole(role);
        return userRepository.save(user);
    }

    private Bill createBill(String utilityName, Double amount, LocalDate dueDate, String description, String billNumber, 
                          Bill.BillType billType, User createdBy) {
        Bill bill = Bill.builder()
            .utilityName(utilityName)
            .amount(amount)
            .dueDate(dueDate)
            .billDate(LocalDate.now())
            .description(description)
            .billNumber(billNumber)
            .billType(billType)
            .createdBy(createdBy)
            .status(Bill.BillStatus.PENDING)
            .build();
        return billRepository.save(bill);
    }

    private Notification createNotification(String title, String message, Notification.NotificationType type, 
                                          Notification.NotificationPriority priority, User recipient, User sender, String relatedEntityType, Long relatedEntityId) {
        Notification notification = Notification.builder()
            .title(title)
            .message(message)
            .type(type)
            .priority(priority)
            .recipient(recipient)
            .sender(sender)
            .relatedEntityType(relatedEntityType)
            .relatedEntityId(relatedEntityId)
            .status(Notification.NotificationStatus.UNREAD)
            .sentAt(LocalDateTime.now())
            .build();
        return notificationRepository.save(notification);
    }
} 