package com.atman.server.OrderModule.Service;


import com.atman.server.Admin.Enum.AccountStatus;
import com.atman.server.Admin.Service.AdminMilkService;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Entity.SubscriptionEntity;
import com.atman.server.CustomerModule.Enum.SubscriptionStatus;
import com.atman.server.CustomerModule.Service.Impl.CustomerService;
import com.atman.server.OrderModule.DTO.OrderCreationDTO;
import com.atman.server.OrderModule.DTO.OrderMilkCreationDTO;
import com.atman.server.OrderModule.DTO.OrderRequestDTO;
import com.atman.server.OrderModule.Entity.OrderEntity;
import com.atman.server.OrderModule.Entity.OrderMilkEntity;
import com.atman.server.OrderModule.Enum.OrderStatus;
import com.atman.server.OrderModule.Repository.OrderRepository;
import com.atman.server.OrderModule.Service.Impl.OrderMilkService;
import com.atman.server.OrderModule.Service.Impl.OrderService;
import com.atman.server.Specification.ConnectionResponseBuilder;
import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.SpecificationBuilder;
import com.atman.server.VendorModule.Entity.StreetEntity;
import com.atman.server.VendorModule.Repository.StreetRepository;
import com.atman.server.VendorModule.Repository.VendorRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final CustomerService customerService;
    private final AdminMilkService adminMilkService;
    private final StreetRepository streetRepository;
    private final VendorRepository vendorRepository;
    private final SpecificationBuilder<OrderEntity> specificationBuilder;
    private final ConnectionResponseBuilder connectionResponseBuilder;

    @Override
    public OrderEntity generateOrder(UUID customerId) {
        CustomerEntity customerById = customerService.getCustomerById(customerId);
        if (customerById.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new IllegalArgumentException("Only active customers can have orders generated.");
        }

        List<SubscriptionEntity> activeSubscriptions = (customerById.getSubscription() == null
                                                                  ? List.<SubscriptionEntity>of()
                                                                  : customerById.getSubscription())
                                                                  .stream()
                                                                  .filter(subscription -> subscription.getStatus() == SubscriptionStatus.ACTIVE)
                                                                  .toList();
        if (activeSubscriptions.isEmpty()) {
            throw new IllegalArgumentException("This customer has no active subscriptions to add to an order.");
        }

        OrderEntity orderEntity = OrderEntity.builder()
                                             .deliveredTo(customerId)
                                             .street(customerById.getStreet())
                                             .deliveredBy(resolveStreetVendor(customerById.getStreet()))
                                             .orderStatus(OrderStatus.PENDING)
                                             .build();
        Set<OrderMilkEntity> orderedMilks = activeSubscriptions
                                                        .stream()
                                                        .map(subscriptionEntity -> {
                                                            if (subscriptionEntity.getMilkType() == null
                                                                    || subscriptionEntity.getDeliverySession() == null
                                                                    || subscriptionEntity.getMilkQuantity() == null
                                                                    || subscriptionEntity.getMilkQuantity().signum() <= 0) {
                                                                throw new IllegalArgumentException(
                                                                    "An active subscription has incomplete or invalid delivery details."
                                                                );
                                                            }
                                                            return OrderMilkEntity.builder()
                                                                                  .orderSession(subscriptionEntity.getDeliverySession())
                                                                                  .orderQuantity(subscriptionEntity.getMilkQuantity())
                                                                                  .orderMilkType(subscriptionEntity.getMilkType())
                                                                                  .pricePerQuantity(adminMilkService.getPricePerQuantity(subscriptionEntity.getMilkType()))
                                                                                  .order(orderEntity)
                                                                                  .build();
                                                        })
                                                        .collect(Collectors.toSet());
        orderEntity.setOrderMilks(orderedMilks);
        return orderRepository.save(orderEntity);
    }

    @Override
    public OrderEntity createOrder(OrderCreationDTO request) {
        if (request.getDeliveredTo() == null) {
            throw new IllegalArgumentException("Select a customer for this order.");
        }
        if (request.getOrderMilks() == null || request.getOrderMilks().isEmpty()) {
            throw new IllegalArgumentException("Add at least one product to the order.");
        }

        CustomerEntity customer = customerService.getCustomerById(request.getDeliveredTo());
        if (customer.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new IllegalArgumentException("Only active customers can have orders created.");
        }

        UUID streetId = request.getStreet() != null ? request.getStreet() : customer.getStreet();
        StreetEntity street = findStreet(streetId);
        UUID vendorId = request.getDeliveredBy() != null
                ? request.getDeliveredBy()
                : street == null ? null : street.getVendor();
        validateVendor(vendorId);

        OrderEntity order = OrderEntity.builder()
                                       .deliveredTo(customer.getId())
                                       .deliveredBy(vendorId)
                                       .street(street == null ? null : street.getId())
                                       .orderStatus(OrderStatus.PENDING)
                                       .build();

        Set<OrderMilkEntity> items = request.getOrderMilks()
                                            .stream()
                                            .map(this::buildOrderMilk)
                                            .peek(item -> item.setOrder(order))
                                            .collect(Collectors.toSet());
        order.setOrderMilks(items);
        return orderRepository.save(order);
    }

    private OrderMilkEntity buildOrderMilk(OrderMilkCreationDTO item) {
        if (item == null || item.getMilkType() == null || item.getDeliverySession() == null
                || item.getQuantity() == null || item.getQuantity().signum() <= 0) {
            throw new IllegalArgumentException("Each order item needs a product, delivery session, and quantity greater than zero.");
        }
        return OrderMilkEntity.builder()
                              .orderMilkType(item.getMilkType())
                              .orderSession(item.getDeliverySession())
                              .orderQuantity(item.getQuantity())
                              .pricePerQuantity(adminMilkService.getPricePerQuantity(item.getMilkType()))
                              .build();
    }

    private StreetEntity findStreet(UUID streetId) {
        if (streetId == null) {
            return null;
        }
        return streetRepository.findById(streetId)
                               .orElseThrow(() -> new IllegalArgumentException("The selected street no longer exists."));
    }

    private UUID resolveStreetVendor(UUID streetId) {
        StreetEntity street = findStreet(streetId);
        return street == null ? null : street.getVendor();
    }

    private void validateVendor(UUID vendorId) {
        if (vendorId != null && !vendorRepository.existsById(vendorId)) {
            throw new IllegalArgumentException("The selected vendor no longer exists.");
        }
    }

    @Override
    public OrderEntity deleteOrder(UUID orderId) {
        OrderEntity orderEntity = getOrderById(orderId);
        orderRepository.delete(orderEntity);
        return orderEntity;
    }

    @Override
    public OrderEntity updateOrder(UUID orderId, OrderRequestDTO orderRequestDTO) {
        OrderEntity orderById = getOrderById(orderId);
        if (orderRequestDTO.getDeliveredTo() == null) {
            throw new IllegalArgumentException("Select a customer for this order.");
        }
        CustomerEntity customer = customerService.getCustomerById(orderRequestDTO.getDeliveredTo());
        UUID streetId = orderRequestDTO.getStreet() != null ? orderRequestDTO.getStreet() : customer.getStreet();
        StreetEntity street = findStreet(streetId);
        UUID vendorId = orderRequestDTO.getDeliveredBy() != null
                ? orderRequestDTO.getDeliveredBy()
                : street == null ? null : street.getVendor();
        validateVendor(vendorId);

        orderById.setDeliveredTo(customer.getId());
        orderById.setStreet(street == null ? null : street.getId());
        orderById.setDeliveredBy(vendorId);
        return orderRepository.save(orderById);
    }

    @Override
    public OrderEntity updateOrderStatus(UUID orderId, OrderStatus orderStatus) {
        OrderEntity order = getOrderById(orderId);
        order.setOrderStatus(orderStatus == OrderStatus.DELIVERED ? OrderStatus.INVOICED : orderStatus);
        return orderRepository.save(order);
    }

    @Override
    public OrderEntity getOrderById(UUID orderId) {
        return orderRepository.findById(orderId)
                              .orElseThrow(() -> new EntityNotFoundException("Order" + orderId + "not found"));
    }

    @Override
    public ConnectionResponseDTO<OrderEntity> getAllOrders(ConnectionRequestDTO connectionRequestDTO) {
        return connectionResponseBuilder.build(orderRepository, specificationBuilder, connectionRequestDTO);
    }

    @Override
    public BigDecimal getOrderTotalForCustomer(UUID customerId, LocalDateTime lastBilledDate, LocalDateTime currentDate) {
        return orderRepository.getTotalAmountForCustomer(customerId, lastBilledDate, currentDate);
    }

    @Override
    public BigDecimal getOrderTotalForVendor(UUID vendor, LocalDateTime lastBilledDate, LocalDateTime currentDate) {
        return orderRepository.getTotalAmountForVendor(vendor, lastBilledDate, currentDate);
    }
}
