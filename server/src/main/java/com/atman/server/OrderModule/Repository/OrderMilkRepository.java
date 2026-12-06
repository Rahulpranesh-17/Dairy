package com.atman.server.OrderModule.Repository;

import com.atman.server.OrderModule.Entity.OrderMilkEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface OrderMilkRepository extends JpaRepository<OrderMilkEntity, UUID> , JpaSpecificationExecutor<OrderMilkEntity> {
    List<OrderMilkEntity> findByOrder_IdIn(Collection<UUID> orderIds);
}
