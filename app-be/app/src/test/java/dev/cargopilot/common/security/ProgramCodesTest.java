package dev.cargopilot.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.RunningApplication;
import org.junit.jupiter.api.Test;

/** A program that the access rules name and the catalog lacks could be sold to nobody, so its calls would be refused to all. */
class ProgramCodesTest extends RunningApplication {
    @Test
    void theCatalogSellsEveryProgramOfTheAccessRules() throws Exception {
        var sold = call("GET", "/api/system/programs", systemToken("sysadmin"), null).body().path("data").findValuesAsString("code");
        var named = AccessRules.load().rules().stream().filter(AccessRule::belongsToProgram).map(AccessRule::program).distinct().toList();
        assertThat(named).isNotEmpty();
        assertThat(sold).containsAll(named);
    }
}
