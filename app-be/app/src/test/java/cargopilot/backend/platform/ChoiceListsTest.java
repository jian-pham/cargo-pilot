package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.common.saving.RuledRecords;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.adapter.out.yaml.ChoiceListFiles;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The choices of a company. AC and rule numbers: app-document/01-business/code-lists.md. */
class ChoiceListsTest extends CompanyTest {
    private static final String GROUPS = "/api/choice-lists/partner-group";
    private static final String FIXED = "/api/choice-lists/test-fixed";
    /** As a migration of a release writes it. */
    private static final String RELEASE = """
            insert into platform.choice (list_code, code, name, names, sort_order, product, created_by, created_at, updated_by, updated_at)
            values ('%s', '%s', '%s', '{"vi": "%s"}', %d, true, 'system', now(), 'system', now())
            on conflict (list_code, code) do update set product = true""";

    @Autowired
    JdbcClient jdbc;
    @Autowired
    SettingDeclarations settings;
    @Autowired
    RuledRecords records;

    private static String startingChoices() throws IOException {
        return new ClassPathResource("db/migration/platform/V26__choices_of_partner_group.sql").getContentAsString(StandardCharsets.UTF_8).replace("INTO choice ", "INTO platform.choice ");
    }

    /** Each test makes the choices that it needs. */
    @BeforeEach
    void withoutChoices() {
        for (String tenant : new String[] {"acme", "globex"}) {
            sql(tenant, "delete from platform.choice");
        }
    }

    @Test
    void partnerGroupStartsWithTheChoicesOfTheProduct() throws Exception {
        sql("acme", startingChoices());
        var choices = done("GET", GROUPS + "/choices", administrator("acme"), null);
        assertThat(choices.findValuesAsString("code")).containsExactly("DIRECT", "FORWARDER", "AGENT", "CARRIER", "VENDOR");
        assertThat(choices.path(2).path("names").path("vi").asString()).isEqualTo("Đại lý nước ngoài");
        assertThat(choices.path(0).path("product").asBoolean()).isTrue();
    }

    @AfterEach
    void asTheProductHasIt() throws IOException {
        for (String tenant : new String[] {"acme", "globex"}) {
            sql(tenant, "update master.trade_partner set partner_group = null where partner_group is not null");
            sql(tenant, "delete from platform.choice");
            sql(tenant, startingChoices());
            sql(tenant, "delete from platform.setting_value where login_id is null");
        }
    }

    private void sql(String tenant, String statement) {
        TenantContext.call(tenant, () -> jdbc.sql(statement).update());
    }

    private void release(String list, String code, String name, String vietnamese, int order) {
        sql("acme", RELEASE.formatted(list, code, name, vietnamese, order));
    }

    private String administrator(String tenant) throws Exception {
        return userWith(tenant, "cho-admin", "UTC", "choice-list:read", "choice-list:write", "partner:read", "partner:write", "location:read", "option:write");
    }

    private static String added(String code, String name, int order) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"names\":{},\"sortOrder\":%d,\"active\":true,\"remark\":null}".formatted(code, name, order);
    }

    /** The row as it is, with another name and state. */
    private static String changed(JsonNode choice, String name, boolean active) {
        return "{\"id\":%d,\"name\":\"%s\",\"names\":%s,\"sortOrder\":%d,\"active\":%b,\"remark\":null,\"version\":%d}".formatted(choice.path("id").asLong(), name,
                choice.path("names"), choice.path("sortOrder").asInt(), active, choice.path("version").asInt());
    }

    private static String deleted(JsonNode choice) {
        return "{\"id\":%d,\"version\":%d}".formatted(choice.path("id").asLong(), choice.path("version").asInt());
    }

    private static String changes(String added, String changed, String deleted) {
        return "{\"added\":[%s],\"changed\":[%s],\"deleted\":[%s]}".formatted(added, changed, deleted);
    }

    private JsonNode add(String token, String... rows) throws Exception {
        return done("POST", GROUPS + "/changes", token, changes(String.join(",", rows), "", ""));
    }

    private JsonNode change(String token, String rows) throws Exception {
        return done("POST", GROUPS + "/changes", token, changes("", rows, ""));
    }

    /** What is wrong, as "field code". */
    private List<String> wrong(int status, String path, String token, String body) throws Exception {
        var reply = call("POST", path, token, body);
        assertThat(reply.status()).as(reply.body().toString()).isEqualTo(status);
        return fields(reply);
    }

    private static List<String> fields(Reply reply) {
        return reply.body().path("fields").valueStream().map(field -> field.path("name").asString() + " " + field.path("code").asString()).toList();
    }

    private JsonNode offered(String token) throws Exception {
        return done("GET", "/api/settings/MDM_CMP_PTN", token, null).path("choices").path("partnerGroup");
    }

    private static String partner(String code, String name, String group, int version) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"partnerGroup\":%s,\"active\":true,\"version\":%d}".formatted(code, name, group == null ? "null" : "\"" + group + "\"", version);
    }

    @Test
    void ac1AChangeNeverReachesAnotherCompany() throws Exception {
        String acme = administrator("acme");
        String globex = administrator("globex");
        add(globex, added("AGENT", "Agent", 10));
        var before = done("GET", GROUPS + "/choices", globex, null);

        var made = add(acme, added("AGENT", "Agent", 10), added("VIP", " Key customer ", 20));
        assertThat(made.findValuesAsString("code")).containsExactly("AGENT", "VIP");
        change(acme, changed(made.get(0), "Overseas agent", true));
        assertThat(done("GET", GROUPS + "/choices", acme, null).findValuesAsString("name")).containsExactly("Overseas agent", "Key customer");
        assertThat(done("GET", GROUPS + "/choices", globex, null)).isEqualTo(before);
    }

    @Test
    void ac2AnAddedChoiceIsOfferedInItsOrder() throws Exception {
        String admin = administrator("acme");
        assertThat(offered(admin).toString()).isEqualTo("[]");
        add(admin, added("LAST", "Last", 30), added("B", "Second", 10), added("A", "First", 10));
        assertThat(offered(admin).toString()).isEqualTo("[{\"code\":\"A\",\"name\":\"First\",\"active\":true},{\"code\":\"B\",\"name\":\"Second\",\"active\":true},"
                + "{\"code\":\"LAST\",\"name\":\"Last\",\"active\":true}]");
        // A form needs no right for the lists, and a screen without such a field has no choices.
        assertThat(offered(userWith("acme", "cho-reader", "UTC", "partner:read"))).hasSize(3);
        assertThat(done("GET", "/api/settings/ADM_ORG_OFC", userWith("acme", "cho-office", "UTC", "office:read"), null).path("choices").toString()).isEqualTo("{}");
    }

    @Test
    void ac3AFixedListTakesNoNewChoiceAndKeepsAnActiveOne() throws Exception {
        String admin = administrator("acme");
        release("test-fixed", "PREPAID", "Prepaid", "Trả trước", 10);
        release("test-fixed", "COLLECT", "Collect", "Trả sau", 20);
        var rows = done("GET", FIXED + "/choices", admin, null);
        assertThat(wrong(400, FIXED + "/changes", admin, changes(added("OTHER", "Other", 30), "", ""))).containsExactly("added[0].code listFixed");
        assertThat(wrong(400, FIXED + "/changes", admin, changes("", changed(rows.get(0), "Prepaid", false) + "," + changed(rows.get(1), "Collect", false), "")))
                .containsExactly("changed[0].active lastChoice", "changed[1].active lastChoice");
        assertThat(wrong(400, FIXED + "/changes", admin, changes("", "", deleted(rows.get(0))))).containsExactly("deleted[0].code invalid");

        done("POST", FIXED + "/changes", admin, changes("", changed(rows.get(0), "Paid before", false), ""));
        assertThat(wrong(400, FIXED + "/changes", admin, changes("", changed(rows.get(1), "Collect", false), ""))).containsExactly("changed[0].active lastChoice");
        var offered = done("GET", "/api/settings/MDM_LOC_LCN", admin, null).path("choices").path("testChoice");
        assertThat(offered.get(0).toString()).isEqualTo("{\"code\":\"PREPAID\",\"name\":\"Paid before\",\"active\":false}");
    }

    @Test
    void ac4AUsedChoiceIsMadeInactiveInsteadOfDeleted() throws Exception {
        String admin = administrator("acme");
        var made = add(admin, added("USED", "Used", 10), added("FREE", "Free", 20));
        done("POST", "/api/partners", admin, partner("CHO-AC4", "x", "USED", 0));
        var refused = call("POST", GROUPS + "/changes", admin, changes("", "", deleted(made.get(1)) + "," + deleted(made.get(0))));
        assertThat(fields(refused)).containsExactly("deleted[1].code choiceInUse");
        assertThat(refused.body().path("fields").get(0).path("message").asString()).isEqualTo("A record has this choice. Make it inactive instead.");
        assertThat(done("GET", GROUPS + "/choices", admin, null)).as("nothing of it is saved").hasSize(2);
        done("POST", GROUPS + "/changes", admin, changes("", "", deleted(made.get(1))));

        change(admin, changed(made.get(0), "Used", false));
        assertThat(offered(admin).toString()).isEqualTo("[{\"code\":\"USED\",\"name\":\"Used\",\"active\":false}]");
        assertThat(wrong(400, "/api/partners", admin, partner("CHO-AC4-NEW", "x", "USED", 0))).containsExactly("partnerGroup invalid");
    }

    @Test
    void ac5ARecordKeepsAnInactiveChoice() throws Exception {
        String admin = administrator("acme");
        var made = add(admin, added("OLD", "Old group", 10));
        var stored = done("POST", "/api/partners", admin, partner("CHO-AC5", "Before", "OLD", 0));
        assertThat(stored.path("partnerGroup").asString()).isEqualTo("OLD");
        change(admin, changed(made.get(0), "Old group", false));

        String path = "/api/partners/" + stored.path("id").asLong();
        var renamed = done("PUT", path, admin, partner("CHO-AC5", "After", "OLD", 0));
        assertThat(renamed.path("name").asString() + " " + renamed.path("partnerGroup").asString()).isEqualTo("After OLD");
        // Once it is given up, it cannot come back. As with the other fields, leaving it out empties it.
        assertThat(done("PUT", path, admin, "{\"code\":\"CHO-AC5\",\"name\":\"After\",\"active\":true,\"version\":1}").path("partnerGroup").isNull()).isTrue();
        assertThat(fields(call("PUT", path, admin, partner("CHO-AC5", "After", "OLD", 2)))).containsExactly("partnerGroup invalid");
    }

    @Test
    void ac6EverybodyReadsTheirLanguage() throws Exception {
        String admin = administrator("acme");
        add(admin, "{\"code\":\"AGENT\",\"name\":\"Agent\",\"names\":{\"vi\":\"Đại lý\"},\"sortOrder\":10,\"active\":true}", added("PLAIN", "Plain", 20));
        for (var expected : Map.of("en", List.of("Agent", "Plain"), "vi", List.of("Đại lý", "Plain")).entrySet()) {
            var reply = callAt(port, "GET", "/api/settings/MDM_CMP_PTN", admin, null, Map.of("Accept-Language", expected.getKey()));
            assertThat(reply.body().path("data").path("choices").path("partnerGroup").findValuesAsString("name")).isEqualTo(expected.getValue());
        }
        assertThat(wrong(400, GROUPS + "/changes", admin,
                changes("{\"code\":\"X\",\"name\":\"X\",\"names\":{\"fr\":\"X\"},\"sortOrder\":1,\"active\":true}", "", ""))).containsExactly("added[0].names SupportedLanguage");
        var lists = callAt(port, "GET", "/api/choice-lists", admin, null, Map.of("Accept-Language", "vi")).body().path("data");
        assertThat(lists.findValuesAsString("name")).contains("Nhóm đối tác");
    }

    @Test
    void ac7AnUnknownCodeNamesTheField() throws Exception {
        String admin = administrator("acme");
        release("test-fixed", "ELSEWHERE", "Of another list", "x", 10);
        for (String unknown : new String[] {"NOBODY", "ELSEWHERE"}) {
            assertThat(wrong(400, "/api/partners", admin, partner("CHO-AC7", "x", unknown, 0))).containsExactly("partnerGroup invalid");
        }
        long id = done("POST", "/api/partners", admin, partner("CHO-AC7", "x", null, 0)).path("id").asLong();
        assertThat(fields(call("PUT", "/api/partners/" + id, admin, partner("CHO-AC7", "x", "NOBODY", 0)))).containsExactly("partnerGroup invalid");
        assertThat(wrong(400, "/api/partners", admin, partner("CHO-AC7-2", "x", "A".repeat(21), 0))).containsExactly("partnerGroup Size");
    }

    @Test
    void ac8EachCallNeedsItsRight() throws Exception {
        String reader = userWith("acme", "cho-reads", "UTC", "choice-list:read");
        done("GET", "/api/choice-lists", reader, null);
        done("GET", GROUPS + "/choices", reader, null);
        refused(403, "forbidden", "POST", GROUPS + "/changes", reader, changes(added("X", "X", 1), "", ""));
        String nobody = userWith("acme", "cho-nobody", "UTC", "partner:read", "partner:write");
        refused(403, "forbidden", "GET", "/api/choice-lists", nobody, null);
        refused(403, "forbidden", "GET", GROUPS + "/choices", nobody, null);
    }

    @Test
    void ac9TheHistoryHasBothNamesAndRecordsKeepTheCode() throws Exception {
        String admin = administrator("acme");
        var made = add(admin, added("HIST", "Old name", 10));
        long partner = done("POST", "/api/partners", admin, partner("CHO-AC9", "x", "HIST", 0)).path("id").asLong();
        change(admin, changed(made.get(0), "New name", true));
        var change = TenantContext.call("acme", () -> jdbc.sql("""
                select login_id || ' ' || (changes ->> 'name') from common.change_log
                where entity = 'Choice' and record_code = 'HIST' and action = 'UPDATE' and at > now() - interval '5 minutes'""").query(String.class).list());
        assertThat(change).singleElement().asString().startsWith("cho-admin ").contains("Old name").contains("New name");
        assertThat(done("GET", "/api/partners/" + partner, admin, null).path("partnerGroup").asString()).isEqualTo("HIST");
    }

    @Test
    void ac10AReleaseAddsAChoiceAndKeepsWhatTheCompanyChanged() throws Exception {
        String admin = administrator("acme");
        release("partner-group", "AGENT", "Overseas agent", "Đại lý nước ngoài", 10);
        add(admin, added("SAME", "Ours", 5));
        var agent = done("GET", GROUPS + "/choices", admin, null).get(1);
        change(admin, changed(agent, "Our agent", false));
        assertThat(wrong(400, GROUPS + "/changes", admin, changes("", "", "{\"id\":%d,\"version\":1}".formatted(agent.path("id").asLong())))).as("rule 5")
                .containsExactly("deleted[0].code invalid");

        release("partner-group", "AGENT", "Overseas agent", "Đại lý nước ngoài", 90);
        release("partner-group", "SAME", "Theirs", "x", 90);
        release("partner-group", "NEWONE", "New one", "Nhóm mới", 60);
        var now = done("GET", GROUPS + "/choices", admin, null).valueStream().map(row -> "%s %s %d %b %b".formatted(row.path("code").asString(), row.path("name").asString(),
                row.path("sortOrder").asInt(), row.path("active").asBoolean(), row.path("product").asBoolean())).toList();
        assertThat(now).containsExactly("SAME Ours 5 true true", "AGENT Our agent 10 false true", "NEWONE New one 60 true true");
    }

    @Test
    void everythingThatIsWrongIsSaidAtItsRow() throws Exception {
        String admin = administrator("acme");
        var made = add(admin, added("ONE", "One", 10), added("TWO", "Two", 20));
        // The code of one that is deleted in the same save is not free either.
        assertThat(wrong(400, GROUPS + "/changes", admin, changes(added("NEW", "x", 1) + "," + added("NEW", "x", 1) + "," + added("TWO", "x", 1),
                "{\"id\":0,\"name\":\"x\",\"names\":{},\"sortOrder\":1,\"active\":true,\"version\":0}", deleted(made.get(1)) + ",{\"id\":0,\"version\":0}")))
                .containsExactly("added[1].code inUse", "added[2].code inUse", "changed[0].id invalid", "deleted[1].code invalid");
        assertThat(wrong(400, GROUPS + "/changes", admin, changes(added("small", "x", 1), "", ""))).containsExactly("added[0].code Pattern");
        assertThat(wrong(400, GROUPS + "/changes", admin, changes(added("X", " ", -1), "", "")))
                .containsExactlyInAnyOrder("added[0].name NotBlank", "added[0].sortOrder PositiveOrZero");

        change(admin, changed(made.get(0), "Faster", true));
        assertThat(wrong(409, GROUPS + "/changes", admin, changes(added("LATE", "x", 1), changed(made.get(0), "Late", true), ""))).containsExactly("changed[0].version staleVersion");
        assertThat(wrong(409, GROUPS + "/changes", admin, changes("", "", deleted(made.get(0))))).containsExactly("deleted[0].version staleVersion");
        assertThat(done("GET", GROUPS + "/choices", admin, null).findValuesAsString("name")).containsExactly("Faster", "Two");
    }

    /** Rule 9. The package of this company has partners only. */
    @Test
    void aListWithoutAScreenInThePackageIsNotShown() throws Exception {
        String acme = administrator("acme");
        assertThat(done("GET", "/api/choice-lists", acme, null).toString()).isEqualTo("[{\"code\":\"test-fixed\",\"name\":\"Fixed list of the tests\",\"kind\":\"FIXED\","
                + "\"screens\":[\"Locations\"]},{\"code\":\"partner-group\",\"name\":\"Partner group\",\"kind\":\"OPEN\",\"screens\":[\"Trade partners\"]}]");
        refused(404, "notFound", "GET", "/api/choice-lists/nothing/choices", acme, null);

        open("choosy", 5, null);
        String admin = administrator("choosy");
        assertThat(done("GET", "/api/choice-lists", admin, null).findValuesAsString("code")).containsExactly("partner-group");
        refused(404, "notFound", "GET", FIXED + "/choices", admin, null);
        refused(404, "notFound", "POST", FIXED + "/changes", admin, changes("", "", ""));
    }

    @Test
    void partnersAreFilteredByTheirGroup() throws Exception {
        String admin = administrator("acme");
        add(admin, added("ONE", "One", 10), added("TWO", "Two", 20));
        for (String made : new String[] {"CHF-1 ONE", "CHF-2 ONE", "CHF-3 TWO"}) {
            done("POST", "/api/partners", admin, partner(made.split(" ")[0], "Filter", made.split(" ")[1], 0));
        }
        done("POST", "/api/partners", admin, partner("CHF-4", "Filter", null, 0));
        assertThat(found(admin, "partnerGroup=ONE")).containsExactly("CHF-1", "CHF-2");
        assertThat(found(admin, "partnerGroup=ONE&q=chf-2")).containsExactly("CHF-2");
        assertThat(found(admin, "partnerGroup=ONE&q=filter&page=1&size=1")).containsExactly("CHF-2");
        assertThat(found(admin, "partnerGroup=&q=CHF-")).hasSize(4);
        assertThat(found(admin, "partnerGroup=NOBODY")).isEmpty();
        refused(400, "validation", "GET", "/api/partners?partnerGroup=" + "A".repeat(21), admin, null);
    }

    private List<String> found(String token, String query) throws Exception {
        return done("GET", "/api/partners?" + query, token, null).findValuesAsString("code");
    }

    @Test
    void aCompanyCanRequireOrHideTheGroup() throws Exception {
        String admin = administrator("acme");
        add(admin, added("ONE", "One", 10));
        String option = "/api/options/MDM_CMP_PTN/field.partnerGroup.use";
        done("PUT", option, admin, "{\"value\":\"required\"}");
        assertThat(wrong(400, "/api/partners", admin, partner("CHO-REQ", "x", null, 0))).containsExactly("partnerGroup NotNull");
        done("POST", "/api/partners", admin, partner("CHO-REQ", "x", "ONE", 0));
        done("PUT", option, admin, "{\"value\":\"hidden\"}");
        done("POST", "/api/partners", admin, partner("CHO-HID", "x", null, 0));
    }

    /** Holds what the statements change, starts the call, and commits only once the call waits for it. */
    private Reply during(List<String> statements, String path, String token, String body) throws Exception {
        try (var db = DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/cargopilot_acme", "cargopilot", "cargopilot");
                var statement = db.createStatement()) {
            db.setAutoCommit(false);
            for (String one : statements) {
                statement.execute(one);
            }
            var answer = CompletableFuture.supplyAsync(() -> {
                try {
                    return call("POST", path, token, body);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }, task -> Thread.ofVirtual().start(task));
            var deadline = Instant.now().plusSeconds(20);
            long waiting = 0;
            while (waiting == 0 && Instant.now().isBefore(deadline)) {
                Thread.sleep(50);
                waiting = TenantContext.call("acme", () -> jdbc.sql("select count(*) from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'")
                        .query(Long.class).single());
            }
            db.commit();
            assertThat(waiting).as("the call waited").isEqualTo(1);
            return answer.join();
        }
    }

    @Test
    void aChoiceCannotBeDeletedWhileAPartnerIsSavedWithIt() throws Exception {
        String admin = administrator("acme");
        var row = add(admin, added("RACE", "Race", 10)).get(0);
        var delete = during(List.of("select 1 from platform.choice where code = 'RACE' for share",
                "insert into master.trade_partner (code, name, partner_group, created_by, created_at, updated_by, updated_at) values ('CHO-RACE', 'x', 'RACE', 'x', now(), 'x', now())"),
                GROUPS + "/changes", admin, changes("", "", deleted(row)));
        assertThat(fields(delete)).containsExactly("deleted[0].code choiceInUse");

        sql("acme", "update master.trade_partner set partner_group = null where partner_group = 'RACE'");
        var save = during(List.of("delete from platform.choice where code = 'RACE'"), "/api/partners", admin, partner("CHO-RACE-2", "x", "RACE", 0));
        assertThat(fields(save)).containsExactly("partnerGroup invalid");
    }

    @Test
    void theSecondOfTwoAdministratorsWhoAddTheSameCodeIsToldWhere() throws Exception {
        String admin = administrator("acme");
        add(admin, added("FIRST", "First", 10));
        var second = during(List.of("select 1 from platform.choice where list_code = 'partner-group' for update", RELEASE.formatted("partner-group", "BOTH", "x", "x", 20)),
                GROUPS + "/changes", admin, changes(added("OTHER", "x", 30) + "," + added("BOTH", "x", 30), "", ""));
        assertThat(fields(second)).containsExactly("added[1].code inUse");
    }

    /** The choices come with the settings of a screen, and a save reads the field from the record. The invented field of the tests has none. */
    @Test
    void everyFieldWithAListIsKnownToItsScreenAndItsRecord() throws Exception {
        try (var files = Files.walk(Path.of("../modules"))) {
            var real = files.filter(file -> file.toString().replace('\\', '/').matches(".*/src/main/resources/choice-lists/[^/]+\\.yml")).map(FileSystemResource::new).toArray(Resource[]::new);
            var lists = ChoiceListFiles.read(real).lists();
            assertThat(lists).containsKey("partner-group");
            lists.values().forEach(list -> list.fields().forEach((program, fields) -> {
                assertThat(settings.places()).containsKey(program);
                fields.forEach(field -> assertThat(records.of(program).orElseThrow().find(field)).as(program + "." + field).isPresent());
            }));
        }
    }

    @Test
    void aWrongFileStopsTheStart() {
        for (var wrong : Map.of("{ kind: loose, fields: { A: [x] } }", "loose", "{ fields: { A: [x] } }", "needs a kind", "{ kind: open }", "no field",
                "{ kind: open, fields: { A: [] } }", "no field in A", "{ kind: open, fields: { A: [x, x] } }", "two lists").entrySet()) {
            assertThatThrownBy(() -> ChoiceListFiles.read(new ByteArrayResource(("lists:\n  one: " + wrong.getKey()).getBytes(StandardCharsets.UTF_8))))
                    .hasMessageContaining(wrong.getValue());
        }
    }
}
