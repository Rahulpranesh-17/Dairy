package com.atman.server.OrderModule.DTO;

import com.atman.server.OrderModule.Enum.DeliverySession;
import com.atman.server.OrderModule.Enum.MilkType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@NoArgsConstructor
@AllArgsConstructor
@Data
public class OrderMilkCreationDTO {
    private MilkType milkType;
    private DeliverySession deliverySession;
    private BigDecimal quantity;
}
