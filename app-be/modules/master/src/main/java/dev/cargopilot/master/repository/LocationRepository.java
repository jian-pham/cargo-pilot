package dev.cargopilot.master.repository;

import dev.cargopilot.master.entity.Location;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LocationRepository extends JpaRepository<Location, Long> {
    /**
     * {@code pattern} comes from PageQuery.like(), which escapes with a backslash.
     *
     * @param countries found by their name, which the database does not know
     * @param kind the name of a LocationKind, or empty for all
     * @param active the states that are wanted
     */
    @Query("""
            select l from Location l
            where (l.code ilike :pattern escape '\\' or l.name ilike :pattern escape '\\' or l.country in :countries)
              and (:kind = '' or (:kind = 'SEAPORT' and l.seaport = true) or (:kind = 'AIRPORT' and l.airport = true) or (:kind = 'INLAND' and l.inland = true))
              and l.active in :active""")
    Page<Location> search(String pattern, Collection<String> countries, String kind, Collection<Boolean> active, Pageable page);
}
