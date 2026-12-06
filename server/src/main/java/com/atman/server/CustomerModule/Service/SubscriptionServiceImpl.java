package com.atman.server.CustomerModule.Service;

import com.atman.server.Admin.Enum.UserRole;
import com.atman.server.CustomerModule.DTO.SubscriptionDTO;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Entity.SubscriptionEntity;
import com.atman.server.CustomerModule.Enum.SubscriptionStatus;
import com.atman.server.CustomerModule.Repository.CustomerRepository;
import com.atman.server.CustomerModule.Repository.SubscriptionRepository;
import com.atman.server.CustomerModule.Service.Impl.SubscriptionService;
import com.atman.server.Security.Config.AuthUser;
import com.atman.server.Specification.ConnectionResponseBuilder;
import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.SpecificationBuilder;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class SubscriptionServiceImpl implements SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final CustomerRepository customerRepository;
    private final SpecificationBuilder<SubscriptionEntity> specificationBuilder;
    private final ConnectionResponseBuilder connectionResponseBuilder;

    public SubscriptionServiceImpl(
            SubscriptionRepository subscriptionRepository,
            CustomerRepository customerRepository,
            SpecificationBuilder<SubscriptionEntity> specificationBuilder,
            ConnectionResponseBuilder connectionResponseBuilder
    ) {
        this.subscriptionRepository = subscriptionRepository;
        this.customerRepository = customerRepository;
        this.specificationBuilder = specificationBuilder;
        this.connectionResponseBuilder = connectionResponseBuilder;
    }

    @Override
    public SubscriptionEntity saveSubscription(SubscriptionDTO subscriptionDTO) {
        requireCustomerAccess(subscriptionDTO.getCustomerId());
        SubscriptionEntity subscriptionEntity = SubscriptionEntity.builder()
                                                                  .customer(getCustomer(subscriptionDTO.getCustomerId()))
                                                                  .milkType(subscriptionDTO.getMilkType())
                                                                  .deliverySession(subscriptionDTO.getDeliverySession())
                                                                  .milkQuantity(subscriptionDTO.getQuantity())
                                                                  .status(SubscriptionStatus.ACTIVE)
                                                                  .build();
        return subscriptionRepository.save(subscriptionEntity);
    }

    private CustomerEntity getCustomer(UUID customerId) {
        return customerRepository.findById(customerId)
                                 .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + customerId));
    }

    @Override
    @Transactional
    public SubscriptionEntity deleteSubscription(UUID subscriptionId) {
        SubscriptionEntity subscriptionById = getSubscriptionById(subscriptionId);
        requireCustomerAccess(subscriptionById.getCustomer().getId());
        int deletedCount = subscriptionRepository.deleteSubscriptionById(subscriptionId);
        if (deletedCount != 1) {
            throw new EntityNotFoundException("subscription not found" + subscriptionId);
        }
        return subscriptionById;
    }

    @Override
    public SubscriptionEntity getSubscriptionById(UUID subscriptionId) {
        return subscriptionRepository.findById(subscriptionId)
                                     .orElseThrow(() -> new EntityNotFoundException("subscription not found" + subscriptionId));
    }

    @Override
    public ConnectionResponseDTO<SubscriptionEntity> getAllSubscriptions(ConnectionRequestDTO connectionRequestDTO) {
        return connectionResponseBuilder.build(subscriptionRepository, specificationBuilder, connectionRequestDTO);
    }

    @Override
    public SubscriptionEntity updateSubscription(UUID subscriptionId, SubscriptionDTO subscriptionDTO) {
        SubscriptionEntity subscriptionById = getSubscriptionById(subscriptionId);
        requireCustomerAccess(subscriptionById.getCustomer().getId());
        requireCustomerAccess(subscriptionDTO.getCustomerId());
        subscriptionById.setMilkQuantity(subscriptionDTO.getQuantity());
        subscriptionById.setDeliverySession(subscriptionDTO.getDeliverySession());
        subscriptionById.setMilkType(subscriptionDTO.getMilkType());
        subscriptionById.setCustomer(getCustomer(subscriptionDTO.getCustomerId()));
        return subscriptionRepository.save(subscriptionById);
    }

    @Override
    public SubscriptionEntity updateSubscriptionStatus(UUID subscriptionId, SubscriptionStatus status) {
        requireAdministrator();
        SubscriptionEntity subscription = getSubscriptionById(subscriptionId);
        subscription.setStatus(status);
        return subscriptionRepository.save(subscription);
    }

    private AuthUser getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthUser user)) {
            throw new AccessDeniedException("Sign in to manage subscriptions.");
        }
        return user;
    }

    private void requireCustomerAccess(UUID customerId) {
        AuthUser user = getAuthenticatedUser();
        if (user.getUserRole() != UserRole.ADMIN
                && (user.getUserRole() != UserRole.CUSTOMER || !user.getId().equals(customerId))) {
            throw new AccessDeniedException("You can only manage your own subscriptions.");
        }
    }

    private void requireAdministrator() {
        if (getAuthenticatedUser().getUserRole() != UserRole.ADMIN) {
            throw new AccessDeniedException("Only administrators can change subscription status.");
        }
    }
}
