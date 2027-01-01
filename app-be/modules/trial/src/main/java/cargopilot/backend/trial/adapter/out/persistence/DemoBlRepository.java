package cargopilot.backend.trial.adapter.out.persistence;

import cargopilot.backend.trial.application.port.out.DemoBlStore;
import cargopilot.backend.trial.domain.model.DemoBl;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface DemoBlRepository extends JpaRepository<DemoBl, Long>, DemoBlStore {
    @Override
    @Query("select b from DemoBl b where b.number ilike :pattern escape '\\' or b.masterNumber ilike :pattern escape '\\' or b.customer ilike :pattern escape '\\'")
    Page<DemoBl> search(String pattern, Pageable page);

    @Override
    @Query(value = "select nextval('trial.demo_bl_number')", nativeQuery = true)
    long nextNumber();
}
