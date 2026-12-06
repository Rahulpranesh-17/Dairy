package com.atman.server.CustomerModule.Repository;

import com.atman.server.CustomerModule.Entity.SubscriptionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface SubscriptionRepository extends JpaRepository<SubscriptionEntity, UUID>, JpaSpecificationExecutor<SubscriptionEntity> {

    @Modifying
    @Query("DELETE FROM SubscriptionEntity s WHERE s.id = :id")
    int deleteSubscriptionById(@Param("id") UUID id);

}
