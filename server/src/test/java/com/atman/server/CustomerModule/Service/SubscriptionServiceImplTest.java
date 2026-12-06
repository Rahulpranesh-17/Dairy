package com.atman.server.CustomerModule.Service;

import com.atman.server.Admin.Enum.UserRole;
import com.atman.server.CustomerModule.DTO.SubscriptionDTO;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Entity.SubscriptionEntity;
import com.atman.server.CustomerModule.Enum.SubscriptionStatus;
import com.atman.server.CustomerModule.Repository.CustomerRepository;
import com.atman.server.CustomerModule.Repository.SubscriptionRepository;
import com.atman.server.OrderModule.Enum.DeliverySession;
import com.atman.server.OrderModule.Enum.MilkType;
import com.atman.server.Security.Config.AuthUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SubscriptionServiceImplTest {

    private final SubscriptionRepository subscriptionRepository = mock(SubscriptionRepository.class);
    private final CustomerRepository customerRepository = mock(CustomerRepository.class);
    private final SubscriptionServiceImpl service =
            new SubscriptionServiceImpl(subscriptionRepository, customerRepository, null, null);

    @BeforeEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void cleanSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void customerCanCreateUpdateAndDeleteOwnSubscription() {
        UUID customerId = UUID.randomUUID();
        UUID subscriptionId = UUID.randomUUID();
        CustomerEntity customer = customer(customerId);
        authenticate(customer);
        when(customerRepository.findById(customerId)).thenReturn(Optional.of(customer));
        when(subscriptionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(subscriptionRepository.deleteSubscriptionById(subscriptionId)).thenReturn(1);

        SubscriptionEntity created = service.saveSubscription(subscription(customerId, "1.0"));
        created.setId(subscriptionId);
        when(subscriptionRepository.findById(subscriptionId)).thenReturn(Optional.of(created));

        SubscriptionEntity updated = service.updateSubscription(subscriptionId, subscription(customerId, "2.0"));
        SubscriptionEntity deleted = service.deleteSubscription(subscriptionId);

        assertEquals(new BigDecimal("2.0"), updated.getMilkQuantity());
        assertEquals(subscriptionId, deleted.getId());
        verify(subscriptionRepository).deleteSubscriptionById(subscriptionId);
    }

    @Test
    void customerCannotManageAnotherCustomersSubscription() {
        UUID customerId = UUID.randomUUID();
        UUID otherCustomerId = UUID.randomUUID();
        UUID subscriptionId = UUID.randomUUID();
        CustomerEntity customer = customer(customerId);
        SubscriptionEntity otherSubscription = new SubscriptionEntity();
        otherSubscription.setId(subscriptionId);
        otherSubscription.setCustomer(customer(otherCustomerId));
        authenticate(customer);
        when(subscriptionRepository.findById(subscriptionId)).thenReturn(Optional.of(otherSubscription));

        assertThrows(
                AccessDeniedException.class,
                () -> service.saveSubscription(subscription(otherCustomerId, "1.0"))
        );
        assertThrows(
                AccessDeniedException.class,
                () -> service.updateSubscription(subscriptionId, subscription(customerId, "2.0"))
        );
        assertThrows(AccessDeniedException.class, () -> service.deleteSubscription(subscriptionId));
        assertThrows(
                AccessDeniedException.class,
                () -> service.updateSubscriptionStatus(subscriptionId, SubscriptionStatus.INACTIVE)
        );
        verify(subscriptionRepository, never()).save(any());
        verify(subscriptionRepository, never()).deleteSubscriptionById(any());
    }

    private CustomerEntity customer(UUID id) {
        CustomerEntity customer = new CustomerEntity();
        customer.setId(id);
        customer.setUserRole(UserRole.CUSTOMER);
        return customer;
    }

    private SubscriptionDTO subscription(UUID customerId, String quantity) {
        return SubscriptionDTO.builder()
                              .customerId(customerId)
                              .milkType(MilkType.COW)
                              .deliverySession(DeliverySession.MORNING)
                              .quantity(new BigDecimal(quantity))
                              .build();
    }

    private void authenticate(AuthUser user) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, "test"));
    }
}
