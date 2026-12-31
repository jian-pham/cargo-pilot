package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.OfficeStore;
import cargopilot.backend.platform.domain.model.Office;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface OfficeRepository extends JpaRepository<Office, Long>, OfficeStore {
    @Override
    Optional<Office> findByCode(String code);

    @Override
    @Query("select o from Office o where o.code ilike :pattern escape '\\' or o.name ilike :pattern escape '\\'")
    Page<Office> search(String pattern, Pageable page);
}
