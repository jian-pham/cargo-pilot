package dev.cargopilot.master.config;

import dev.cargopilot.common.tenancy.ModuleSchema;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Shared reference data. Trade partners today; ports, currencies and charge codes belong here too. */
@Configuration
class MasterModule {
    @Bean
    ModuleSchema masterSchema() {
        return new ModuleSchema("master");
    }
}
