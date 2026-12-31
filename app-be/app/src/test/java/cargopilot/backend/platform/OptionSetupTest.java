package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The columns of a company and its names of fields (02-design/screen-setup.md). AC numbers: app-document/01-business/tenant-options.md. */
class OptionSetupTest extends CompanyTest {
    private static final String SETTINGS = "/api/settings/MDM_CMP_PTN";
    private static final String OWN = SETTINGS + "/own-columns";
    private static final String COLUMNS = "/api/options/MDM_CMP_PTN/columns";
    private static final String TAX_ID = "/api/options/MDM_CMP_PTN/label.taxId";
    private static final String FILE = "/api/options/file";
    private static final String BACKUPS = "/api/options/backups";
    private static final String WIDE_TAX_ID = "[{\"name\":\"taxId\",\"width\":160,\"hidden\":false},{\"name\":\"email\",\"width\":null,\"hidden\":true}]";
    private static final String NAMES = "{\"en\":\"VAT number\",\"vi\":\"Mã số thuế GTGT\"}";
    private static final String OF_THE_PRODUCT = "code name partnerGroup taxId email status";
    private static final String OF_THE_COMPANY = "taxId160 -email code name partnerGroup status";

    @Autowired
    JdbcClient jdbc;

    private String admin;

    @BeforeEach
    void anAdministrator() throws Exception {
        admin = userWith("acme", "setup-admin", "UTC", "option:read", "option:write", "partner:read");
    }

    @AfterEach
    void asTheProductHasIt() {
        for (String tenant : new String[] {"acme", "globex"}) {
            sql(tenant, "delete from platform.setting_value where login_id is null or login_id like 'setup-%'");
        }
        sql("acme", "delete from platform.option_backup where period < date '2020-01-01'");
    }

    private void sql(String tenant, String statement) {
        TenantContext.call(tenant, () -> jdbc.sql(statement).update());
    }

    /** As it can stand there after a release or a change of the configuration, but is not taken from a call. */
    private void stored(String name, String value) {
        TenantContext.call("acme", () -> jdbc.sql("""
                insert into platform.setting_value (place, name, value, created_by, created_at, updated_by, updated_at)
                values ('MDM_CMP_PTN', ?, ?::jsonb, 'x', now(), 'x', now())""").params(name, value).update());
    }

    private String storedValue(String name) {
        return TenantContext.call("acme", () -> jdbc.sql("select value::text from platform.setting_value where login_id is null and name = ?").param(name).query(String.class).single());
    }

    private static JsonNode json(String text) {
        return JsonMapper.shared().readTree(text);
    }

    private static String value(String value) {
        return "{\"value\":" + value + "}";
    }

    private static String locked(String value) {
        return "{\"value\":" + value + ",\"locked\":true}";
    }

    private static String file(String options) {
        return "{\"format\":1,\"tenant\":\"acme\",\"version\":3,\"sections\":{\"MDM_CMP_PTN\":" + options + "}}";
    }

    private static String confirmed(String file, int version) {
        return "{\"file\":%s,\"version\":%d}".formatted(file, version);
    }

    private long backup(String content) {
        return TenantContext.call("acme", () -> jdbc.sql("""
                insert into platform.option_backup (kind, period, content, created_by, created_at, updated_by, updated_at)
                values ('WEEK', date '2019-12-30', ?::jsonb, 'system', now(), 'system', now()) returning id""").param(content).query(Long.class).single());
    }

    private static String shown(JsonNode columns) {
        var text = new StringBuilder();
        columns.forEach(column -> text.append(column.path("hidden").asBoolean() ? "-" : "").append(column.path("name").asString())
                .append(column.path("width").isNull() ? "" : column.path("width").asString()).append(' '));
        return text.toString().strip();
    }

    private String columnsOf(String token) throws Exception {
        return shown(done("GET", SETTINGS, token, null).path("columns"));
    }

    private JsonNode labels(String token, String language) throws Exception {
        return callAt(port, "GET", SETTINGS, token, null, Map.of("Accept-Language", language)).body().path("data").path("labels");
    }

    private JsonNode option(String name) throws Exception {
        for (var subject : done("GET", "/api/options", admin, null)) {
            if (subject.path("place").asString().equals("MDM_CMP_PTN")) {
                for (var option : subject.path("options")) {
                    if (option.path("name").asString().equals(name)) {
                        return option;
                    }
                }
            }
        }
        throw new AssertionError("no option " + name);
    }

    private JsonNode sections() throws Exception {
        return done("GET", FILE, admin, null).path("sections");
    }

    @Test
    void ac1ToAc3TheColumnsOfTheCompanyReachItsUsersOnly() throws Exception {
        String user = userWith("acme", "setup-user", "UTC", "partner:read");
        String other = userWith("globex", "setup-user", "UTC", "partner:read");
        assertThat(columnsOf(user)).as("AC-2").isEqualTo(OF_THE_PRODUCT);
        assertThat(labels(user, "en").toString()).as("AC-2").isEqualTo("{}");

        done("PUT", COLUMNS, admin, value(WIDE_TAX_ID));
        done("PUT", TAX_ID, admin, value(NAMES));
        var settings = done("GET", SETTINGS, user, null);
        assertThat(shown(settings.path("columns"))).as("AC-3").isEqualTo(OF_THE_COMPANY);
        assertThat(settings.path("ownColumns").asBoolean()).isFalse();
        assertThat(settings.path("columnsLocked").asBoolean()).isFalse();
        assertThat(settings.path("labels").toString()).as("AC-3").isEqualTo("{\"taxId\":\"VAT number\"}");
        assertThat(columnsOf(other)).as("AC-1").isEqualTo(OF_THE_PRODUCT);
        assertThat(labels(other, "en").toString()).as("AC-1").isEqualTo("{}");
        // They are no values of the screen.
        assertThat(settings.path("values").has("columns")).isFalse();
        assertThat(settings.path("values").has("label.taxId")).isFalse();

        done("DELETE", COLUMNS, admin, null);
        done("DELETE", TAX_ID, admin, null);
        done("DELETE", TAX_ID, admin, null);
        assertThat(columnsOf(user)).isEqualTo(OF_THE_PRODUCT);
        assertThat(labels(user, "en").toString()).isEqualTo("{}");
    }

    @Test
    void ac3OwnColumnsGoFirstExceptWhileTheCompanyLocksThem() throws Exception {
        String user = userWith("acme", "setup-own", "UTC", "partner:read");
        done("PUT", OWN, user, "{\"columns\":[{\"name\":\"status\"}]}");
        String own = "status code name partnerGroup taxId email";
        done("PUT", COLUMNS, admin, value(WIDE_TAX_ID));
        assertThat(columnsOf(user)).isEqualTo(own);

        done("PUT", COLUMNS, admin, locked(WIDE_TAX_ID));
        var settings = done("GET", SETTINGS, user, null);
        assertThat(shown(settings.path("columns"))).isEqualTo(OF_THE_COMPANY);
        assertThat(settings.path("columnsLocked").asBoolean()).isTrue();
        assertThat(settings.path("ownColumns").asBoolean()).isFalse();
        refused(409, "settingLocked", "PUT", OWN, user, "{\"columns\":[]}");

        // Without "locked" it is unlocked, and what the user had is there again.
        done("PUT", COLUMNS, admin, value(WIDE_TAX_ID));
        assertThat(columnsOf(user)).isEqualTo(own);
        done("PUT", COLUMNS, admin, locked("[]"));
        assertThat(columnsOf(user)).as("nothing arranged, but locked").isEqualTo(OF_THE_PRODUCT);
        done("DELETE", COLUMNS, admin, null);
        assertThat(columnsOf(user)).as("the lock goes too").isEqualTo(own);
    }

    @Test
    void aNameIsReadInTheLanguageOfTheReaderAndElseItIsOurs() throws Exception {
        done("PUT", TAX_ID, admin, value(NAMES));
        assertThat(labels(admin, "en").toString()).isEqualTo("{\"taxId\":\"VAT number\"}");
        assertThat(labels(admin, "vi").toString()).isEqualTo("{\"taxId\":\"Mã số thuế GTGT\"}");
        done("PUT", TAX_ID, admin, value("{\"vi\":\"  MST  \"}"));
        assertThat(labels(admin, "en").toString()).isEqualTo("{}");
        assertThat(labels(admin, "vi").toString()).as("without blanks around it").isEqualTo("{\"taxId\":\"MST\"}");
        // A field without a column, a column without a field, and one with both.
        for (String field : new String[] {"address", "status", "partnerGroup"}) {
            done("PUT", "/api/options/MDM_CMP_PTN/label." + field, admin, value("{\"en\":\"Ours\"}"));
        }
        assertThat(labels(admin, "en")).isEqualTo(json("{\"partnerGroup\":\"Ours\",\"status\":\"Ours\",\"address\":\"Ours\"}"));
    }

    @Test
    void theOptionsHaveColumnsAndNamesBehindTheOthers() throws Exception {
        assertThat(option("columns").path("value").isNull()).isTrue();
        assertThat(option("columns").path("locked").asBoolean()).isFalse();
        assertThat(shown(option("columns").path("initial"))).isEqualTo(OF_THE_PRODUCT);
        assertThat(option("label.taxId").path("value").isNull()).isTrue();

        done("PUT", COLUMNS, admin, locked(WIDE_TAX_ID));
        done("PUT", TAX_ID, admin, value("{\"en\":\"VAT number\"}"));
        var columns = option("columns");
        assertThat(columns.path("type").asString()).isEqualTo("columns");
        assertThat(columns.path("label").asString()).isEqualTo("Columns");
        assertThat(shown(columns.path("value"))).as("filled up").isEqualTo(OF_THE_COMPANY);
        assertThat(columns.path("value").get(0)).isEqualTo(json("{\"name\":\"taxId\",\"width\":160,\"hidden\":false}"));
        assertThat(columns.path("locked").asBoolean()).isTrue();
        assertThat(columns.path("columns").get(0)).isEqualTo(json("{\"name\":\"code\",\"label\":\"Code\",\"fixed\":true}"));
        assertThat(columns.path("columns").get(3)).isEqualTo(json("{\"name\":\"taxId\",\"label\":\"VAT number (Tax ID)\",\"fixed\":false}"));

        var name = option("label.taxId");
        assertThat(name.path("type").asString()).isEqualTo("label");
        assertThat(name.path("label").asString()).isEqualTo("Name of VAT number (Tax ID)");
        assertThat(name.path("max").asInt()).isEqualTo(60);
        assertThat(name.path("initial").path("en").asString()).isEqualTo("Tax ID");
        assertThat(name.path("initial").path("vi").asString()).isEqualTo("Mã số thuế");
        assertThat(name.path("value")).isEqualTo(json("{\"en\":\"VAT number\"}"));
        assertThat(name.has("locked")).isFalse();
        assertThat(name.has("columns")).isFalse();
        assertThat(option("field.taxId.use").path("label").asString()).isEqualTo("VAT number (Tax ID)");

        for (var subject : done("GET", "/api/options", admin, null)) {
            var names = subject.path("options").findValuesAsString("name").stream().filter(one -> one.contains(".") || one.equals("columns")).toList();
            if (subject.path("place").asString().equals("MDM_CMP_PTN")) {
                assertThat(names).containsSubsequence("field.partnerGroup.use", "field.email.use", "columns", "label.code", "label.name", "label.partnerGroup",
                        "label.taxId", "label.email", "label.status", "label.address");
            } else if (!subject.path("place").asString().equals("MDM_LOC_LCN")) {
                assertThat(names).as(subject.path("place").asString()).isEmpty();
            }
        }
    }

    @Test
    void ac4WhoMayOnlyReadIsRefused() throws Exception {
        String reader = userWith("acme", "setup-reader", "UTC", "option:read", "partner:read");
        for (String option : new String[] {COLUMNS, TAX_ID}) {
            refused(403, "forbidden", "PUT", option, reader, value(option.equals(COLUMNS) ? "[]" : NAMES));
            refused(403, "forbidden", "DELETE", option, reader, null);
        }
    }

    @Test
    void ac5AWrongValueIsRefusedAtItsPlaceAndTheOldOneStays() throws Exception {
        done("PUT", COLUMNS, admin, locked(WIDE_TAX_ID));
        done("PUT", TAX_ID, admin, value(NAMES));
        var before = sections();
        Map.of("[{\"name\":\"code\"},{\"name\":\"fax\"}]", "value[1].name",
                "[{\"name\":\"code\"},{\"name\":\"code\"}]", "value[1].name",
                "[{\"name\":\"code\"},{\"name\":\"name\",\"width\":39}]", "value[1].width",
                "[{\"name\":\"name\",\"width\":2001}]", "value[0].width",
                "[{\"name\":\"name\",\"width\":\"100\"}]", "value[0].width",
                "[{\"name\":\"code\",\"hidden\":true}]", "value[0].hidden",
                "[{\"width\":100}]", "value[0].name",
                "[null]", "value[0].name",
                "{}", "value").forEach((wrong, field) -> refusedAt(field, COLUMNS, value(wrong)));
        for (String wrong : new String[] {"{\"en\":\"\"}", "{\"en\":\"  \"}", "{\"en\":\"" + "x".repeat(61) + "\"}", "{\"en\":\"a{b\"}", "{\"en\":\"a}b\"}", "{\"en\":\"a<b\"}",
                "{\"en\":\"a>b\"}", "{\"en\":1}", "{\"en\":null}", "{}", "{\"ko\":\"x\"}", "{\"en\":\"x\",\"ko\":\"x\"}", "\"x\"", "[]"}) {
            refusedAt("value", TAX_ID, value(wrong));
        }
        refusedAt("locked", TAX_ID, locked(NAMES));
        refusedAt("locked", "/api/options/block:list/page-size", locked("20"));
        for (String nothing : new String[] {"MDM_CMP_PTN/label.fax", "MDM_CMP_PTN/label.", "ADM_ORG_USR/columns", "ADM_ORG_USR/label.name", "block:list/columns"}) {
            refused(404, "notFound", "PUT", "/api/options/" + nothing, admin, value("[]"));
            refused(404, "notFound", "DELETE", "/api/options/" + nothing, admin, null);
        }
        assertThat(sections()).isEqualTo(before);
        done("PUT", TAX_ID, admin, value("{\"en\":\"" + "x".repeat(60) + "\"}"));
    }

    private void refusedAt(String field, String path, String body) {
        try {
            var reply = call("PUT", path, admin, body);
            assertThat(reply.status() + " " + reply.body().path("code").asString()).as(body).isEqualTo("400 validation");
            assertThat(reply.body().path("fields").findValuesAsString("name")).as(body).containsExactly(field);
        } catch (Exception e) {
            throw new AssertionError(body, e);
        }
    }

    @Test
    void ac6TheHistoryHasBothValuesAndTheLock() throws Exception {
        String historian = userWith("acme", "setup-history", "UTC", "option:read", "option:write");
        done("PUT", COLUMNS, historian, value(WIDE_TAX_ID));
        done("PUT", COLUMNS, historian, value(WIDE_TAX_ID));
        done("PUT", COLUMNS, historian, locked(WIDE_TAX_ID));
        done("PUT", TAX_ID, historian, value("{\"en\":\"VAT number\"}"));
        done("PUT", TAX_ID, historian, value("{\"en\":\"VAT code\"}"));
        var changes = TenantContext.call("acme", () -> jdbc.sql("""
                select changes::text from common.change_log where entity = 'SettingValue' and record_code = 'MDM_CMP_PTN' and login_id = 'setup-history'
                order by id""").query(String.class).list());
        assertThat(changes).as("the second save changed nothing").hasSize(4);
        assertThat(json(changes.get(1)).path("locked").toString()).contains("false").contains("true");
        assertThat(json(changes.get(1)).has("value")).as("only the lock").isFalse();
        assertThat(changes.get(3)).contains("VAT number").contains("VAT code");
    }

    @Test
    void ac10AFileBringsColumnsLockAndNames() throws Exception {
        done("PUT", COLUMNS, admin, locked(WIDE_TAX_ID));
        done("PUT", TAX_ID, admin, value(NAMES));
        var file = done("GET", FILE, admin, null);
        assertThat(file.path("sections")).isEqualTo(json("{\"MDM_CMP_PTN\":{\"columns\":{\"value\":" + WIDE_TAX_ID + ",\"locked\":true},\"label.taxId\":{\"value\":" + NAMES + "}}}"));
        assertThat(file.toString()).as("left out when it is false").doesNotContain("\"locked\":false");
        done("DELETE", COLUMNS, admin, null);

        var compared = done("POST", FILE + "/differences", admin, file.toString());
        assertThat(compared.path("differences").size()).isEqualTo(1);
        var difference = compared.path("differences").get(0);
        assertThat(difference.path("type").asString()).isEqualTo("columns");
        assertThat(difference.path("now").isNull()).isTrue();
        assertThat(difference.path("then")).isEqualTo(json(WIDE_TAX_ID));
        assertThat(difference.path("nowLocked").asBoolean(true)).isFalse();
        assertThat(difference.path("thenLocked").asBoolean()).isTrue();
        assertThat(difference.path("columns").get(3)).isEqualTo(json("{\"name\":\"taxId\",\"label\":\"VAT number (Tax ID)\",\"fixed\":false}"));
        done("PUT", FILE, admin, confirmed(file.toString(), compared.path("version").asInt()));
        assertThat(sections()).isEqualTo(file.path("sections"));

        // Without "locked", as in a file from before there were locks. Only the lock differs, and that is a difference.
        String unlocked = file("{\"columns\":{\"value\":" + WIDE_TAX_ID + "}}");
        compared = done("POST", FILE + "/differences", admin, unlocked);
        assertThat(compared.path("differences").findValuesAsString("name")).startsWith("columns").contains("label.taxId");
        assertThat(compared.path("differences").get(0).path("nowLocked").asBoolean()).isTrue();
        assertThat(compared.path("differences").get(0).path("thenLocked").asBoolean(true)).isFalse();
        assertThat(compared.path("differences").get(1).has("nowLocked")).as("not of another type").isFalse();
        assertThat(compared.path("differences").get(1).has("columns")).isFalse();
        done("PUT", FILE, admin, confirmed(unlocked, compared.path("version").asInt()));
        assertThat(sections()).isEqualTo(json("{\"MDM_CMP_PTN\":{\"columns\":{\"value\":" + WIDE_TAX_ID + "}}}"));
    }

    @Test
    void ac10WhatAFileHasWrongIsRefusedAtTheOption() throws Exception {
        done("PUT", TAX_ID, admin, value(NAMES));
        var before = sections();
        Map.of("{\"columns\":{\"value\":[{\"name\":\"code\"},{\"name\":\"fax\"},{\"name\":\"phone\"}]}}", "columns",
                "{\"label.taxId\":{\"value\":{\"en\":\"x\",\"ko\":\"x\"}}}", "label.taxId",
                "{\"label.fax\":{\"value\":{\"en\":\"x\"}}}", "label.fax",
                "{\"page-size\":{\"value\":20,\"locked\":true}}", "page-size").forEach((wrong, option) -> {
                    try {
                        var reply = call("POST", FILE + "/differences", admin, file(wrong));
                        assertThat(reply.status()).as(wrong).isEqualTo(400);
                        assertThat(reply.body().path("fields").findValuesAsString("name")).containsExactly("sections.MDM_CMP_PTN." + option);
                    } catch (Exception e) {
                        throw new AssertionError(wrong, e);
                    }
                });
        assertThat(sections()).isEqualTo(before);
    }

    @Test
    void ac9OfABackupOnlyWhatIsGoneIsLeftOutAndNamed() throws Exception {
        done("PUT", "/api/options/MDM_CMP_PTN/label.email", admin, value("{\"en\":\"Mail\"}"));
        long id = backup(file("""
                {"columns":{"value":[{"name":"fax","width":100,"hidden":false},{"name":"taxId","width":160,"hidden":false}],"locked":true},
                 "label.taxId":{"value":{"en":"VAT number","ko":"x"}},"label.email":{"value":{"ko":"x"}},"label.fax":{"value":{"en":"x"}}}"""));
        var compared = done("GET", BACKUPS + "/" + id, admin, null).path("compared");
        assertThat(compared.path("leftOut")).isEqualTo(json("""
                ["MDM_CMP_PTN columns: fax","MDM_CMP_PTN label.email","MDM_CMP_PTN label.fax","MDM_CMP_PTN label.taxId: ko"]"""));
        done("POST", BACKUPS + "/" + id + "/restore", admin, "{\"version\":" + compared.path("version").asInt() + "}");
        assertThat(sections()).isEqualTo(json("""
                {"MDM_CMP_PTN":{"columns":{"value":[{"name":"taxId","width":160,"hidden":false}],"locked":true},
                 "label.email":{"value":{"en":"Mail"}},"label.taxId":{"value":{"en":"VAT number"}}}}"""));
        assertThat(done("GET", SETTINGS, admin, null).path("columnsLocked").asBoolean()).isTrue();
    }

    /** The product lost the column "fax", and the configuration the language Korean. */
    @Test
    void whatIsStoredAndGoneIsIgnoredAndTheRestCounts() throws Exception {
        stored("columns", "[{\"name\":\"fax\"},{\"name\":\"taxId\",\"width\":160,\"hidden\":false}]");
        stored("label.taxId", "{\"en\":\"VAT number\",\"ko\":\"Girok\"}");
        stored("label.email", "{\"ko\":\"Girok\"}");
        assertThat(columnsOf(admin)).isEqualTo("taxId160 code name partnerGroup email status");
        assertThat(shown(option("columns").path("value"))).isEqualTo("taxId160 code name partnerGroup email status");
        assertThat(option("label.taxId").path("value")).isEqualTo(json("{\"en\":\"VAT number\"}"));
        assertThat(option("label.email").path("value").isNull()).isTrue();
        assertThat(labels(admin, "en").toString()).isEqualTo("{\"taxId\":\"VAT number\"}");

        // What is downloaded today can be loaded today, and is no difference.
        var file = done("GET", FILE, admin, null);
        assertThat(file.path("sections")).isEqualTo(json("""
                {"MDM_CMP_PTN":{"columns":{"value":[{"name":"taxId","width":160,"hidden":false}]},"label.taxId":{"value":{"en":"VAT number"}}}}"""));
        assertThat(done("POST", FILE + "/differences", admin, file.toString()).path("differences").size()).isZero();

        done("PUT", TAX_ID, admin, value("{\"vi\":\"MST\"}"));
        assertThat(json(storedValue("label.taxId"))).as("nobody sees Korean, so nobody deletes it").isEqualTo(json("{\"vi\":\"MST\",\"ko\":\"Girok\"}"));
    }

    @Test
    void somethingElseThanColumnsOrNamesHasNoEffect() throws Exception {
        stored("columns", "{\"name\":\"code\"}");
        stored("label.taxId", "\"VAT number\"");
        sql("acme", "update platform.setting_value set locked = true where login_id is null");
        assertThat(columnsOf(admin)).isEqualTo(OF_THE_PRODUCT);
        assertThat(done("GET", SETTINGS, admin, null).path("columnsLocked").asBoolean()).isFalse();
        assertThat(labels(admin, "en").toString()).isEqualTo("{}");
        assertThat(sections().toString()).isEqualTo("{}");
    }
}
