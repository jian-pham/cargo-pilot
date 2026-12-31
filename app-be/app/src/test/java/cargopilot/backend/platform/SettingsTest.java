package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The calls for settings. AC numbers: app-document/01-business/tenant-options.md. */
class SettingsTest extends CompanyTest {
    private static final String PARTNERS = "/api/settings/MDM_CMP_PTN";
    private static final String KEYS = "/api/settings/shortcuts";
    private static final String ANIMATIONS = "/api/settings/animations";
    private static final String OWN = PARTNERS + "/own-columns";

    @Autowired
    JdbcClient jdbc;

    private static String shown(JsonNode settings) {
        var text = new StringBuilder();
        settings.path("columns").forEach(column -> text.append(column.path("hidden").asBoolean() ? "-" : "").append(column.path("name").asString())
                .append(column.path("width").isNull() ? "" : column.path("width").asString()).append(' '));
        return text.toString().strip();
    }

    @Test
    void ac1AndAc2AUserArrangesTheirOwnColumnsAndNobodyElses() throws Exception {
        String mia = userWith("acme", "set-mia", "UTC", "partner:read");
        var before = done("GET", PARTNERS, mia, null);
        assertThat(shown(before)).isEqualTo("code name partnerGroup taxId email status");
        assertThat(before.path("ownColumns").asBoolean()).isFalse();

        String wanted = "{\"columns\":[{\"name\":\"name\",\"width\":300},{\"name\":\"code\"},{\"name\":\"email\",\"hidden\":true}]}";
        var saved = done("PUT", OWN, mia, wanted);
        // What was not named keeps its order behind the others.
        assertThat(shown(saved)).isEqualTo("name300 code -email partnerGroup taxId status");
        assertThat(saved.path("ownColumns").asBoolean()).isTrue();
        assertThat(done("GET", PARTNERS, mia, null)).isEqualTo(saved);

        assertThat(shown(done("GET", PARTNERS, userWith("acme", "set-ben", "UTC", "partner:read"), null))).isEqualTo("code name partnerGroup taxId email status");
        assertThat(shown(done("GET", PARTNERS, userWith("globex", "set-mia", "UTC", "partner:read"), null))).isEqualTo("code name partnerGroup taxId email status");

        // Saving the same again changes nothing, so the history has one line.
        done("PUT", OWN, mia, wanted);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("""
                select count(*) from common.change_log where entity = 'SettingValue' and record_code = 'MDM_CMP_PTN' and login_id = 'set-mia'""")
                .query(Integer.class).single())).as("AC-6").isEqualTo(1);

        done("DELETE", OWN, mia, null);
        assertThat(done("GET", PARTNERS, mia, null)).isEqualTo(before);
        done("DELETE", OWN, mia, null);
    }

    @Test
    void ac3TheCompanyIsFollowedAndCanLock() throws Exception {
        String eve = userWith("acme", "set-eve", "UTC", "partner:read");
        done("PUT", OWN, eve, "{\"columns\":[{\"name\":\"status\"}]}");
        try {
            // Not by a call, which would refuse a column that is gone. OptionSetupTest sets them by one.
            company("insert into platform.setting_value (place, name, value, created_by, created_at, updated_by, updated_at) "
                    + "values ('MDM_CMP_PTN', 'columns', '[{\"name\":\"code\"},{\"name\":\"gone\"},{\"name\":\"taxId\",\"hidden\":true}]', 'x', now(), 'x', now())");
            assertThat(shown(done("GET", PARTNERS, userWith("acme", "set-kim", "UTC", "partner:read"), null))).isEqualTo("code -taxId name partnerGroup email status");
            assertThat(shown(done("GET", PARTNERS, eve, null))).isEqualTo("status code name partnerGroup taxId email");

            company("update platform.setting_value set locked = true where login_id is null");
            var locked = done("GET", PARTNERS, eve, null);
            assertThat(shown(locked)).isEqualTo("code -taxId name partnerGroup email status");
            assertThat(locked.path("columnsLocked").asBoolean()).isTrue();
            refused(409, "settingLocked", "PUT", OWN, eve, "{\"columns\":[]}");
        } finally {
            company("delete from platform.setting_value where login_id is null");
        }
    }

    private void company(String sql) {
        TenantContext.call("acme", () -> jdbc.sql(sql).update());
    }

    @Test
    void ac5WhatTheScreenDoesNotHaveIsRefused() throws Exception {
        String leo = userWith("acme", "set-leo", "UTC", "partner:read");
        for (String wrong : new String[] {"{\"name\":\"salary\"}", "{\"name\":\"name\"},{\"name\":\"name\"}", "{\"name\":\"code\",\"hidden\":true}",
                "{\"name\":\"name\",\"width\":5}", "{\"width\":100}", "null"}) {
            refused(400, "validation", "PUT", OWN, leo, "{\"columns\":[" + wrong + "]}");
        }
        assertThat(done("GET", PARTNERS, leo, null).path("ownColumns").asBoolean()).isFalse();
    }

    /** AC numbers do not apply: 02-design/shortcuts-of-users.md. */
    @Test
    void aUserChoosesTheirOwnKeysAndNobodyElses() throws Exception {
        String ana = userWith("acme", "key-ana", "UTC");
        assertThat(keys(ana)).isEqualTo("{}");
        String wanted = "{\"shortcuts\":{\"list.new\":\"alt+a\",\"tab.close\":null}}";
        done("PUT", KEYS, ana, wanted);
        assertThat(json(keys(ana))).isEqualTo(json("{\"list.new\":\"alt+a\",\"tab.close\":null}"));
        assertThat(keys(userWith("acme", "key-ben", "UTC"))).isEqualTo("{}");
        assertThat(keys(userWith("globex", "key-ana", "UTC"))).isEqualTo("{}");

        // Saving the same again is no change, and an empty map is that of the product.
        done("PUT", KEYS, ana, wanted);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select count(*) from common.change_log where entity = 'SettingValue' and login_id = 'key-ana'")
                .query(Integer.class).single())).isEqualTo(1);
        done("PUT", KEYS, ana, "{\"shortcuts\":{}}");
        assertThat(keys(ana)).isEqualTo("{}");
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select count(*) from platform.setting_value where login_id = 'key-ana'").query(Integer.class).single())).isZero();
    }

    @Test
    void keysOfAnotherFormAreRefused() throws Exception {
        String ida = userWith("acme", "key-ida", "UTC");
        var many = new StringBuilder("\"a.b\":null");
        for (int i = 0; i < 100; i++) {
            many.append(",\"a.").append((char) ('a' + i / 26)).append((char) ('a' + i % 26)).append("\":null");
        }
        for (String wrong : new String[] {"null", "{\"x\":\"alt+a\"}", "{\"list.new\":\"\"}", "{\"list.new\":\"alt+a b\"}", "{\"list.new\":\"shift+mod+a\"}",
                "{\"list.new\":\"alt+" + "a".repeat(21) + "\"}", "{" + many + "}"}) {
            refused(400, "validation", "PUT", KEYS, ida, "{\"shortcuts\":" + wrong + "}");
        }
        assertThat(keys(ida)).isEqualTo("{}");
        refused(401, "unauthenticated", "PUT", KEYS, null, "{\"shortcuts\":{}}");
    }

    @Test
    void aUserSwitchesAnimationsOffForThemselves() throws Exception {
        String ava = userWith("acme", "still-ava", "UTC");
        assertThat(animations(ava)).isTrue();
        done("PUT", KEYS, ava, "{\"shortcuts\":{\"list.new\":\"alt+a\"}}");
        done("PUT", ANIMATIONS, ava, "{\"animations\":false}");
        assertThat(animations(ava)).isFalse();
        assertThat(keys(ava)).isEqualTo("{\"list.new\":\"alt+a\"}");
        assertThat(animations(userWith("acme", "still-ben", "UTC"))).isTrue();
        assertThat(animations(userWith("globex", "still-ava", "UTC"))).isTrue();

        refused(400, "validation", "PUT", ANIMATIONS, ava, "{}");
        refused(401, "unauthenticated", "PUT", ANIMATIONS, null, "{\"animations\":false}");
        // As in the product: nothing stays stored but the keys.
        done("PUT", ANIMATIONS, ava, "{\"animations\":true}");
        assertThat(animations(ava)).isTrue();
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select name from platform.setting_value where login_id = 'still-ava'").query(String.class).list()))
                .containsExactly("shortcuts");
    }

    private boolean animations(String token) throws Exception {
        return done("GET", "/api/context", token, null).path("animations").asBoolean();
    }

    private String keys(String token) throws Exception {
        return done("GET", "/api/context", token, null).path("shortcuts").toString();
    }

    private static JsonNode json(String text) {
        return JsonMapper.shared().readTree(text);
    }

    @Test
    void onlyAScreenThatTheUserCanOpenHasSettings() throws Exception {
        String max = userWith("acme", "set-max", "UTC", "activity:read");
        refused(404, "notFound", "GET", PARTNERS, max, null);
        refused(404, "notFound", "PUT", OWN, max, "{\"columns\":[]}");
        refused(404, "notFound", "GET", "/api/settings/ADM_SYS_OPT", max, null);
        refused(404, "notFound", "GET", "/api/settings/GENERAL", max, null);
        refused(401, "unauthenticated", "GET", PARTNERS, null, null);
    }
}
