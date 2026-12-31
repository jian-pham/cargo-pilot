package cargopilot.backend.master.config;

import cargopilot.backend.common.tenancy.ModuleSchema;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Shared reference data. Trade partners and locations today; currencies and charge codes belong here too. */
@Configuration
class MasterModule {
    @Bean
    ModuleSchema masterSchema() {
        return new ModuleSchema("master");
    }
}
