package dev.cargopilot.platform.mapper;

import dev.cargopilot.platform.dto.RoleName;
import dev.cargopilot.platform.dto.UserResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.Office;
import dev.cargopilot.platform.entity.Role;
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
