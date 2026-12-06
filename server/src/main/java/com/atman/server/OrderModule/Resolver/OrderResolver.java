package com.atman.server.OrderModule.Resolver;

import com.atman.server.OrderModule.DTO.OrderRequestDTO;
import com.atman.server.OrderModule.DTO.OrderCreationDTO;
import com.atman.server.OrderModule.Entity.OrderEntity;
import com.atman.server.OrderModule.Entity.OrderMilkEntity;
import com.atman.server.OrderModule.Enum.DeliverySession;
import com.atman.server.OrderModule.Enum.MilkType;
import com.atman.server.OrderModule.Enum.OrderStatus;
import com.atman.server.OrderModule.Repository.OrderMilkRepository;
import com.atman.server.OrderModule.Service.Impl.OrderService;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Repository.CustomerRepository;
import com.atman.server.VendorModule.Entity.VendorEntity;
import com.atman.server.VendorModule.Entity.StreetEntity;
import com.atman.server.VendorModule.Repository.StreetRepository;
import com.atman.server.VendorModule.Repository.VendorRepository;
import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.DTO.MapDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.BatchMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Controller
@RequiredArgsConstructor
public class OrderResolver {

    private final OrderService orderService;
    private final CustomerRepository customerRepository;
    private final VendorRepository vendorRepository;
    private final OrderMilkRepository orderMilkRepository;
    private final StreetRepository streetRepository;


    @QueryMapping
    public ConnectionResponseDTO<OrderEntity> orders(@Argument Integer first, @Argument String after, @Argument Integer last, @Argument String before, @Argument MapDTO search, @Argument List<MapDTO> filter, @Argument List<MapDTO> sort) {
        ConnectionRequestDTO request = ConnectionRequestDTO.builder()
                                                           .after(after)
                                                           .before(before)
                                                           .first(first)
                                                           .last(last)
                                                           .search(search)
                                                           .filter(filter)
                                                           .sort(sort)
                                                           .build();
        return orderService.getAllOrders(request);
    }

    @QueryMapping
    public OrderEntity orderByID(@Argument(name = "id") UUID id) {
        return orderService.getOrderById(id);
    }

    @MutationMapping
    public OrderEntity generateOrder(@Argument(name = "customer") UUID customerID) {
        return orderService.generateOrder(customerID);
    }

    @MutationMapping
    public OrderEntity createOrder(@Argument(name = "order") OrderCreationDTO orderCreationDTO) {
        return orderService.createOrder(orderCreationDTO);
    }

    @MutationMapping
    public OrderEntity updateOrderStatus(@Argument(name = "id") UUID id, @Argument(name = "status") OrderStatus orderStatus) {
        return orderService.updateOrderStatus(id, orderStatus);
    }

    @MutationMapping
    public OrderEntity updateOrder(@Argument(name = "id") UUID id, @Argument(name = "order") OrderRequestDTO orderRequestDTO) {
        return orderService.updateOrder(id, orderRequestDTO);
    }

    @MutationMapping
    public String deleteOrder(@Argument(name = "id") UUID id) {
        return orderService.deleteOrder(id).getId().toString();
    }

    @SchemaMapping(typeName = "Order", field = "deliveredTo")
    public CustomerEntity deliveredTo(OrderEntity order) {
        return order.getDeliveredTo() == null
                ? null
                : customerRepository.findById(order.getDeliveredTo()).orElse(null);
    }

    @SchemaMapping(typeName = "Order", field = "deliveredBy")
    public VendorEntity deliveredBy(OrderEntity order) {
        return order.getDeliveredBy() == null
                ? null
                : vendorRepository.findById(order.getDeliveredBy()).orElse(null);
    }

    @SchemaMapping(typeName = "Order", field = "street")
    public StreetEntity street(OrderEntity order) {
        return order.getStreet() == null ? null : streetRepository.findById(order.getStreet()).orElse(null);
    }

    @BatchMapping(typeName = "Order", field = "orderMilks")
    public Map<OrderEntity, List<OrderMilkEntity>> orderMilks(List<OrderEntity> orders) {
        List<UUID> orderIds = orders.stream().map(OrderEntity::getId).toList();
        Map<UUID, List<OrderMilkEntity>> itemsByOrder = orderMilkRepository.findByOrder_IdIn(orderIds)
                                                                           .stream()
                                                                           .collect(Collectors.groupingBy(
                                                                               item -> item.getOrder().getId()
                                                                           ));
        return orders.stream().collect(Collectors.toMap(
            order -> order,
            order -> itemsByOrder.getOrDefault(order.getId(), List.of()),
            (first, second) -> first,
            LinkedHashMap::new
        ));
    }

    @SchemaMapping(typeName = "OrderMilk", field = "milkType")
    public MilkType milkType(OrderMilkEntity orderMilk) {
        return orderMilk.getOrderMilkType();
    }

    @SchemaMapping(typeName = "OrderMilk", field = "deliverySession")
    public DeliverySession deliverySession(OrderMilkEntity orderMilk) {
        return orderMilk.getOrderSession();
    }
}
