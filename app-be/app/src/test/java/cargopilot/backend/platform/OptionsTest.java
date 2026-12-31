package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.i18n.Language;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.saving.RuledRecords;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
    @Autowired
    RuledRecords records;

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

    /** A company may only touch fields that the save knows and that the product does not require anyway. */
    @Test
    void everyFieldThatCanBeSetIsKnownToTheSaveAndNamed() throws Exception {
        for (var place : declared.places().entrySet()) {
            for (String name : place.getValue().named()) {
                has(place.getKey() + "." + name);
            }
            for (var field : place.getValue().fields().entrySet()) {
                if (field.getValue().optional()) {
                    var fields = records.of(place.getKey()).orElseThrow();
                    assertThat(fields.find(field.getKey())).as(field.getKey()).isPresent();
                    var type = fields.request().getDeclaredField(field.getKey());
                    assertThat(type.isAnnotationPresent(NotBlank.class) || type.isAnnotationPresent(NotNull.class)).as(field.getKey()).isFalse();
                }
            }
        }
        for (String text : new String[] {"field.use", "field.use.help", "field.initial", "field.initial.help", "columns", "columns.help", "label", "label.help"}) {
            has(text);
        }
    }

    private static String partner(String code, String taxId, int version) {
        return "{\"code\":\"%s\",\"name\":\"x\",\"taxId\":%s,\"active\":true,\"version\":%d}".formatted(code, taxId, version);
    }

    @Test
    void aFieldThatTheCompanyRequiresIsAskedForAtEverySave() throws Exception {
        String admin = userWith("acme", "opt-fields", "UTC", "option:read", "option:write", "partner:read", "partner:write");
        String other = userWith("globex", "opt-fields", "UTC", "partner:read", "partner:write");
        String path = "/api/options/MDM_CMP_PTN/field.taxId.use";
        int old = call("POST", "/api/partners", admin, partner("OPT-OLD", "null", 0)).body().path("data").path("id").asInt();
        assertThat(old).isPositive();

        done("PUT", path, admin, "{\"value\":\"required\"}");
        assertThat(done("GET", "/api/settings/MDM_CMP_PTN", admin, null).path("values").path("field.taxId.use").asString()).isEqualTo("required");
        for (String empty : new String[] {"null", "\"\"", "\"  \""}) {
            var reply = call("POST", "/api/partners", admin, partner("OPT-NEW", empty, 0));
            assertThat(reply.status()).as(empty).isEqualTo(400);
            assertThat(reply.body().path("fields").findValuesAsString("name")).containsExactly("taxId");
        }
        assertThat(call("PUT", "/api/partners/" + old, admin, partner("OPT-OLD", "null", 0)).status()).as("an older record").isEqualTo(400);
        assertThat(call("PUT", "/api/partners/" + old, admin, partner("OPT-OLD", "\"T1\"", 0)).status()).isEqualTo(200);
        assertThat(call("POST", "/api/partners", other, partner("OPT-NEW", "null", 0)).status()).as("AC-1").isEqualTo(201);

        // Hidden is for the form: what a record holds is kept, and a call may leave it out.
        done("PUT", path, admin, "{\"value\":\"hidden\"}");
        assertThat(call("POST", "/api/partners", admin, partner("OPT-NEW", "null", 0)).status()).isEqualTo(201);
        refused(400, "validation", "PUT", path, admin, "{\"value\":\"gone\"}");
        // The product requires the name, so there is nothing to set.
        refused(404, "notFound", "PUT", "/api/options/MDM_CMP_PTN/field.name.use", admin, "{\"value\":\"hidden\"}");
    }

    @Test
    void whatIsOfferedFirstMustBeARealCountryOrTimeZone() throws Exception {
        String admin = userWith("acme", "opt-offers", "UTC", "option:read", "option:write", "location:read");
        done("PUT", "/api/options/MDM_LOC_LCN/field.country.initial", admin, "{\"value\":\"VN\"}");
        done("PUT", "/api/options/MDM_LOC_LCN/field.timeZone.initial", admin, "{\"value\":\"Asia/Ho_Chi_Minh\"}");
        refused(400, "validation", "PUT", "/api/options/MDM_LOC_LCN/field.country.initial", admin, "{\"value\":\"XX\"}");
        refused(400, "validation", "PUT", "/api/options/MDM_LOC_LCN/field.timeZone.initial", admin, "{\"value\":\"Etc/GMT+7\"}");
        var values = done("GET", "/api/settings/MDM_LOC_LCN", admin, null).path("values");
        assertThat(values.path("field.country.initial").asString()).isEqualTo("VN");
        assertThat(values.path("field.timeZone.initial").asString()).isEqualTo("Asia/Ho_Chi_Minh");
        for (var subject : done("GET", "/api/options", admin, null)) {
            if (subject.path("place").asString().equals("MDM_LOC_LCN")) {
                var country = subject.path("options").path(0);
                assertThat(country.path("label").asString()).isEqualTo("Country, offered first");
                assertThat(country.path("type").asString()).isEqualTo("country");
                assertThat(country.path("initial").asString()).isEmpty();
                return;
            }
        }
        throw new AssertionError("no options of locations");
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
