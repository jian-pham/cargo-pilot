package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Role;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface RoleRepository extends JpaRepository<Role, Long> {
    List<Role> findByCodeIn(Collection<String> codes);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select r from Role r where r.code ilike :pattern escape '\\' or r.name ilike :pattern escape '\\'")
    Page<Role> search(String pattern, Pageable page);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Role r where r.code = :code")
    Optional<Role> findForUpdate(String code);
}
