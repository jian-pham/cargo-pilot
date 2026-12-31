package cargopilot.backend.trial.adapter.out.persistence;

import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.domain.model.DemoTask;
import org.springframework.data.jpa.repository.JpaRepository;

interface DemoTaskRepository extends JpaRepository<DemoTask, Long>, DemoTaskStore {}
