package com.atman.server.OrderModule.Repository;

import com.atman.server.OrderModule.Entity.OrderEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;


@Repository
public interface OrderRepository extends JpaRepository<OrderEntity, UUID> , JpaSpecificationExecutor<OrderEntity> {
    @Modifying
    @Query("""
            UPDATE OrderEntity o
            SET o.street = :streetId, o.deliveredBy = :vendorId
            WHERE o.deliveredTo IN (
                SELECT c.id FROM CustomerEntity c WHERE c.street = :streetId
            )
            """)
    int assignVendorToStreetOrders(@Param("streetId") UUID streetId, @Param("vendorId") UUID vendorId);

    @Modifying
    @Query("UPDATE OrderEntity o SET o.street = null, o.deliveredBy = null WHERE o.street = :streetId")
    int clearStreetFromOrders(@Param("streetId") UUID streetId);

    @Query(value = """
            SELECT COALESCE(SUM(oi.order_quantity * oi.price_per_quantity), 0) AS totalAmount
            FROM orders o
            JOIN order_milk oi ON oi.order_id = o.id
            WHERE o.delivered_to = :customerId
              AND o.order_status IN ('DELIVERED', 'INVOICED')
              AND o.created_at > :lastBilledDate
              AND o.created_at <= :currentDate
            """, nativeQuery = true)
    BigDecimal getTotalAmountForCustomer(@Param("customerId") UUID customerId,
                                         @Param("lastBilledDate") LocalDateTime lastBilledDate,
                                         @Param("currentDate") LocalDateTime currentDate);


    @Query(value = """
            SELECT COALESCE(SUM(oi.order_quantity * oi.price_per_quantity), 0) AS totalAmount
            FROM orders o
            JOIN order_milk oi ON oi.order_id = o.id
            WHERE o.delivered_by = :vendorId
              AND o.order_status IN ('DELIVERED', 'INVOICED')
              AND o.created_at > :lastBilledDate
              AND o.created_at <= :currentDate
            """, nativeQuery = true)
    BigDecimal getTotalAmountForVendor(@Param("vendorId") UUID vendorId,
                                       @Param("lastBilledDate") LocalDateTime lastBilledDate,
                                       @Param("currentDate") LocalDateTime currentDate);
}
