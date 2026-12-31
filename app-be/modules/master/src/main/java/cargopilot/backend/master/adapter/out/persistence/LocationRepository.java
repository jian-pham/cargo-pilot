package cargopilot.backend.master.adapter.out.persistence;

import cargopilot.backend.master.application.port.out.LocationStore;
import cargopilot.backend.master.domain.model.Location;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface LocationRepository extends JpaRepository<Location, Long>, LocationStore {
    @Override
    @Query("""
            select l from Location l
            where (l.code ilike :pattern escape '\\' or l.name ilike :pattern escape '\\' or l.country in :countries)
              and (:kind = '' or (:kind = 'SEAPORT' and l.seaport = true) or (:kind = 'AIRPORT' and l.airport = true) or (:kind = 'INLAND' and l.inland = true))
              and l.active in :active""")
    Page<Location> search(String pattern, Collection<String> countries, String kind, Collection<Boolean> active, Pageable page);
}
