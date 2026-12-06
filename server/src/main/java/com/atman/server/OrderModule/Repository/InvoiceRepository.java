package com.atman.server.OrderModule.Repository;

import com.atman.server.Admin.Enum.UserRole;
import com.atman.server.OrderModule.Entity.InvoiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;


@Repository
public interface InvoiceRepository extends JpaRepository<InvoiceEntity, UUID>, JpaSpecificationExecutor<InvoiceEntity> {
    Optional<InvoiceEntity> findFirstByUserIdAndUserRoleOrderByToDateDescCreatedAtDesc(UUID userId, UserRole userRole);
}
