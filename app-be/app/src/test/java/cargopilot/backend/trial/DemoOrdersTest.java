package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.CompanyTest;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** What options do before and after a save, on the orders of the demo. AC numbers: app-document/02-design/option-effects.md. */
class DemoOrdersTest extends CompanyTest {
    private static final String ORDERS = "/api/demo-orders";
    private static final AtomicInteger NEXT = new AtomicInteger();

    @Autowired
    JdbcClient jdbc;

    private String system;
    private String acme;
    private String globex;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
        acme = token("acme", "admin");
        globex = tokenFor("globex", "admin");
    }

    /** The other tests share the companies. */
    @AfterEach
    void followTheProduct() throws Exception {
        choose("acme", "");
    }

    private void choose(String tenant, String values) throws Exception {
        String path = "/api/system/tenants/" + tenant + "/logic";
        done("PUT", path, system, "{\"version\":%d,\"values\":{%s}}".formatted(done("GET", path, system, null).path("version").asInt(), values));
    }

    /** @param more fields beside the usual ones, such as {@code "port":"Hai Phong"} */
    private static String order(String more) {
        return "{\"number\":\"D-%d\",\"customer\":\"Delta\",\"lines\":[{\"description\":\"Freight\",\"amount\":\"1000.00\",\"vatPercent\":\"10\"}],\"version\":0%s}"
                .formatted(NEXT.incrementAndGet(), more.isEmpty() ? "" : "," + more);
    }

    private static String said(Reply reply) {
        var said = new ArrayList<String>();
        reply.body().path("fields").forEach(field -> said.add(field.path("name").asString() + " " + field.path("code").asString()));
        return reply.status() + " " + said;
    }

    private static String amounts(JsonNode order) {
        return order.path("net").asString() + "+" + order.path("tax").asString() + "-" + order.path("withheld").asString() + "=" + order.path("total").asString();
    }

    @Test
    void ac1ACompanyStartsWithWhatIsUsualInItsCountryAndCanChooseOtherwise() throws Exception {
        assertThat(done("GET", "/api/options/choices", globex, null).path("demo.tax").asString()).isEqualTo("IVA");
        assertThat(amounts(done("POST", ORDERS, globex, order("\"taxNumber\":\"RFC1\"")))).isEqualTo("1000.00+100.00-40.00=1060.00");
        assertThat(done("GET", "/api/options/choices", acme, null).path("demo.tax").asString()).isEqualTo("NONE");
        assertThat(amounts(done("POST", ORDERS, acme, order("")))).isEqualTo("1000.00+0.00-0.00=1000.00");
        choose("acme", "\"demo.tax\":\"VAT\"");
        assertThat(done("GET", "/api/options/choices", acme, null).path("demo.tax").asString()).isEqualTo("VAT");
        assertThat(amounts(done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\"")))).isEqualTo("1000.00+100.00-0.00=1100.00");
        assertThat(said(call("POST", ORDERS, acme, order("")))).isEqualTo("400 [taxNumber NotNull]");
    }

    private static String ordersOf(JsonNode logic) {
        var said = new ArrayList<String>();
        logic.path("orders").forEach(order -> {
            // Another demo has an order of its own.
            if (!order.path("record").asString().equals("demo order")) {
                return;
            }
            var steps = new ArrayList<String>();
            order.path("steps").forEach(step -> steps.add(step.path("option").asString().replace("demo.", "")));
            said.add(order.path("record").asString() + " " + steps);
        });
        return String.join(" ", said);
    }

    private Reply setOrders(String orders) throws Exception {
        String path = "/api/system/tenants/acme/logic";
        return call("PUT", path, system, "{\"version\":%d,\"values\":{},\"orders\":{%s}}".formatted(done("GET", path, system, null).path("version").asInt(), orders));
    }

    /** ADR 0041. */
    @Test
    void theOrderOfTheOptionsIsSetForACompany() throws Exception {
        try {
            var set = setOrders("\"demo order\":[\"demo.notify\",\"demo.currency\",\"demo.tax\"]");
            assertThat(set.status()).isEqualTo(200);
            assertThat(ordersOf(set.body().path("data"))).isEqualTo("demo order [notify, currency, tax, note, number, place, foreign, limit, delete]");
            // Whoever only changes choices does not know of the order, and keeps it.
            choose("acme", "\"demo.tax\":\"VAT\"");
            assertThat(ordersOf(done("GET", "/api/system/tenants/acme/logic", system, null))).startsWith("demo order [notify, currency");
            assertThat(amounts(done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\"")))).isEqualTo("1000.00+100.00-0.00=1100.00");
            choose("acme", "\"demo.currency\":\"ANY\",\"demo.limit\":\"REFUSE\"");
            assertThat(said(call("POST", ORDERS, acme, order("\"currency\":\"USD\"")))).isEqualTo("400 [rate NotNull]");
            assertThat(ordersOf(done("GET", "/api/system/tenants/globex/logic", system, null))).startsWith("demo order [note, number");
        } finally {
            assertThat(ordersOf(setOrders("").body().path("data"))).startsWith("demo order [note, number, place, currency, foreign, tax");
        }
    }

    @Test
    void anOrderThatCannotBeIsRefused() throws Exception {
        assertThat(said(setOrders("\"demo order\":[\"demo.tax\",\"demo.currency\"]"))).isEqualTo("400 [orders.demo order stepTooEarly]");
        // The one that it needs is not named, and would run later.
        assertThat(said(setOrders("\"demo order\":[\"demo.tax\"]"))).isEqualTo("400 [orders.demo order stepTooEarly]");
        // It would look at a total that is not there.
        assertThat(said(setOrders("\"demo order\":[\"demo.limit\"]"))).isEqualTo("400 [orders.demo order stepTooEarly]");
        for (String wrong : new String[] {"\"nothing\":[]", "\"demo order\":[\"demo.ask\"]", "\"demo order\":[\"demo.tax\",\"demo.tax\"]", "\"demo order\":[null]", "\"demo order\":null"}) {
            assertThat(said(setOrders(wrong))).as(wrong).startsWith("400 [orders.").endsWith(" invalid]");
        }
    }

    /** Numbers are for the backend, and any user may ask what the screens follow. */
    @Test
    void ac2EverySignedInUserReadsTheNamedChoicesOnly() throws Exception {
        var choices = done("GET", "/api/options/choices", userWith("acme", "demo-nobody", "UTC", "location:read"), null);
        assertThat(choices.path("demo.next").asString() + choices.has("demo.limit-amount")).isEqualTo("STAYfalse");
        refused(401, "unauthenticated", "GET", "/api/options/choices", null, null);
    }

    @Test
    void ac3BeforeSavingAnOptionFillsInAndReplacesAField() throws Exception {
        choose("acme", "\"demo.number\":\"GIVEN\",\"demo.place\":\"PORT\"");
        var made = done("POST", ORDERS, acme, order("\"city\":\"Hanoi\",\"port\":\"Hai Phong\""));
        assertThat(made.path("number").asString()).startsWith("AUTO-");
        assertThat(made.path("city").isNull() + made.path("port").asString()).isEqualTo("trueHai Phong");
        assertThat(said(call("POST", ORDERS, acme, order("\"city\":\"Hanoi\"")))).isEqualTo("400 [port NotNull]");
        choose("acme", "");
        assertThat(said(call("POST", ORDERS, acme, order("").replaceFirst("\"D-\\d+\"", "null")))).isEqualTo("400 [number NotNull]");
    }

    @Test
    void theRateIsAskedOnlyWhereOtherCurrenciesAreAllowed() throws Exception {
        assertThat(done("POST", ORDERS, acme, order("\"currency\":\"USD\"")).path("currency").asString()).isEqualTo("CAD");
        choose("acme", "\"demo.currency\":\"ANY\"");
        assertThat(said(call("POST", ORDERS, acme, order("\"currency\":\"USD\"")))).isEqualTo("400 [rate NotNull]");
        assertThat(done("POST", ORDERS, acme, order("\"currency\":\"USD\",\"rate\":\"1.35\"")).path("localTotal").asString()).isEqualTo("1350.00");
        assertThat(said(call("POST", ORDERS, acme, order("\"currency\":\"XXX\",\"rate\":\"1\"")))).isEqualTo("400 [currency invalid]");
    }

    @Test
    void ac4BeforeSavingAnOptionAsksOrRefuses() throws Exception {
        choose("acme", "\"demo.limit\":\"WARN\",\"demo.limit-amount\":\"900\"");
        assertThat(said(call("POST", ORDERS, acme, order("")))).isEqualTo("409 [customer orderLimit]");
        assertThat(callAt(port, "POST", ORDERS, acme, order(""), Map.of("Accepted-Warnings", "orderLimit")).status()).isEqualTo(201);
        choose("acme", "\"demo.limit\":\"REFUSE\"");
        assertThat(call("POST", ORDERS, acme, order("")).status()).isEqualTo(201);
        choose("acme", "\"demo.limit\":\"REFUSE\",\"demo.limit-amount\":\"900\"");
        assertThat(said(callAt(port, "POST", ORDERS, acme, order(""), Map.of("Accepted-Warnings", "orderLimit")))).isEqualTo("400 [customer orderLimit]");
    }

    @Test
    void ac5AfterSavingAnOptionWritesASecondRecordOnce() throws Exception {
        assertThat(done("POST", ORDERS, acme, order("")).path("tasks").asInt()).isZero();
        choose("acme", "\"demo.notify\":\"ON\"");
        String body = order("");
        var made = done("POST", ORDERS, acme, body);
        assertThat(made.path("tasks").asInt()).isEqualTo(1);
        assertThat(done("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body.replace("Delta", "Echo")).path("tasks").asInt()).isEqualTo(1);
    }

    @Test
    void ac6AnOrderKeepsItsChoicesInTheFormAndInTheTable() throws Exception {
        choose("acme", "\"demo.tax\":\"VAT\"");
        String body = order("\"taxNumber\":\"T1\"");
        long id = done("POST", ORDERS, acme, body).path("id").asLong();
        choose("acme", "\"demo.tax\":\"NONE\"");
        String row = body.replace("1000.00", "2000.00").replaceFirst("\\{", "{\"id\":" + id + ",");
        assertThat(amounts(done("POST", ORDERS + "/changes", acme, "{\"changed\":[" + row + "]}").get(0))).isEqualTo("2000.00+200.00-0.00=2200.00");
        String without = row.replace("\"T1\"", "null").replace("\"version\":0", "\"version\":1");
        assertThat(said(call("POST", ORDERS + "/changes", acme, "{\"changed\":[" + without + "]}"))).isEqualTo("400 [changed[0].taxNumber NotNull]");
        assertThat(done("GET", ORDERS + "?q=" + body.substring(11, body.indexOf(',') - 1), acme, null).get(0).path("choices").path("demo.tax").asString()).isEqualTo("VAT");
    }

    @Test
    void ac9AnOptionKeepsAnOrderFromBeingDeleted() throws Exception {
        choose("acme", "\"demo.tax\":\"VAT\",\"demo.delete\":\"UNTAXED\"");
        String taxed = ORDERS + "/" + done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\"")).path("id").asLong();
        assertThat(said(call("DELETE", taxed + "?version=0", acme, null))).isEqualTo("400 [tax taxedOrder]");
        choose("acme", "\"demo.delete\":\"UNTAXED\",\"demo.notify\":\"ON\"");
        // One without tax goes with its task.
        String untaxed = ORDERS + "/" + done("POST", ORDERS, acme, order("")).path("id").asLong();
        refused(409, "staleVersion", "DELETE", untaxed + "?version=7", acme, null);
        refused(403, "forbidden", "DELETE", untaxed + "?version=0", userWith("acme", "demo-keeper", "UTC", "demo-form:read", "demo-grid:write"), null);
        assertThat(call("DELETE", untaxed + "?version=0", acme, null).status()).isEqualTo(204);
        refused(404, "notFound", "DELETE", untaxed + "?version=0", acme, null);
        // What only allows or refuses follows today, for an order from before too (ADR 0039, point 8).
        choose("acme", "\"demo.tax\":\"VAT\"");
        String older = ORDERS + "/" + done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\"")).path("id").asLong();
        assertThat(call("DELETE", taxed + "?version=0", acme, null).status()).isEqualTo(204);
        choose("acme", "\"demo.delete\":\"UNTAXED\"");
        assertThat(said(call("DELETE", older + "?version=0", acme, null))).isEqualTo("400 [tax taxedOrder]");
    }

    @Test
    void theLimitOfTodayCountsForAStoredOrder() throws Exception {
        choose("acme", "\"demo.limit-amount\":\"900\"");
        String body = order("");
        String path = ORDERS + "/" + done("POST", ORDERS, acme, body).path("id").asLong();
        choose("acme", "\"demo.limit\":\"REFUSE\",\"demo.limit-amount\":\"900\"");
        String raised = body.replace("1000.00", "1000.01");
        assertThat(said(call("PUT", path, acme, raised))).isEqualTo("400 [customer orderLimit]");
        choose("acme", "\"demo.limit-amount\":\"900\"");
        assertThat(call("PUT", path, acme, raised).status()).isEqualTo(200);
    }

    /** It may be older than the limit. */
    @Test
    void anOrderAboveTheLimitCanStillBeCorrectedButNotRaised() throws Exception {
        String body = order("");
        String path = ORDERS + "/" + done("POST", ORDERS, acme, body).path("id").asLong();
        choose("acme", "\"demo.limit\":\"REFUSE\",\"demo.limit-amount\":\"900\"");
        String corrected = body.replace("Delta", "Echo");
        assertThat(done("PUT", path, acme, corrected).path("customer").asString()).isEqualTo("Echo");
        String lowered = corrected.replace("1000.00", "950.00").replace("\"version\":0", "\"version\":1");
        assertThat(done("PUT", path, acme, lowered).path("total").asString()).isEqualTo("950.00");
        assertThat(said(call("PUT", path, acme, lowered.replace("950.00", "950.01").replace("\"version\":1", "\"version\":2")))).isEqualTo("400 [customer orderLimit]");
        assertThat(said(call("POST", path + "/confirm?version=2", acme, null))).isEqualTo("400 [customer orderLimit]");
    }

    /** Beside the table of options a user tries them for one order, also those that follow today. */
    @Test
    void whatWasTriedCountsForThatOrderOnly() throws Exception {
        assertThat(said(call("POST", ORDERS, acme, order("\"tried\":{\"demo.limit\":\"REFUSE\"}").replace("1000.00", "1000.01")))).isEqualTo("400 [customer orderLimit]");
        assertThat(call("POST", ORDERS, acme, order("").replace("1000.00", "1000.01")).status()).isEqualTo(201);
        var tried = done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\",\"tried\":{\"demo.tax\":\"VAT\",\"demo.delete\":\"UNTAXED\"}"));
        assertThat(said(call("DELETE", ORDERS + "/" + tried.path("id").asLong() + "?version=0", acme, null))).isEqualTo("400 [tax taxedOrder]");
        // The log names the choice that counted, not that of the company.
        var free = done("POST", ORDERS, acme, order("\"tried\":{\"demo.limit\":\"WARN\",\"demo.delete\":\"UNTAXED\"}"));
        assertThat(call("DELETE", ORDERS + "/" + free.path("id").asLong() + "?version=0", acme, null).status()).isEqualTo(204);
        assertThat(saveLine("create", free)).contains("demo.limit=WARN").doesNotContain(" ran");
        assertThat(saveLine("delete", free)).contains("demo.delete=UNTAXED");
        // What the company chose for these is not kept.
        assertThat(done("POST", ORDERS, acme, order("")).path("choices").has("demo.delete")).isFalse();
    }

    private static String saveLine(String verb, JsonNode order) throws Exception {
        try (var lines = Files.lines(LOG)) {
            return lines.filter(line -> line.contains(verb + " demo order " + order.path("id").asLong() + ":")).findFirst().orElse("");
        }
    }

    /** ADR 0039, point 3: the step asks the order whether it is its case. */
    @Test
    void anOrderInAnotherCurrencyNeedsANoteWhereTheCompanySaysSo() throws Exception {
        String usd = "\"currency\":\"USD\",\"rate\":\"1.35\"";
        choose("acme", "\"demo.currency\":\"ANY\"");
        assertThat(call("POST", ORDERS, acme, order(usd)).status()).isEqualTo(201);
        choose("acme", "\"demo.currency\":\"ANY\",\"demo.foreign\":\"EXPLAINED\"");
        assertThat(said(call("POST", ORDERS, acme, order(usd)))).isEqualTo("400 [note NotNull]");
        assertThat(call("POST", ORDERS, acme, order(usd + ",\"note\":\"Paid in New York\"")).status()).isEqualTo(201);
        assertThat(call("POST", ORDERS, acme, order("\"currency\":\"CAD\"")).status()).isEqualTo(201);
        // The currency of the company comes from the step before, which has filled it in by then.
        choose("acme", "\"demo.foreign\":\"EXPLAINED\"");
        assertThat(call("POST", ORDERS, acme, order(usd)).status()).isEqualTo(201);
    }

    private String storedNote(JsonNode order) {
        return TenantContext.call("acme", () -> jdbc.sql("select coalesce(note, '-') from trial.demo_order where id = ?").param(order.path("id").asLong()).query(String.class).single());
    }

    private JsonNode listed(JsonNode order) throws Exception {
        return done("GET", ORDERS + "?q=" + order.path("number").asString(), acme, null).get(0);
    }

    /** ADR 0039, point 4: hidden when it is read, and not lost when the form sends the empty field back. */
    @Test
    void aHiddenNoteSurvivesASaveThatSendsItBackEmpty() throws Exception {
        String body = order("\"note\":\"secret\"");
        choose("acme", "\"demo.note\":\"HIDDEN\"");
        var made = done("POST", ORDERS, acme, body);
        assertThat(made.path("note").isNull() + " " + listed(made).path("note").isNull() + " " + storedNote(made)).isEqualTo("true true secret");
        // All else is answered as it is.
        assertThat(made.path("customer").asString() + amounts(made) + made.path("lines").size()).isEqualTo("Delta1000.00+0.00-0.00=1000.001");

        String path = ORDERS + "/" + made.path("id").asLong();
        String empty = body.replace("\"secret\"", "null").replace("Delta", "Echo");
        var changed = done("PUT", path, acme, empty);
        assertThat(changed.path("customer").asString() + changed.path("note").isNull() + storedNote(made)).isEqualTo("Echotruesecret");
        String row = empty.replace("Echo", "Golf").replace("\"version\":0", "\"version\":1").replaceFirst("\\{", "{\"id\":" + made.path("id").asLong() + ",");
        assertThat(done("POST", ORDERS + "/changes", acme, "{\"changed\":[" + row + "]}").get(0).path("note").isNull() + storedNote(made)).isEqualTo("truesecret");
        done("POST", path + "/confirm?version=2", acme, null);
        assertThat(storedNote(made)).isEqualTo("secret");

        // A new one takes its place.
        assertThat(done("PUT", path, acme, body.replace("secret", "other").replace("\"version\":0", "\"version\":3")).path("note").isNull() + storedNote(made)).isEqualTo("trueother");
        // The order keeps the choice. Otherwise a form that was opened before the company chose again would delete the note.
        choose("acme", "");
        assertThat(listed(made).path("note").isNull()).isTrue();
        done("PUT", path, acme, empty.replace("\"version\":0", "\"version\":4"));
        assertThat(storedNote(made)).isEqualTo("other");
    }

    @Test
    void aNoteThatIsShownCanBeEmptied() throws Exception {
        String body = order("\"note\":\"open\"");
        var made = done("POST", ORDERS, acme, body);
        choose("acme", "\"demo.note\":\"HIDDEN\"");
        assertThat(listed(made).path("note").asString()).isEqualTo("open");
        done("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body.replace("\"open\"", "null"));
        assertThat(storedNote(made)).isEqualTo("-");
    }

    /** The hidden note is put back before the next step asks for one. */
    @Test
    void aHiddenNoteStillExplainsAnotherCurrency() throws Exception {
        choose("acme", "\"demo.currency\":\"ANY\",\"demo.foreign\":\"EXPLAINED\",\"demo.note\":\"HIDDEN\"");
        String body = order("\"currency\":\"USD\",\"rate\":\"1.35\",\"note\":\"secret\"");
        var made = done("POST", ORDERS, acme, body);
        assertThat(call("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body.replace("\"secret\"", "null")).status()).isEqualTo(200);
    }

    @Test
    void theDemoAloneTriesOtherChoicesThanTheCompany() throws Exception {
        var tried = done("POST", ORDERS, acme, order("\"taxNumber\":\"T1\",\"tried\":{\"demo.tax\":\"IVA\",\"demo.next\":\"NEW\"}"));
        assertThat(amounts(tried)).isEqualTo("1000.00+100.00-40.00=1060.00");
        assertThat(tried.path("choices").has("demo.next")).isFalse();
        assertThat(said(call("POST", ORDERS, acme, order("\"tried\":{\"demo.tax\":\"SOMEHOW\"}")))).isEqualTo("400 [tried invalid]");
        var options = done("GET", ORDERS + "/options", globex, null);
        assertThat(options.get(0).path("name").asString() + options.get(0).path("initial").asString()).isEqualTo("demo.taxIVA");
        refused(403, "forbidden", "POST", ORDERS, userWith("acme", "demo-reader", "UTC", "demo-form:read", "demo-grid:write"), order(""));
    }

    /** ADR 0043, criteria 1 and 3, by the calls that the screens make. */
    @Test
    void aLineKeepsItsIdAsLongAsItIsSent() throws Exception {
        String body = order("").replace("}],", "},{\"description\":\"Trucking\",\"amount\":\"50\",\"vatPercent\":\"0\"}],");
        var made = done("POST", ORDERS, acme, body);
        long freight = made.path("lines").get(0).path("id").asLong();
        long trucking = made.path("lines").get(1).path("id").asLong();
        String path = ORDERS + "/" + made.path("id").asLong();
        String sent = body.replace("{\"description\":\"Trucking\"", "{\"id\":" + trucking + ",\"description\":\"Trucking\"");
        // The first line is sent without its id, so it is another one.
        var changed = done("PUT", path, acme, sent.replace("\"50\"", "\"60\""));
        assertThat(changed.path("lines").get(0).path("id").asLong()).isNotIn(freight, trucking);
        assertThat(changed.path("lines").get(1).path("id").asLong()).isEqualTo(trucking);
        assertThat(amounts(changed) + " " + changed.path("version").asInt()).isEqualTo("1060.00+0.00-0.00=1060.00 1");
        assertThat(listed(made).path("lines")).isEqualTo(changed.path("lines"));
        // The same line again in the table, whose row names it.
        String wrong = "{\"changed\":[" + sent.replace("\"version\":0", "\"version\":1").replace("{\"description\":\"Freight\"", "{\"id\":" + trucking + ",\"description\":\"Freight\"")
                .replaceFirst("\\{", "{\"id\":" + made.path("id").asLong() + ",") + "]}";
        assertThat(said(call("POST", ORDERS + "/changes", acme, wrong))).isEqualTo("400 [changed[0].lines[1].id invalid]");
    }

    /** Somebody else deleted a line that the table still has. That is no wrong id. */
    @Test
    void anOldRowWhoseLineIsGoneIsToldThatItIsOld() throws Exception {
        String line = "{\"description\":\"Freight\",\"amount\":\"1000.00\",\"vatPercent\":\"10\"}";
        String body = order("");
        var made = done("POST", ORDERS, acme, body.replace(line, line + "," + line));
        String lines = "[" + line.replace("{", "{\"id\":" + made.path("lines").get(0).path("id").asLong() + ",") + "," + line.replace("{", "{\"id\":" + made.path("lines").get(1).path("id").asLong() + ",") + "]";
        done("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body);
        String row = body.replace("[" + line + "]", lines).replaceFirst("\\{", "{\"id\":" + made.path("id").asLong() + ",");
        assertThat(said(call("POST", ORDERS + "/changes", acme, "{\"changed\":[" + row + "]}"))).isEqualTo("409 [changed[0].version staleVersion]");
    }

    /** ADR 0043, criterion 6: adding lines is about their order. The row is written after the answer has left. */
    @Test
    void theActivityOfSavingAnOrderWithLinesNamesTheOrder() throws Exception {
        String body = order("").replace("}],", "},{\"description\":\"Trucking\",\"amount\":\"50\",\"vatPercent\":\"0\"}],");
        var made = done("POST", ORDERS, acme, body);
        done("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body);
        for (int i = 0; i < 60 && activities(made).size() < 2; i++) {
            Thread.sleep(50);
        }
        String number = made.path("number").asString();
        assertThat(activities(made)).containsExactly("POST DemoOrder " + number, "PUT DemoOrder " + number);
    }

    private List<String> activities(JsonNode order) {
        return TenantContext.call("acme", () -> jdbc.sql("select api_method || ' ' || entity || ' ' || record_code from common.activity_log where entity = 'DemoOrder' and record_id = ? order by id")
                .param(order.path("id").asLong()).query(String.class).list());
    }

    /** ADR 0042: only creating has this logic. */
    @Test
    void aNewOrderLeavesOutLinesWithoutAnAmountAndNeedsOneWithAnAmount() throws Exception {
        String free = "{\"description\":\"Documents\",\"amount\":\"0\",\"vatPercent\":\"0\"}";
        String body = order("").replace("\"lines\":[", "\"lines\":[" + free + ",");
        var made = done("POST", ORDERS, acme, body);
        assertThat(made.path("lines").size() + made.path("lines").get(0).path("description").asString() + amounts(made)).isEqualTo("1Freight1000.00+0.00-0.00=1000.00");
        String nothing = order("").replace("1000.00", "0");
        assertThat(said(call("POST", ORDERS, acme, nothing))).isEqualTo("400 [lines[0].amount Positive]");
        // With what the options say, in one answer.
        assertThat(said(call("POST", ORDERS, acme, nothing.replaceFirst("\"D-\\d+\"", "null")))).isEqualTo("400 [lines[0].amount Positive, number NotNull]");
        var changed = done("PUT", ORDERS + "/" + made.path("id").asLong(), acme, body.replace("1000.00", "0"));
        assertThat(changed.path("lines").size() + amounts(changed)).isEqualTo("20.00+0.00-0.00=0.00");
    }
}
