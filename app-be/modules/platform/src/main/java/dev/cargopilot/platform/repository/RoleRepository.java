package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Role;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RoleRepository extends JpaRepository<Role, Long> {
    @Query("select p from Role r join r.permissions p where r.code = :code order by p")
    List<String> findPermissions(String code);
}
