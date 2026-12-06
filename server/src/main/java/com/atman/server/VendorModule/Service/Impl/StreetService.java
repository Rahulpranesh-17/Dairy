package com.atman.server.VendorModule.Service.Impl;


import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.VendorModule.Entity.StreetEntity;

import java.util.List;
import java.util.UUID;

public interface StreetService {

    StreetEntity saveStreet(String StreetName);

    StreetEntity saveStreetWithAssignments(UUID id, String streetName, UUID vendorId, List<UUID> customerIds);

    StreetEntity getStreetById(UUID id);

    StreetEntity deleteStreetById(UUID id);

    StreetEntity updateStreetName(UUID id, String streetName);

    ConnectionResponseDTO<StreetEntity> getAllStreets(ConnectionRequestDTO connectionRequestDTO);

    Boolean assignVendorForStreets(UUID vendorId, List<UUID> streets);

    List<CustomerEntity> getCustomersByStreet(UUID streetId);

    List<StreetEntity> getStreetsByVendor(UUID vendorId);

}
