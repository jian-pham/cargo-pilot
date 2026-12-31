package cargopilot.backend.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.ArrayList;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;

/** A program that the access rules name and the catalog lacks could be sold to nobody, so its calls would be refused to all. */
class ProgramCodesTest extends RunningApplication {
    @Autowired
    JdbcClient jdbc;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    @Test
    void theCatalogSellsEveryProgramOfTheAccessRules() throws Exception {
        var sold = new ArrayList<String>();
        call("GET", "/api/system/programs", systemToken("sysadmin"), null).body().path("data").forEach(program -> {
            if (!program.path("reserved").asBoolean()) {
                sold.add(program.path("code").asString());
            }
        });
        var named = AccessRules.load().rules().stream().filter(AccessRule::belongsToProgram).map(AccessRule::program).distinct().toList();
        assertThat(named).isNotEmpty();
        assertThat(sold).containsAll(named);
    }

    /** The two lists are written by different migrations. The application compares the codes when it starts, but no names. */
    @Test
    void theCatalogAndTheCompaniesNameProgramsAndButtonsAlike() {
        String buttons = "select program_code || '|' || code || '|' || name || '|' || names || '|' || sort_order from %s.program_control where program_code is not null";
        String programs = "select code || '|' || name || '|' || names from %s.program";
        var sold = JdbcClient.create(catalog);
        for (String list : new String[] {buttons, programs}) {
            var theirs = TenantContext.call("acme", () -> jdbc.sql(list.formatted("platform") + (list.equals(programs) ? " where permission is not null" : "")).query(String.class).list());
            assertThat(sold.sql(list.formatted("catalog")).query(String.class).list()).containsExactlyInAnyOrderElementsOf(theirs);
        }
    }

    /** A right without a control could be given to nobody. */
    @Test
    void everyRightOfTheAccessRulesAndOfTheMenuIsAControl() {
        var controls = TenantContext.call("acme", () -> jdbc.sql("select code from platform.program_control").query(String.class).list());
        var named = AccessRules.load().rules().stream().flatMap(rule -> rule.access().stream()).filter(access -> access.contains(":")).distinct().toList();
        assertThat(named).isNotEmpty();
        assertThat(controls).containsAll(named)
                .containsAll(TenantContext.call("acme", () -> jdbc.sql("select permission from platform.program where permission is not null").query(String.class).list()));
    }

    /** ADR 0025, point 5. The form of the code is checked by the database. */
    @Test
    void theCodeOfEachScreenNamesItsAreaAndGroup() {
        var places = TenantContext.call("acme", () -> jdbc.sql("""
                select p.code || ' ' || a.code || '_' || g.code from platform.program p
                join platform.menu_group g on g.id = p.menu_group_id join platform.menu_area a on a.id = g.menu_area_id""").query(String.class).list());
        assertThat(places).hasSizeGreaterThan(200).allSatisfy(place -> assertThat(place.split(" ")[0]).startsWith(place.split(" ")[1] + "_"));
    }
}
