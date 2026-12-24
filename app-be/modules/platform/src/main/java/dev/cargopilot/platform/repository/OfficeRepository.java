package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Office;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OfficeRepository extends JpaRepository<Office, Long> {
    Optional<Office> findByCode(String code);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select o from Office o where o.code ilike :pattern escape '\\' or o.name ilike :pattern escape '\\'")
    Page<Office> search(String pattern, Pageable page);
}
