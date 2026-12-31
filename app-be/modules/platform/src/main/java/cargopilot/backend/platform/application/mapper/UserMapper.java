package cargopilot.backend.platform.application.mapper;

import cargopilot.backend.platform.application.dto.role.RoleName;
import cargopilot.backend.platform.application.dto.user.UserResponse;
import cargopilot.backend.platform.domain.model.AppUser;
import cargopilot.backend.platform.domain.model.Office;
import cargopilot.backend.platform.domain.model.Role;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(uses = ContextMapper.class)
public interface UserMapper {
    @Mapping(target = "id", source = "user.id")
    @Mapping(target = "version", source = "user.version")
    @Mapping(target = "active", source = "user.active")
    @Mapping(target = "office", source = "office")
    UserResponse toResponse(AppUser user, Office office);

    RoleName toName(Role role);

    default List<RoleName> toNames(Collection<Role> roles) {
        return roles.stream().sorted(Comparator.comparing(Role::getCode)).map(this::toName).toList();
    }
}
