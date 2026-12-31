package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.customer.CustomerResponse;
import cargopilot.backend.catalog.domain.model.Customer;
import org.mapstruct.Mapper;

@Mapper
public interface CustomerMapper {
    CustomerResponse toResponse(Customer customer, long tenants);
}
