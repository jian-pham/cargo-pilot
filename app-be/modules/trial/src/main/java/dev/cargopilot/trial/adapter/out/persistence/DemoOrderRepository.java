package dev.cargopilot.trial.adapter.out.persistence;

import dev.cargopilot.trial.application.port.out.DemoOrderStore;
import dev.cargopilot.trial.domain.model.DemoOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface DemoOrderRepository extends JpaRepository<DemoOrder, Long>, DemoOrderStore {
    @Override
    @Query("select o from DemoOrder o where o.number ilike :pattern escape '\\' or o.customer ilike :pattern escape '\\'")
    Page<DemoOrder> search(String pattern, Pageable page);

    @Override
    @Query(value = "select nextval('trial.demo_order_number')", nativeQuery = true)
    long nextNumber();
}
