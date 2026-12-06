package com.atman.server.OrderModule.DTO;

import com.atman.server.OrderModule.Enum.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@NoArgsConstructor
@AllArgsConstructor
@Data
public class OrderCreationDTO {
    private UUID deliveredTo;
    private UUID deliveredBy;
    private UUID street;
    private OrderStatus orderStatus;
    private List<OrderMilkCreationDTO> orderMilks;
}
