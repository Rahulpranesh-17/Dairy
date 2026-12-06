package com.atman.server.VendorModule.Service;

import com.atman.server.Specification.ConnectionResponseBuilder;
import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.SpecificationBuilder;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Repository.CustomerRepository;
import com.atman.server.OrderModule.Repository.OrderRepository;
import com.atman.server.VendorModule.Entity.StreetEntity;
import com.atman.server.VendorModule.Repository.VendorRepository;
import com.atman.server.VendorModule.Repository.StreetRepository;
import com.atman.server.VendorModule.Service.Impl.StreetService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class StreetServiceImpl implements StreetService {

    private final StreetRepository streetRepository;
    private final CustomerRepository customerRepository;
    private final VendorRepository vendorRepository;
    private final OrderRepository orderRepository;
    private final SpecificationBuilder<StreetEntity> specificationBuilder;
    private final ConnectionResponseBuilder connectionResponseBuilder;

    @Override
    public StreetEntity saveStreet(String StreetName) {
        StreetEntity streetEntity = new StreetEntity();
        streetEntity.setStreetName(StreetName.trim());
        return streetRepository.save(streetEntity);
    }

    @Override
    public StreetEntity saveStreetWithAssignments(UUID id, String streetName, UUID vendorId, List<UUID> customerIds) {
        if (streetName == null || streetName.isBlank()) {
            throw new IllegalArgumentException("Street name is required");
        }

        StreetEntity street = id == null
                ? new StreetEntity()
                : getStreetById(id);
        street.setStreetName(streetName.trim());
        street.setVendor(validateVendor(vendorId));
        street = streetRepository.save(street);

        assignCustomers(street.getId(), customerIds);
        orderRepository.assignVendorToStreetOrders(street.getId(), vendorId);
        return street;
    }

    @Override
    public StreetEntity getStreetById(UUID id) {
        return streetRepository.findById(id)
                               .orElseThrow(() -> new EntityNotFoundException("Street not found" + id));
    }

    @Override
    public StreetEntity deleteStreetById(UUID id) {
        StreetEntity streetById = getStreetById(id);
        customerRepository.clearCustomersFromStreet(id);
        orderRepository.clearStreetFromOrders(id);
        streetRepository.delete(streetById);
        return streetById;
    }

    @Override
    public StreetEntity updateStreetName(UUID id, String streetName) {
        StreetEntity streetById = getStreetById(id);
        streetById.setStreetName(streetName);
        return streetRepository.save(streetById);
    }

    @Override
    public ConnectionResponseDTO<StreetEntity> getAllStreets(ConnectionRequestDTO connectionRequestDTO) {
        return connectionResponseBuilder.build(streetRepository, specificationBuilder, connectionRequestDTO);
    }

    @Override
    public Boolean assignVendorForStreets(UUID vendorId, List<UUID> streets) {
        validateVendor(vendorId);
        for (UUID streetId : streets) {
            StreetEntity street = getStreetById(streetId);
            street.setVendor(vendorId);
            streetRepository.save(street);
            orderRepository.assignVendorToStreetOrders(streetId, vendorId);
        }
        return true;
    }

    @Override
    public List<CustomerEntity> getCustomersByStreet(UUID streetId) {
        return customerRepository.findAllByStreet(streetId);
    }

    @Override
    public List<StreetEntity> getStreetsByVendor(UUID vendorId) {
        return List.copyOf(streetRepository.findAllByVendor(vendorId));
    }

    private UUID validateVendor(UUID vendorId) {
        if (vendorId != null && !vendorRepository.existsById(vendorId)) {
            throw new EntityNotFoundException("Vendor not found: " + vendorId);
        }
        return vendorId;
    }

    private void assignCustomers(UUID streetId, List<UUID> customerIds) {
        List<UUID> requestedIds = customerIds == null ? List.of() : customerIds;
        Set<UUID> uniqueIds = Set.copyOf(requestedIds);
        if (uniqueIds.size() != requestedIds.size()) {
            throw new IllegalArgumentException("A customer can only be assigned once to a street");
        }
        if (!uniqueIds.isEmpty() && customerRepository.findAllById(uniqueIds).size() != uniqueIds.size()) {
            throw new EntityNotFoundException("One or more customers were not found");
        }

        customerRepository.clearCustomersFromStreet(streetId);
        if (!uniqueIds.isEmpty()) {
            customerRepository.assignCustomersToStreet(streetId, uniqueIds);
        }
    }
}