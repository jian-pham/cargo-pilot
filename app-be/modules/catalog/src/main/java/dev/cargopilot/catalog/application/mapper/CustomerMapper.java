package dev.cargopilot.catalog.application.mapper;

import dev.cargopilot.catalog.application.dto.customer.CustomerResponse;
import dev.cargopilot.catalog.domain.model.Customer;
import org.mapstruct.Mapper;

@Mapper
public interface CustomerMapper {
    CustomerResponse toResponse(Customer customer, long tenants);
}
