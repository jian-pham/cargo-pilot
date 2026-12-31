package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The configuration file and restoring a backup. AC numbers: app-document/01-business/tenant-options.md. */
class OptionFileTest extends CompanyTest {
    private static final String ALL_LISTS = "/api/options/block:list/page-size";
    private static final String ON_PARTNERS = "/api/options/MDM_CMP_PTN/page-size";
    private static final String FILE = "/api/options/file";
    private static final String BACKUPS = "/api/options/backups";

    @Autowired
    JdbcClient jdbc;

    private String admin;

    @BeforeEach
    void anAdministrator() throws Exception {
        admin = userWith("acme", "file-admin", "UTC", "option:read", "option:write");
    }

    @AfterEach
    void asTheProductHasIt() {
        for (String tenant : new String[] {"acme", "globex"}) {
            sql(tenant, "delete from platform.setting_value where login_id is null");
        }
        sql("acme", "delete from platform.option_backup where period < date '2020-01-01'");
    }

    private void sql(String tenant, String statement) {
        TenantContext.call(tenant, () -> jdbc.sql(statement).update());
    }

    private static String file(String tenant, String sections) {
        return "{\"format\":1,\"tenant\":\"%s\",\"version\":3,\"sections\":%s}".formatted(tenant, sections);
    }

    private static String confirmed(String file, int version) {
        return "{\"file\":%s,\"version\":%d}".formatted(file, version);
    }

    private JsonNode sections() throws Exception {
        return done("GET", FILE, admin, null).path("sections");
    }

    private int version() throws Exception {
        return done("GET", FILE, admin, null).path("version").asInt();
    }

    private long backup(String content) {
        return TenantContext.call("acme", () -> jdbc.sql("""
                insert into platform.option_backup (kind, period, content, created_by, created_at, updated_by, updated_at)
                values ('WEEK', date '2019-12-30', ?::jsonb, 'system', now(), 'system', now()) returning id""").param(content).query(Long.class).single());
    }

    @Test
    void ac1AndAc7TheFileHasWhatThisCompanyChangedAndEachChangeIsAVersion() throws Exception {
        int before = version();
        assertThat(sections().toString()).isEqualTo("{}");
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        done("PUT", ON_PARTNERS, admin, "{\"value\":100}");

        var file = done("GET", FILE, admin, null);
        assertThat(file.path("sections").toString()).isEqualTo("{\"MDM_CMP_PTN\":{\"page-size\":{\"value\":100}},\"block:list\":{\"page-size\":{\"value\":20}}}");
        assertThat(file.path("version").asInt()).as("the second save changed nothing").isEqualTo(before + 2);
        assertThat(file.path("tenant").asString()).isEqualTo("acme");
        assertThat(file.path("savedBy").asString()).isEqualTo("file-admin");
        assertThat(file.path("savedAt").asString()).endsWith("Z");
        assertThat(done("GET", FILE, userWith("globex", "file-other", "UTC", "option:read"), null).path("sections").toString()).isEqualTo("{}");
        done("DELETE", ALL_LISTS, admin, null);
        done("DELETE", ALL_LISTS, admin, null);
        assertThat(version()).isEqualTo(before + 3);
    }

    @Test
    void aFileIsComparedAndThenTheOptionsAreThoseOfTheFile() throws Exception {
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        done("PUT", ON_PARTNERS, admin, "{\"value\":100}");
        String file = file("acme", "{\"block:list\":{\"page-size\":{\"value\":200}},\"ADM_ORG_USR\":{\"page-size\":{\"value\":50}}}");

        var compared = done("POST", FILE + "/differences", admin, file);
        assertThat(compared.path("differences").toString()).isEqualTo("["
                + "{\"place\":\"ADM_ORG_USR\",\"placeLabel\":\"Users\",\"name\":\"page-size\",\"label\":\"Rows on a page\",\"type\":\"choice\",\"now\":null,\"then\":50},"
                + "{\"place\":\"MDM_CMP_PTN\",\"placeLabel\":\"Trade partners\",\"name\":\"page-size\",\"label\":\"Rows on a page\",\"type\":\"choice\",\"now\":100,\"then\":null},"
                + "{\"place\":\"block:list\",\"placeLabel\":\"Lists\",\"name\":\"page-size\",\"label\":\"Rows on a page\",\"type\":\"choice\",\"now\":20,\"then\":200}]");
        assertThat(sections().has("ADM_ORG_USR")).as("comparing changes nothing").isFalse();

        int version = compared.path("version").asInt();
        done("PUT", FILE, admin, confirmed(file, version));
        assertThat(sections().toString()).isEqualTo("{\"ADM_ORG_USR\":{\"page-size\":{\"value\":50}},\"block:list\":{\"page-size\":{\"value\":200}}}");
        assertThat(version()).as("one step, however many values").isEqualTo(version + 1);

        // Somebody who compared before that must look again.
        refused(409, "staleVersion", "PUT", FILE, admin, confirmed(file("acme", "{}"), version));
        assertThat(sections().size()).isEqualTo(2);
        // The same file again changes nothing, so it is no new version.
        done("PUT", FILE, admin, confirmed(file, version + 1));
        assertThat(version()).isEqualTo(version + 1);
    }

    @Test
    void ac10AWrongFileIsRefusedAndNothingChanges() throws Exception {
        done("PUT", ALL_LISTS, admin, "{\"value\":20}");
        int version = version();
        var reply = call("POST", FILE + "/differences", admin,
                file("acme", "{\"block:list\":{\"page-size\":{\"value\":30},\"salary\":{\"value\":1}},\"ADM_ORG_USR\":{\"page-size\":{\"value\":50}}}"));
        assertThat(reply.status()).isEqualTo(400);
        assertThat(reply.body().path("fields").findValuesAsString("name")).containsExactly("sections.block:list.page-size", "sections.block:list.salary");
        for (String wrong : new String[] {
            file("acme", "{\"block:list\":{\"page-size\":{\"value\":100}},\"NOTHING\":{\"page-size\":{\"value\":50}}}"), file("acme", "{\"block:list\":{\"page-size\":{}}}"),
            file("acme", "{\"block:list\":null}"), file("acme", "null"), file("acme", "{}").replace("\"format\":1", "\"format\":2")}) {
            refused(400, "validation", "PUT", FILE, admin, confirmed(wrong, version));
        }
        refused(409, "fileOfAnotherCompany", "PUT", FILE, admin, confirmed(file("globex", "{}"), version));
        assertThat(sections().toString()).isEqualTo("{\"block:list\":{\"page-size\":{\"value\":20}}}");
        assertThat(version()).isEqualTo(version);
    }

    @Test
    void ac9ABackupIsRestoredAndTheHistorySaysSo() throws Exception {
        done("PUT", ON_PARTNERS, admin, "{\"value\":100}");
        long id = backup(file("acme", "{\"block:list\":{\"page-size\":{\"value\":20},\"gone\":{\"value\":1}},\"MDM_CMP_PTN\":{\"page-size\":{\"value\":70}}}"));
        var detail = done("GET", BACKUPS + "/" + id, admin, null);
        // What the product does not have, or not allow, any more is named and stays as it is.
        assertThat(detail.path("compared").path("leftOut").toString()).isEqualTo("[\"MDM_CMP_PTN page-size\",\"block:list gone\"]");
        assertThat(detail.path("compared").path("differences").findValuesAsString("place")).containsExactly("block:list");
        assertThat(detail.path("file").path("sections").toString()).isEqualTo("{\"block:list\":{\"page-size\":{\"value\":20}}}");
        assertThat(detail.path("backup").path("version").asInt()).isEqualTo(3);
        assertThat(done("GET", BACKUPS, admin, null).findValuesAsString("id")).contains(String.valueOf(id));

        int version = detail.path("compared").path("version").asInt();
        refused(409, "staleVersion", "POST", BACKUPS + "/" + id + "/restore", admin, "{\"version\":" + (version - 1) + "}");
        done("POST", BACKUPS + "/" + id + "/restore", admin, "{\"version\":" + version + "}");
        assertThat(sections().toString()).isEqualTo("{\"MDM_CMP_PTN\":{\"page-size\":{\"value\":100}},\"block:list\":{\"page-size\":{\"value\":20}}}");
        assertThat(TenantContext.call("acme", () -> jdbc.sql("""
                select count(*) from common.activity_log where login_id = 'file-admin' and action = 'RESTORE' and status = 204
                  and api_path = '/api/options/backups/{id}/restore'""").query(Integer.class).single())).isPositive();
        assertThat(TenantContext.call("acme", () -> jdbc.sql("""
                select count(*) from common.change_log where login_id = 'file-admin' and entity = 'SettingValue' and record_code = 'block:list'
                  and api_path = '/api/options/backups/{id}/restore'""").query(Integer.class).single())).isPositive();
        refused(404, "notFound", "GET", BACKUPS + "/999999", admin, null);
        refused(404, "notFound", "POST", BACKUPS + "/999999/restore", admin, "{\"version\":1}");
    }

    @Test
    void ac4WhoMayOnlyReadCannotLoadOrRestore() throws Exception {
        String reader = userWith("acme", "file-reader", "UTC", "option:read");
        long id = backup(file("acme", "{}"));
        done("GET", FILE, reader, null);
        done("GET", BACKUPS + "/" + id, reader, null);
        refused(403, "forbidden", "POST", FILE + "/differences", reader, file("acme", "{}"));
        refused(403, "forbidden", "PUT", FILE, reader, confirmed(file("acme", "{}"), 0));
        refused(403, "forbidden", "POST", BACKUPS + "/" + id + "/restore", reader, "{\"version\":0}");
        refused(403, "forbidden", "GET", FILE, userWith("acme", "file-none", "UTC", "partner:read"), null);
    }
}
