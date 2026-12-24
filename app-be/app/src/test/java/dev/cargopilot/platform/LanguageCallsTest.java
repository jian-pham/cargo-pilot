package dev.cargopilot.platform;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.common.tenancy.TenantContext;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** Languages by configuration (ADR 0029). Japanese is only in the configuration of the tests; nothing else was changed for it. */
class LanguageCallsTest extends CompanyTest {
    private static final String GROUP = "/api/menu/GROUP/ADM_LOG";

    @Autowired
    JdbcClient jdbc;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    /** Without signing in, and nothing but the list. */
    @Test
    void theListIsPublicAndTellsNothingElse() throws Exception {
        assertThat(call("GET", "/api/languages", null, null).body().toString()).isEqualTo("{\"data\":[{\"code\":\"en\",\"name\":\"English\",\"default\":true},"
                + "{\"code\":\"vi\",\"name\":\"Tiếng Việt\",\"default\":false},{\"code\":\"ja\",\"name\":\"日本語\",\"default\":false}],\"meta\":null}");
        refused(401, "unauthenticated", "POST", "/api/languages", null, "{}");
    }

    @Test
    void aUserAndACompanyTakeEachConfiguredLanguageAndNoOther() throws Exception {
        String admin = token("acme", "admin");
        String user = "{\"loginId\":\"lang-ja\",\"displayName\":\"x\",\"email\":\"x@example.com\",\"office\":\"%s\",\"roles\":[\"VIEWER\"],\"language\":\"%s\"}";
        String office = done("GET", "/api/offices", admin, null).get(0).path("code").asString();
        refusedLanguage("language", "POST", "/api/users", admin, user.formatted(office, "ko"));
        var made = done("POST", "/api/users", admin, user.formatted(office, "ja")).path("user");
        assertThat(made.path("language").asString()).isEqualTo("ja");
        String change = "{\"displayName\":\"x\",\"email\":\"x@example.com\",\"office\":\"%s\",\"roles\":[\"VIEWER\"],\"language\":\"%s\",\"active\":false,\"version\":%d}";
        String path = "/api/users/" + made.path("id").asLong();
        refusedLanguage("language", "PUT", path, admin, change.formatted(office, "ko", made.path("version").asInt()));
        done("PUT", path, admin, change.formatted(office, "vi", made.path("version").asInt()));

        String system = systemToken("sysadmin");
        var globex = done("GET", "/api/system/tenants/globex", system, null);
        String company = "{\"name\":%s,\"language\":\"%s\",\"version\":%d}";
        refusedLanguage("language", "PUT", "/api/system/tenants/globex", system, company.formatted(globex.path("name"), "ko", globex.path("version").asInt()));
        var changed = done("PUT", "/api/system/tenants/globex", system, company.formatted(globex.path("name"), "ja", globex.path("version").asInt()));
        assertThat(changed.path("language").asString()).isEqualTo("ja");
        done("PUT", "/api/system/tenants/globex", system, company.formatted(globex.path("name"), globex.path("language").asString(), changed.path("version").asInt()));
        refusedLanguage("language", "POST", "/api/system/tenants", system, """
                {"code":"langko","name":"x","customerCode":"DEMO","country":"CA","currency":"CAD","timeZone":"UTC","language":"ko","packageCode":"BASIC","startsOn":"2026-01-01",
                 "connection":{"host":"h","port":1,"databaseName":"d","username":"u","password":"p","poolSize":1}}""");
    }

    /** Korean was stored when any language could be written. No screen shows it any more, so no screen may take it away or trip over it. */
    @Test
    void aNameInAnUnsupportedLanguageIsKeptButNotWritten() throws Exception {
        String admin = token("globex", "admin");
        try {
            assertThat(put(admin, "{\"names\":{\"vi\":\"Nhat ky\",\"ja\":\"Kiroku\"}}").path("names").path("ja").asString()).isEqualTo("Kiroku");
            refusedLanguage("names", "PUT", GROUP, admin, "{\"names\":{\"ko\":\"Girok\"},\"version\":0}");
            TenantContext.call("globex", () -> jdbc.sql("update platform.menu_setting set names = names || '{\"ko\": \"Girok\"}' where code = 'ADM_LOG'").update());

            var left = put(admin, "{\"names\":{\"vi\":\"So\"},\"version\":0}");
            assertThat(left.path("names").path("ko").asString()).as("left out").isEqualTo("Girok");
            assertThat(left.path("names").has("ja")).isFalse();
            var sent = put(admin, "{\"names\":{\"vi\":\"So moi\",\"ko\":\"Girok\"},\"version\":%d}".formatted(left.path("version").asInt()));
            assertThat(sent.path("names").path("ko").asString()).as("sent as it is").isEqualTo("Girok");
            refusedLanguage("names", "PUT", GROUP, admin, "{\"names\":{\"ko\":\"Other\"},\"version\":%d}".formatted(sent.path("version").asInt()));
        } finally {
            done("DELETE", GROUP, admin, null);
        }
    }

    /** The standard menu, a program and its buttons follow the same rule. */
    @Test
    void theSameCountsForTheStandardMenuAndPrograms() throws Exception {
        String system = systemToken("sysadmin");
        refusedLanguage("names", "PUT", "/api/system/menu/GROUP/ADM_LOG", system, "{\"names\":{\"ko\":\"x\"}}");
        String body = "{\"code\":\"MDM_CMP_LNG\",\"name\":\"x\",\"names\":{\"%s\":\"x\"},\"controls\":[{\"code\":\"tongue:read\",\"name\":\"x\",\"names\":{\"%s\":\"y\"}}]}";
        refusedLanguage("names", "POST", "/api/system/programs", system, body.formatted("ko", "ja"));
        refusedLanguage("controls[0].names", "POST", "/api/system/programs", system, body.formatted("ja", "ko"));
        String path = "/api/system/programs/MDM_CMP_LNG";
        done("POST", "/api/system/programs", system, body.formatted("ja", "ja"));
        try {
            JdbcClient.create(catalog).sql("update catalog.program_control set names = '{\"ko\": \"z\"}' where code = 'tongue:read'").update();
            JdbcClient.create(catalog).sql("update catalog.program set names = '{\"ko\": \"z\"}' where code = 'MDM_CMP_LNG'").update();
            var kept = done("PUT", path, system, "{\"names\":{\"vi\":\"v\"},\"controls\":[{\"code\":\"tongue:read\",\"name\":\"n\"}],\"version\":0}");
            assertThat(kept.path("names").toString()).isEqualTo("{\"ko\":\"z\",\"vi\":\"v\"}");
            assertThat(kept.path("controls").toString()).isEqualTo("[{\"code\":\"tongue:read\",\"name\":\"n\",\"names\":{\"ko\":\"z\"}}]");
        } finally {
            done("DELETE", path, system, null);
        }
    }

    private JsonNode put(String token, String body) throws Exception {
        return done("PUT", GROUP, token, body);
    }

    private void refusedLanguage(String field, String method, String path, String token, String body) throws Exception {
        var reply = call(method, path, token, body);
        assertThat(reply.status() + " " + reply.body().path("code").asString() + " " + reply.body().path("fields").toString()).as(body)
                .isEqualTo("400 validation [{\"name\":\"" + field + "\",\"code\":\"SupportedLanguage\",\"message\":\"This language is not supported.\"}]");
    }
}
