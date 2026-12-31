package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.model.Role;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface RoleRepository extends JpaRepository<Role, Long>, RoleStore {
    @Override
    List<Role> findByCodeIn(Collection<String> codes);

    @Override
    @Query("select r from Role r where r.code ilike :pattern escape '\\' or r.name ilike :pattern escape '\\'")
    Page<Role> search(String pattern, Pageable page);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Role r where r.code = :code")
    Optional<Role> findForUpdate(String code);
}
