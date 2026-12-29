package dev.cargopilot.trial.adapter.out.persistence;

import dev.cargopilot.trial.application.port.out.DemoTaskStore;
import dev.cargopilot.trial.domain.model.DemoTask;
import org.springframework.data.jpa.repository.JpaRepository;

interface DemoTaskRepository extends JpaRepository<DemoTask, Long>, DemoTaskStore {}
