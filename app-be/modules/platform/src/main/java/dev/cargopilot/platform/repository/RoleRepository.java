package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Role;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface RoleRepository extends JpaRepository<Role, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Role r where r.code = :code")
    Optional<Role> findForUpdate(String code);

    @Query("select p from Role r join r.permissions p where r.code = :code order by p")
    List<String> findPermissions(String code);
}
