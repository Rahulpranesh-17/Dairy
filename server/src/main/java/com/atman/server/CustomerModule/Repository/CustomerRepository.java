package com.atman.server.CustomerModule.Repository;

import com.atman.server.Admin.Enum.AccountStatus;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerRepository extends JpaRepository<CustomerEntity, UUID>, JpaSpecificationExecutor<CustomerEntity> {

    Optional<CustomerEntity> findByContactNumber(String contactNumber);

    List<CustomerEntity> findAllByStreet(UUID streetId);

    @Modifying
    @Query("UPDATE CustomerEntity c SET c.street = :streetId WHERE c.id IN :customerIds")
    int assignCustomersToStreet(@Param("streetId") UUID streetId, @Param("customerIds") Collection<UUID> customerIds);

    @Modifying
    @Query("UPDATE CustomerEntity c SET c.street = null WHERE c.street = :streetId")
    int clearCustomersFromStreet(@Param("streetId") UUID streetId);

    @Modifying
    @Query("""
                UPDATE CustomerEntity c 
                SET c.accountStatus = :accountStatus 
                WHERE c.contactNumber = :contactNumber
            """)
    void updateStatusByContactNumber(@Param("contactNumber") String contactNumber, @Param("accountStatus") AccountStatus accountStatus);

}
