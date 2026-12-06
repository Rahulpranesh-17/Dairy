package com.atman.server.VendorModule.Resolver;

import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.DTO.MapDTO;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.VendorModule.Entity.StreetEntity;
import com.atman.server.VendorModule.Service.Impl.StreetService;
import com.atman.server.VendorModule.Entity.VendorEntity;
import com.atman.server.VendorModule.Service.Impl.VendorService;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import java.util.List;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class StreetResolver {

    private final StreetService streetService;
    private final VendorService vendorService;

    @QueryMapping
    public ConnectionResponseDTO<StreetEntity> streets(@Argument Integer first, @Argument String after, @Argument Integer last, @Argument String before, @Argument MapDTO search, @Argument List<MapDTO> filter, @Argument List<MapDTO> sort) {
        ConnectionRequestDTO request = ConnectionRequestDTO.builder()
                                                           .after(after)
                                                           .before(before)
                                                           .first(first)
                                                           .last(last)
                                                           .search(search)
                                                           .filter(filter)
                                                           .sort(sort)
                                                           .build();
        return streetService.getAllStreets(request);
    }

    @QueryMapping
    public StreetEntity streetByID(@Argument(name = "id") UUID id) {
        return streetService.getStreetById(id);
    }

    @MutationMapping
    public StreetEntity saveStreet(@Argument(name = "streetName") String streetName) {
        return streetService.saveStreet(streetName);
    }

    @MutationMapping
    public StreetEntity saveStreetWithAssignments(
            @Argument(name = "id") UUID id,
            @Argument(name = "streetName") String streetName,
            @Argument(name = "vendorId") UUID vendorId,
            @Argument(name = "customerIds") List<UUID> customerIds
    ) {
        return streetService.saveStreetWithAssignments(id, streetName, vendorId, customerIds);
    }

    @MutationMapping
    public StreetEntity updateStreet(@Argument(name = "id") UUID id, @Argument(name = "streetName") String streetName) {
        return streetService.updateStreetName(id, streetName);
    }

    @MutationMapping
    public String deleteStreet(@Argument(name = "id") UUID id) {
        return streetService.deleteStreetById(id).getId().toString();
    }

    @MutationMapping
    public Boolean assignVendorForStreet(@Argument(name = "vendorId") UUID vendorId, @Argument(name = "streets") List<UUID> streetIds) {
        return streetService.assignVendorForStreets(vendorId, streetIds);
    }

    @SchemaMapping(typeName = "Street", field = "vendor")
    public VendorEntity vendor(StreetEntity street) {
        return street.getVendor() == null ? null : vendorService.getVendorById(street.getVendor());
    }

    @SchemaMapping(typeName = "Street", field = "customers")
    public List<CustomerEntity> customers(StreetEntity street) {
        return streetService.getCustomersByStreet(street.getId());
    }
}
