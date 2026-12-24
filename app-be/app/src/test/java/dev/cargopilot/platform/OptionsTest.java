package dev.cargopilot.platform;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.config.SettingDeclarations;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.MessageSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** What a company sets for all its users. AC numbers: app-document/01-business/tenant-options.md. */
class OptionsTest extends CompanyTest {
    private static final String ALL_LISTS = "/api/options/block:list/page-size";
    private static final String ON_PARTNERS = "/api/options/MDM_CMP_PTN/page-size";

    @Autowired
    JdbcClient jdbc;
    @Autowired
    SettingDeclarations declared;
    @Autowired
    MessageSource texts;
    @Autowired
    Languages languages;

    @AfterEach
    void asTheProductHasIt() {
        for (String tenant : new String[] {"acme", "globex"}) {
            TenantContext.call(tenant, () -> jdbc.sql("delete from platform.setting_value where login_id is null").update());
        }
    }

    private int rows(String token, String list) throws Exception {
        var reply = call("GET", list, token, null);
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("meta").path("size").asInt();
    }

    private JsonNode pageSize(String token) throws Exception {
        return done("GET", "/api/options", token, null).path(0).path("options").path(0);
    }

    private static JsonNode partners(JsonNode option) {
        for (var screen : option.path("screens")) {
            if (screen.path("code").asString().equals("MDM_CMP_PTN")) {
                return screen;
            }
        }
        throw new AssertionError("no partners in " + option);
    }

    @Test
    void ac1ToAc3AndAc11AndAc12ACompanySetsAllListsAndOneOfThem() throws Exception {
        String admin = userWith("acme", "opt-admin", "UTC", "option:read", "option:write");
        String user = userWith("acme", "opt-user", "UTC", "partner:read", "office:read");
        String other = userWith("globex", "opt-other", "UTC", "partner:read", "option:read");
        assertThat(rows(user, "/api/partners")).as("AC-2").isEqualTo(50);
        assertThat(pageSize(admin).path("value").isNull()).isTrue();

        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        assertThat(rows(user, "/api/partners")).as("AC-3, without signing in again").isEqualTo(20);
        assertThat(rows(user, "/api/offices")).isEqualTo(20);
        assertThat(rows(user, "/api/partners?size=7")).as("a caller that says how many").isEqualTo(7);

        done("PUT", ON_PARTNERS, admin, "{\"value\":100}");
        assertThat(rows(user, "/api/partners")).as("AC-11").isEqualTo(100);
        done("PUT", ALL_LISTS, admin, "{\"value\":200}");
        assertThat(rows(user, "/api/partners")).as("AC-12").isEqualTo(100);
        assertThat(rows(user, "/api/offices")).as("AC-12").isEqualTo(200);

        var shown = pageSize(admin);
        assertThat(shown.path("value").asInt()).isEqualTo(200);
        assertThat(shown.path("initial").asInt()).isEqualTo(50);
        assertThat(partners(shown).path("value").asInt()).isEqualTo(100);
        assertThat(rows(other, "/api/partners")).as("AC-1").isEqualTo(50);
        assertThat(pageSize(other).path("value").isNull()).as("AC-1").isTrue();

        done("DELETE", ON_PARTNERS, admin, null);
        assertThat(rows(user, "/api/partners")).isEqualTo(200);
        done("DELETE", ALL_LISTS, admin, null);
        done("DELETE", ALL_LISTS, admin, null);
        assertThat(rows(user, "/api/partners")).isEqualTo(50);
    }

    @Test
    void ac4WhoMayNotChangeOptionsIsRefused() throws Exception {
        String reader = userWith("acme", "opt-reader", "UTC", "option:read");
        done("GET", "/api/options", reader, null);
        refused(403, "forbidden", "PUT", ALL_LISTS, reader, "{\"value\":20}");
        refused(403, "forbidden", "DELETE", ALL_LISTS, reader, null);
        refused(403, "forbidden", "GET", "/api/options", userWith("acme", "opt-none", "UTC", "partner:read"), null);
    }

    @Test
    void ac5AWrongValueIsRefusedAndTheOldOneStays() throws Exception {
        String admin = userWith("acme", "opt-admin", "UTC", "option:read", "option:write");
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        for (String wrong : new String[] {"{\"value\":30}", "{\"value\":\"20\"}", "{\"value\":null}", "{}"}) {
            refused(400, "validation", "PUT", ALL_LISTS, admin, wrong);
        }
        assertThat(pageSize(admin).path("value").asInt()).isEqualTo(20);
        for (String nothing : new String[] {"block:list/salary", "block:nothing/page-size", "ADM_SYS_OPT/page-size", "GENERAL/page-size"}) {
            refused(404, "notFound", "PUT", "/api/options/" + nothing, admin, "{\"value\":20}");
            refused(404, "notFound", "DELETE", "/api/options/" + nothing, admin, null);
        }
    }

    @Test
    void ac6TheHistoryHasEachChangeWithBothValues() throws Exception {
        String admin = userWith("acme", "opt-history", "UTC", "option:read", "option:write");
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        done("PUT", ALL_LISTS, admin, "{\"value\":100}");
        done("DELETE", ALL_LISTS, admin, null);
        var changes = TenantContext.call("acme", () -> jdbc.sql("""
                select action || ' ' || coalesce(changes ->> 'value', '') from common.change_log
                where entity = 'SettingValue' and record_code = 'block:list' and login_id = 'opt-history' order by id""").query(String.class).list());
        assertThat(changes).as(changes.toString()).hasSize(3);
        assertThat(changes.get(1)).contains("20").contains("100");
    }

    /** One that nobody named cannot be shown, and one that nobody reads would be set without any effect. */
    @Test
    void everyOptionHasItsTextsAndIsReadSomewhere() throws IOException {
        var names = new HashSet<String>();
        declared.blocks().forEach((block, settings) -> {
            names.addAll(settings.keySet());
            has("block." + block);
        });
        declared.places().values().forEach(place -> names.addAll(place.values().keySet()));
        declared.popups().values().forEach(popup -> names.addAll(popup.values().keySet()));
        assertThat(names).contains("page-size");
        var code = new StringBuilder();
        for (String root : new String[] {"../common/src/main/java", "../modules"}) {
            try (var files = Files.walk(Path.of(root))) {
                for (Path file : files.filter(file -> file.toString().endsWith(".java")).toList()) {
                    code.append(Files.readString(file));
                }
            }
        }
        for (String name : names) {
            has(name);
            has(name + ".help");
            assertThat(code).as("nothing reads " + name).contains("\"" + name + "\"");
        }
    }

    private void has(String text) {
        for (Language language : languages.supported()) {
            assertThat(texts.getMessage("setting." + text, null, language.locale())).as(text).isNotBlank();
        }
    }

    @Test
    void aScreenIsCalledAsTheCompanyCallsIt() throws Exception {
        String admin = userWith("acme", "opt-names", "UTC", "option:read", "menu:read", "menu:write");
        done("PUT", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, "{\"name\":\"Customers\"}");
        try {
            assertThat(partners(pageSize(admin)).path("name").asString()).isEqualTo("Customers");
        } finally {
            done("DELETE", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, null);
        }
        assertThat(partners(pageSize(admin)).path("name").asString()).isEqualTo("Trade partners");
    }
}
