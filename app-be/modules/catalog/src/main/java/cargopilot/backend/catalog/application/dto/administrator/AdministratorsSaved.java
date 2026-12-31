package cargopilot.backend.catalog.application.dto.administrator;

import java.util.List;

/** In the order given. Each added one comes with the link to choose a password, which no other answer ever has. */
public record AdministratorsSaved(List<AdministratorCreated> added, List<AdministratorResponse> changed) {}
