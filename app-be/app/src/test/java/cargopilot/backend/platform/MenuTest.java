package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import java.nio.file.Files;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The menu of a company, over HTTP. AC and rule numbers: app-document/01-business/menu-and-programs.md. */
class MenuTest extends CompanyTest {
    private static final String STANDARD = "/api/system/menu";

    @Autowired
    JdbcClient jdbc;

    private JsonNode entry(String address, String token, String code) throws Exception {
        for (JsonNode entry : done("GET", address, token, null)) {
            if (entry.path("code").asString().equals(code)) {
                return entry;
            }
        }
        return json.nullNode();
    }

    private JsonNode program(String token, String code) throws Exception {
        for (JsonNode program : done("GET", "/api/context", token, null).path("programs")) {
            if (program.path("code").asString().equals(code)) {
                return program;
            }
        }
        return json.nullNode();
    }

    private void restore(String token) throws Exception {
        done("DELETE", "/api/menu", token, null);
    }

    @Test
    void ac1AChangeOfOneCompanyIsSeenByNoOther() throws Exception {
        String acme = token("acme", "admin");
        String globex = token("globex", "admin");
        String before = done("GET", "/api/menu", globex, null).toString();
        var changed = done("PUT", "/api/menu/GROUP/MDM_CMP", acme, "{\"name\":\"Our partners\"}");
        assertThat(changed.path("name").asString()).isEqualTo("Our partners");
        assertThat(changed.path("changed").toString()).isEqualTo("[\"name\"]");
        assertThat(changed.path("version").asInt()).isZero();
        done("PUT", "/api/menu/AREA/X_DESK", acme, "{\"name\":\"Desk\",\"names\":{\"vi\":\"Ban\"},\"sortOrder\":1,\"icon\":\"star\"}");

        assertThat(program(token("acme", "viewer"), "MDM_CMP_PTN").path("group").path("name").asString()).isEqualTo("Our partners");
        assertThat(program(tokenFor("globex", "viewer"), "MDM_CMP_PTN").path("group").path("name").asString()).isEqualTo(entry("/api/menu", globex, "MDM_CMP").path("name").asString())
                .isNotEqualTo("Our partners");
        assertThat(done("GET", "/api/menu", globex, null).toString()).isEqualTo(before).doesNotContain("X_DESK");
        refused(404, "notFound", "DELETE", "/api/menu/AREA/X_DESK", globex, null);
        assertThat(entry(STANDARD, systemToken("sysadmin"), "X_DESK").isNull()).isTrue();
        restore(acme);
    }

    @Test
    void aProgramMovedToAnOwnGroupIsThereInTheMenuOfAUser() throws Exception {
        String admin = token("acme", "admin");
        done("PUT", "/api/menu/AREA/X_WORK", admin, "{\"name\":\"Work\",\"names\":{\"vi\":\"Viec\"},\"sortOrder\":0,\"icon\":\"star\"}");
        done("PUT", "/api/menu/GROUP/X_DAILY", admin, "{\"name\":\"Daily\",\"names\":{\"vi\":\"Hang ngay\"},\"sortOrder\":1,\"parentCode\":\"X_WORK\",\"icon\":\"users\"}");
        done("PUT", "/api/menu/PROGRAM/ADM_ORG_USR", admin, "{\"parentCode\":\"X_DAILY\",\"name\":\"Staff\",\"icon\":\"globe\"}");
        var first = done("GET", "/api/context", admin, null).path("programs").get(0);
        assertThat(first.path("code").asString()).isEqualTo("ADM_ORG_USR");
        assertThat(first.path("name").asString()).isEqualTo("Staff");
        assertThat(first.path("area").toString()).isEqualTo("{\"code\":\"X_WORK\",\"name\":\"Work\",\"icon\":\"star\"}");
        assertThat(first.path("group").toString()).isEqualTo("{\"code\":\"X_DAILY\",\"name\":\"Daily\",\"icon\":\"users\"}");
        assertThat(first.path("icon").asString()).as("AC-30").isEqualTo("globe");
        // The table of a role follows the same order and names.
        var controls = done("GET", "/api/roles/" + role(admin, "ADMIN") + "/controls", admin, null).path("controls");
        assertThat(controls.get(0).path("programName").asString()).isEqualTo("Staff");
        restore(admin);
    }

    @Test
    void aProgramThatIsNotBuiltIsHiddenUntilAnAdministratorShowsIt() throws Exception {
        String admin = token("acme", "admin");
        assertThat(program(admin, "OCE_MST_OEM").path("hidden").asBoolean()).isTrue();
        for (JsonNode program : done("GET", "/api/context", admin, null).path("programs")) {
            assertThat(program.path("hidden").asBoolean()).as(program.path("code").asString()).isEqualTo(program.path("url").isNull());
        }
        done("PUT", "/api/menu/PROGRAM/OCE_MST_OEM", admin, "{\"hidden\":false}");
        assertThat(program(admin, "OCE_MST_OEM").path("hidden").asBoolean()).isFalse();
        restore(admin);
        assertThat(program(admin, "OCE_MST_OEM").path("hidden").asBoolean()).isTrue();
    }

    /** AC-3, rule 5 */
    @Test
    void ac3AHiddenProgramStillOpens() throws Exception {
        String admin = token("acme", "admin");
        String viewer = token("acme", "viewer");
        assertThat(program(viewer, "MDM_CMP_PTN").path("hidden").asBoolean()).isFalse();
        for (String entry : new String[] {"PROGRAM/MDM_CMP_PTN", "AREA/MDM"}) {
            done("PUT", "/api/menu/" + entry, admin, "{\"hidden\":true}");
            var hidden = program(viewer, "MDM_CMP_PTN");
            assertThat(hidden.path("hidden").asBoolean()).as(entry).isTrue();
            assertThat(done("GET", "/api/partners", viewer, null)).isNotEmpty();
            restore(admin);
        }
    }

    @Test
    void ac5AnOwnGroupThatHoldsSomethingIsNotDeleted() throws Exception {
        String admin = token("acme", "admin");
        done("PUT", "/api/menu/GROUP/X_FULL", admin, "{\"parentCode\":\"MDM\",\"name\":\"Full\",\"names\":{\"vi\":\"Day\"},\"sortOrder\":1}");
        done("PUT", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, "{\"parentCode\":\"X_FULL\"}");
        refused(409, "menuNotEmpty", "DELETE", "/api/menu/GROUP/X_FULL", admin, null);
        done("DELETE", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, null);
        done("DELETE", "/api/menu/GROUP/X_FULL", admin, null);
        assertThat(entry("/api/menu", admin, "X_FULL").isNull()).isTrue();
        assertThat(entry("/api/menu", admin, "MDM_CMP_PTN").path("parentCode").asString()).isEqualTo("MDM_CMP");
    }

    @Test
    void ac6BackToStandardLeavesNothingAndTheHistoryHasEachEntry() throws Exception {
        String admin = token("acme", "admin");
        String before = done("GET", "/api/menu", admin, null).toString();
        done("PUT", "/api/menu/GROUP/X_RESET", admin, "{\"parentCode\":\"MDM\",\"name\":\"Reset\",\"names\":{\"vi\":\"Lai\"},\"sortOrder\":1}");
        done("PUT", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, "{\"parentCode\":\"X_RESET\",\"name\":\"Clients\",\"sortOrder\":7}");
        long start = lastChange();
        restore(admin);
        assertThat(done("GET", "/api/menu", admin, null).toString()).isEqualTo(before);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select login_id || ' ' || action || ' ' || record_code || ' ' || changes::text from common.change_log where entity = 'MenuSetting' and id > ? order by record_code")
                .param(start).query(String.class).list())).hasSize(2).allMatch(row -> row.startsWith("admin DELETE ")).anyMatch(row -> row.contains("Clients"));
    }

    private long lastChange() {
        return TenantContext.call("acme", () -> jdbc.sql("select coalesce(max(id), 0) from common.change_log").query(Long.class).single());
    }

    @Test
    void ac7WithoutTheRightNothingIsReadOrChanged() throws Exception {
        String reader = userWith("acme", "menu-reader", "UTC", "menu:read");
        assertThat(done("GET", "/api/menu", reader, null)).hasSizeGreaterThan(200);
        assertThat(done("GET", "/api/programs", reader, null)).isNotEmpty();
        refused(403, "forbidden", "PUT", "/api/menu/GROUP/MDM_CMP", reader, "{\"name\":\"x\"}");
        refused(403, "forbidden", "POST", "/api/menu/changes", reader, "{\"added\":[],\"changed\":[]}");
        refused(403, "forbidden", "DELETE", "/api/menu/GROUP/MDM_CMP", reader, null);
        refused(403, "forbidden", "DELETE", "/api/menu", reader, null);
        String nobody = token("acme", "ops");
        refused(403, "forbidden", "GET", "/api/menu", nobody, null);
        refused(403, "forbidden", "GET", "/api/programs", nobody, null);
        // A company's own administrator has no token for the standard.
        assertThat(call("PUT", STANDARD + "/GROUP/MDM_CMP", token("acme", "admin"), "{\"name\":\"x\"}").status()).isEqualTo(401);
    }

    @Test
    void aWrongOrOldRequestChangesNothing() throws Exception {
        String admin = token("acme", "admin");
        String path = "/api/menu/GROUP/MDM_CMP";
        done("PUT", path, admin, "{\"name\":\"First\"}");
        refused(409, "staleVersion", "PUT", path, admin, "{\"name\":\"Second\"}");
        assertThat(done("PUT", path, admin, "{\"name\":\"Second\",\"version\":0}").path("version").asInt()).isEqualTo(1);
        refused(409, "staleVersion", "PUT", path, admin, "{\"name\":\"Third\",\"version\":0}");
        // As the standard says it: nothing is stored any more.
        var back = done("PUT", path, admin, "{\"name\":\"%s\",\"version\":1}".formatted(entry("/api/menu", token("globex", "admin"), "MDM_CMP").path("name").asString()));
        assertThat(back.path("version").isNull() && back.path("changed").isEmpty()).isTrue();
        refused(409, "staleVersion", "PUT", path, admin, "{\"name\":\"Fourth\",\"version\":1}");

        refused(409, "menuNeeded", "PUT", "/api/menu/PROGRAM/ADM_MNU_MST", admin, "{\"hidden\":true}");
        refused(409, "menuNeeded", "PUT", "/api/menu/AREA/ADM", admin, "{\"hidden\":true}");
        refused(404, "notFound", "PUT", "/api/menu/PROGRAM/NOPE", admin, "{\"hidden\":true}");
        refused(404, "notFound", "DELETE", "/api/menu/GROUP/NOPE", admin, null);
        refused(400, "validation", "PUT", "/api/menu/GROUP/S_NEW", admin, "{\"parentCode\":\"MDM\",\"name\":\"x\",\"names\":{\"vi\":\"x\"},\"sortOrder\":1}");
        refused(400, "validation", "PUT", "/api/menu/GROUP/X_NEW", admin, "{\"parentCode\":\"MDM\",\"name\":\"x\",\"names\":{\"vi\":\"x\"}}");
        refused(400, "validation", "PUT", "/api/menu/GROUP/MDM_CMP", admin, "{\"parentCode\":\"MDM_CMP\"}");
        refused(400, "validation", "PUT", "/api/menu/GROUP/MDM_CMP", admin, "{\"sortOrder\":-1}");
        assertThat(call("PUT", "/api/menu/SCREEN/MDM_CMP", admin, "{\"name\":\"x\"}").status()).isEqualTo(400);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select count(*) from platform.menu_setting").query(Integer.class).single())).isZero();
    }

    /** ADR 0030 */
    @Test
    void theWholeTableIsSavedOrNothing() throws Exception {
        String admin = token("acme", "admin");
        String path = "/api/menu/changes";
        String before = done("GET", "/api/menu", admin, null).toString();
        String area = "{\"kind\":\"AREA\",\"code\":\"X_WHOLE\",\"name\":\"Whole\",\"sortOrder\":1}";
        // The group goes into the area of the row before it, and a program into that group.
        var saved = done("POST", path, admin, """
                {"added":[%s,{"kind":"GROUP","code":"X_PART","parentCode":"X_WHOLE","name":"Part","sortOrder":10}],
                 "changed":[{"kind":"PROGRAM","code":"MDM_CMP_PTN","parentCode":"X_PART","sortOrder":10},{"kind":"GROUP","code":"MDM_CMP","name":" Firms ","hidden":true}]}""".formatted(area));
        assertThat(saved).extracting(one -> one.path("code").asString()).containsExactly("X_WHOLE", "X_PART", "MDM_CMP_PTN", "MDM_CMP");
        assertThat(saved).allSatisfy(one -> assertThat(one.path("version").asInt(-1)).isZero());
        assertThat(saved.get(3).path("name").asString()).isEqualTo("Firms");
        assertThat(program(admin, "MDM_CMP_PTN").path("area").path("code").asString()).isEqualTo("X_WHOLE");

        String now = done("GET", "/api/menu", admin, null).toString();
        String fine = "{\"kind\":\"AREA\",\"code\":\"MDM\",\"name\":\"Lost\"}";
        rowsRefused(400, "validation", path, admin, "{\"added\":[%s,{\"kind\":\"AREA\",\"code\":\"S_WRONG\",\"name\":\"x\",\"sortOrder\":1}],\"changed\":[%s,%s,%s,%s,%s]}".formatted(area, fine, fine,
                "{\"kind\":\"GROUP\",\"code\":\"NOPE\",\"name\":\"x\"}", "{\"kind\":\"AREA\",\"code\":\"ADM\",\"hidden\":true}", "{\"kind\":\"GROUP\",\"code\":\"MDM_CMP\",\"name\":\" \",\"version\":0}"),
                "added[0].code inUse", "added[1].code Pattern", "changed[1].code invalid", "changed[2].code invalid", "changed[3].hidden menuNeeded", "changed[4].name NotBlank");
        rowsRefused(409, "staleVersion", path, admin, "{\"added\":[],\"changed\":[%s,{\"kind\":\"GROUP\",\"code\":\"MDM_CMP\",\"name\":\"Late\"}]}".formatted(fine), "changed[1].version staleVersion");
        refused(400, "validation", "POST", path, admin, "{\"added\":[],\"changed\":[{\"code\":\"MDM\"}]}");
        assertThat(done("GET", "/api/menu", admin, null).toString()).isEqualTo(now);

        // As the standard says it: the rows are gone, and the answer has no version.
        String name = entry("/api/menu", token("globex", "admin"), "MDM_CMP").path("name").asString();
        assertThat(done("POST", path, admin, "{\"added\":[],\"changed\":[{\"kind\":\"GROUP\",\"code\":\"MDM_CMP\",\"name\":\"%s\",\"hidden\":false,\"version\":0}]}".formatted(name)).get(0).path("version").isNull()).isTrue();
        restore(admin);
        assertThat(done("GET", "/api/menu", admin, null).toString()).isEqualTo(before);
    }

    /** ADR 0030, rule 7 */
    @Test
    void ownEntriesAreDeletedWithTheRestOfTheTable() throws Exception {
        String admin = token("acme", "admin");
        String path = "/api/menu/changes";
        String before = done("GET", "/api/menu", admin, null).toString();
        done("POST", path, admin, """
                {"added":[{"kind":"AREA","code":"X_GONE","name":"Gone","sortOrder":1},{"kind":"GROUP","code":"X_PART","parentCode":"X_GONE","name":"Part","sortOrder":10}],
                 "changed":[{"kind":"PROGRAM","code":"MDM_CMP_PTN","parentCode":"X_PART","sortOrder":10}]}""");
        String now = done("GET", "/api/menu", admin, null).toString();
        String area = "{\"kind\":\"AREA\",\"code\":\"X_GONE\",\"version\":0}";
        String group = "{\"kind\":\"GROUP\",\"code\":\"X_PART\",\"version\":0}";
        String body = "{\"added\":[],\"changed\":[%s],\"deleted\":[%s]}";
        rowsRefused(400, "validation", path, admin, body.formatted("", area + "," + group), "deleted[0].code menuNotEmpty", "deleted[1].code menuNotEmpty");
        rowsRefused(400, "validation", path, admin, body.formatted("", "{\"kind\":\"GROUP\",\"code\":\"MDM_CMP\"},{\"kind\":\"GROUP\",\"code\":\"NOPE\"}"), "deleted[0].code invalid", "deleted[1].code invalid");
        String back = "{\"kind\":\"PROGRAM\",\"code\":\"MDM_CMP_PTN\",\"parentCode\":\"MDM_CMP\",\"sortOrder\":10,\"version\":0}";
        rowsRefused(409, "staleVersion", path, admin, body.formatted(back, group.replace(":0}", ":4}")), "deleted[0].version staleVersion");
        assertThat(done("GET", "/api/menu", admin, null).toString()).isEqualTo(now);

        // What they held goes back in the same save, and the area may be named before its group.
        var saved = done("POST", path, admin, body.formatted(back, area + "," + group));
        assertThat(saved).extracting(one -> one.path("code").asString()).containsExactly("MDM_CMP_PTN");
        restore(admin);
        assertThat(done("GET", "/api/menu", admin, null).toString()).isEqualTo(before);
    }

    private void rowsRefused(int status, String code, String address, String token, String body, String... fields) throws Exception {
        var reply = call("POST", address, token, body);
        assertThat(reply.status()).as(reply.body().toString()).isEqualTo(status);
        assertThat(reply.body().path("code").asString()).isEqualTo(code);
        assertThat(reply.body().path("fields")).extracting(field -> field.path("name").asString() + " " + field.path("code").asString()).containsExactlyInAnyOrder(fields);
        assertThat(reply.body().path("fields")).allSatisfy(field -> assertThat(field.path("message").asString()).isNotBlank());
    }

    /** AC-2, and what the company did not touch goes on following, also in an entry that it changed. */
    @Test
    void ac2AChangeOfTheStandardArrivesWhereTheCompanyChangedNothing() throws Exception {
        open("menuown", 9, null);
        String admin = token("menuown", "admin");
        String system = systemToken("sysadmin");
        // Read before the standard changes, and sent after.
        assertThat(entry("/api/menu", admin, "MDM_CMP").path("version").isNull()).isTrue();
        done("PUT", "/api/menu/AREA/MDM", admin, "{\"name\":\"Our data\"}");
        try {
            done("PUT", STANDARD + "/GROUP/MDM_CMP", system, "{\"name\":\"Firms\"}");
            done("PUT", STANDARD + "/AREA/MDM", system, "{\"name\":\"Standard data\",\"names\":{\"vi\":\"Chuan\"}}");
            var moved = done("PUT", "/api/menu/GROUP/MDM_CMP", admin, "{\"sortOrder\":77}");
            assertThat(moved.path("name").asString()).isEqualTo("Firms");
            assertThat(moved.path("changed").toString()).isEqualTo("[\"sortOrder\"]");
            done("PUT", STANDARD + "/GROUP/MDM_CMP", system, "{\"name\":\"Companies again\",\"version\":0}");
            assertThat(program(admin, "MDM_CMP_PTN").path("group").path("name").asString()).isEqualTo("Companies again");
            var area = entry("/api/menu", admin, "MDM");
            assertThat(area.path("name").asString() + " " + area.path("names").path("vi").asString()).isEqualTo("Our data Chuan");
        } finally {
            done("DELETE", STANDARD + "/GROUP/MDM_CMP", system, null);
            done("DELETE", STANDARD + "/AREA/MDM", system, null);
        }
        assertThat(program(admin, "MDM_CMP_PTN").path("group").path("name").asString()).isNotIn("Firms", "Companies again");
    }

    /** The administrator of the standard cannot see what companies put into an entry, so its deletion must do no harm. */
    @Test
    void aDeletedEntryOfTheStandardLosesNoProgramOfACompany() throws Exception {
        String admin = token("acme", "admin");
        String system = systemToken("sysadmin");
        done("PUT", STANDARD + "/GROUP/S_TEMP", system, "{\"parentCode\":\"MDM\",\"name\":\"Temp\",\"names\":{\"vi\":\"Tam\"},\"sortOrder\":1}");
        done("PUT", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, "{\"parentCode\":\"S_TEMP\"}");
        assertThat(program(admin, "MDM_CMP_PTN").path("group").path("code").asString()).isEqualTo("S_TEMP");
        // For the company it is part of the standard: it can rename it, not delete it.
        done("PUT", "/api/menu/GROUP/S_TEMP", admin, "{\"name\":\"Ours\"}");
        done("DELETE", "/api/menu/GROUP/S_TEMP", admin, null);
        assertThat(entry("/api/menu", admin, "S_TEMP").path("name").asString()).isEqualTo("Temp");
        done("PUT", "/api/menu/GROUP/S_TEMP", admin, "{\"name\":\"Ours\"}");

        done("DELETE", STANDARD + "/GROUP/S_TEMP", system, null);
        assertThat(program(admin, "MDM_CMP_PTN").path("group").path("code").asString()).isEqualTo("MDM_CMP");
        assertThat(entry("/api/menu", admin, "S_TEMP").isNull()).isTrue();
        done("PUT", "/api/menu/PROGRAM/MDM_CMP_PTN", admin, "{\"name\":\"Still works\",\"version\":0}");
        restore(admin);
    }

    @Test
    void theProgramsOfTheCompanyAreThoseItCanUse() throws Exception {
        var programs = done("GET", "/api/programs", token("acme", "admin"), null);
        assertThat(programs.findValuesAsString("code")).contains("MDM_CMP_PTN", "MDM_CMP", "ADM_MNU_MST").doesNotContain("OCE_MST_OEM");
        assertThat(programs.get(0).propertyNames()).containsExactlyInAnyOrder("code", "alias", "name", "area", "group", "controls");
        var partners = programs.valueStream().filter(one -> one.path("code").asString().equals("MDM_CMP_PTN")).findFirst().orElseThrow();
        assertThat(partners.path("controls").toString()).isEqualTo("[{\"code\":\"partner:read\",\"name\":\"Open\"},{\"code\":\"partner:write\",\"name\":\"Save\"}]");
    }

    @Test
    void theThreeScreensOpenForThoseWithTheirRight() throws Exception {
        String reader = userWith("acme", "menu-screens", "UTC", "menu:read");
        assertThat(program(reader, "ADM_MNU_MST").path("url").asString()).isEqualTo("menu");
        assertThat(program(reader, "ADM_MNU_PGM").path("url").asString()).isEqualTo("programs");
        assertThat(program(reader, "ADM_MNU_ROL").isNull()).isTrue();
        assertThat(program(userWith("acme", "menu-roles", "UTC", "role:read"), "ADM_MNU_ROL").path("url").asString()).isEqualTo("role-rights");
    }

    /** It is asked on each page load: of the layers, only that of the company costs a query, and so does what the roles say themselves about the buttons. */
    @Test
    void theMenuCostsFewQueries() throws Exception {
        String user = userWith("acme", "menu-cost", "UTC", "partner:read");
        done("GET", "/api/context", user, null);
        String line = "";
        for (int i = 0; i < 50 && line.isEmpty(); i++) {
            Thread.sleep(20);
            line = Files.readString(LOG).lines().filter(text -> text.contains("/menu-cost]") && text.contains("GET /api/context 200")).findFirst().orElse("");
        }
        // The user with their rights, the office, whether they have a role of the system, screens, buttons, the menu of the company,
        // the rights as the roles have them, and the keys of the user.
        assertThat(line).contains(", 8 sql ");
    }

    /** Tenants, rule 5 */
    @Test
    void afterTheEndOfTheSubscriptionTheMenuIsReadOnly() throws Exception {
        open("menulapsed", 9, LocalDate.now(ZoneId.of("America/Toronto")).minusDays(2));
        String admin = token("menulapsed", "admin");
        assertThat(done("GET", "/api/menu", admin, null)).isNotEmpty();
        refused(403, "subscriptionReadOnly", "POST", "/api/menu/changes", admin, "{\"added\":[],\"changed\":[]}");
        for (var call : List.of(List.of("PUT", "/api/menu/GROUP/MDM_CMP"), List.of("DELETE", "/api/menu/GROUP/MDM_CMP"), List.of("DELETE", "/api/menu"))) {
            refused(403, "subscriptionReadOnly", call.getFirst(), call.getLast(), admin, call.getFirst().equals("PUT") ? "{\"name\":\"x\"}" : null);
        }
    }
}
