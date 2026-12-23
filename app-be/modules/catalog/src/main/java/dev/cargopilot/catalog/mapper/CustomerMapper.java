package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.CustomerResponse;
import dev.cargopilot.catalog.entity.Customer;
import org.mapstruct.Mapper;

@Mapper
public interface CustomerMapper {
    CustomerResponse toResponse(Customer customer, long tenants);
}
