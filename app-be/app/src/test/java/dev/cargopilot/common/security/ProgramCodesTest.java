package dev.cargopilot.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.RunningApplication;
import dev.cargopilot.common.tenancy.TenantContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** A program that the access rules name and the catalog lacks could be sold to nobody, so its calls would be refused to all. */
class ProgramCodesTest extends RunningApplication {
    @Autowired
    JdbcClient jdbc;

    @Test
    void theCatalogSellsEveryProgramOfTheAccessRules() throws Exception {
        var sold = call("GET", "/api/system/programs", systemToken("sysadmin"), null).body().path("data").findValuesAsString("code");
        var named = AccessRules.load().rules().stream().filter(AccessRule::belongsToProgram).map(AccessRule::program).distinct().toList();
        assertThat(named).isNotEmpty();
        assertThat(sold).containsAll(named);
    }

    /** A right without a control could be given to nobody. */
    @Test
    void everyRightOfTheAccessRulesAndOfTheMenuIsAControl() {
        var controls = TenantContext.call("acme", () -> jdbc.sql("select code from platform.program_control").query(String.class).list());
        var named = AccessRules.load().rules().stream().flatMap(rule -> rule.access().stream()).filter(access -> access.contains(":")).distinct().toList();
        assertThat(named).isNotEmpty();
        assertThat(controls).containsAll(named)
                .containsAll(TenantContext.call("acme", () -> jdbc.sql("select permission from platform.program").query(String.class).list()));
    }
}
