package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.platform.CompanyTest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;

/** Confirm, issue and cancel, the actions of the demo (ADR 0039, point 9). */
class DemoOrderActionsTest extends CompanyTest {
    private static final String ORDERS = "/api/demo-orders";
    private static final AtomicInteger NEXT = new AtomicInteger();

    private String system;
    private String acme;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
        acme = token("acme", "admin");
    }

    /** The other tests share the companies. */
    @AfterEach
    void followTheProduct() throws Exception {
        choose("");
    }

    private void choose(String values) throws Exception {
        String path = "/api/system/tenants/acme/logic";
        done("PUT", path, system, "{\"version\":%d,\"values\":{%s}}".formatted(done("GET", path, system, null).path("version").asInt(), values));
    }

    private static String body(int version) {
        return "{\"number\":\"A-%d\",\"customer\":\"Delta\",\"lines\":[{\"description\":\"Freight\",\"amount\":\"1000.00\",\"vatPercent\":\"10\"}],\"version\":%d}"
                .formatted(NEXT.incrementAndGet(), version);
    }

    private JsonNode made() throws Exception {
        return done("POST", ORDERS, acme, body(0));
    }

    private static String path(JsonNode order) {
        return ORDERS + "/" + order.path("id").asLong();
    }

    private static String call(JsonNode order, String action) {
        return path(order) + "/" + action + "?version=" + order.path("version").asInt();
    }

    private JsonNode run(JsonNode order, String action) throws Exception {
        return done("POST", call(order, action), acme, null);
    }

    /** An order after these actions. */
    private JsonNode after(String... actions) throws Exception {
        var order = made();
        for (String action : actions) {
            order = run(order, action);
        }
        return order;
    }

    private static String said(Reply reply) {
        var said = new ArrayList<String>();
        reply.body().path("fields").forEach(field -> said.add(field.path("name").asString() + " " + field.path("code").asString()));
        return reply.status() + " " + said;
    }

    private String refusalOf(JsonNode order, String action) throws Exception {
        return said(call("POST", call(order, action), acme, null));
    }

    @Test
    void anOrderIsConfirmedIssuedAndCancelled() throws Exception {
        var order = made();
        assertThat(order.path("state").asString() + order.path("invoiceNumber").isNull()).isEqualTo("DRAFTtrue");
        order = run(order, "confirm");
        assertThat(order.path("state").asString() + order.path("invoiceNumber").isNull() + order.path("version").asInt()).isEqualTo("CONFIRMEDtrue1");
        // It is no invoice yet, so it can still be corrected.
        order = done("PUT", path(order), acme, body(1).replace("Delta", "Echo"));
        assertThat(order.path("state").asString() + order.path("customer").asString()).isEqualTo("CONFIRMEDEcho");
        order = run(order, "issue");
        String invoice = order.path("invoiceNumber").asString();
        assertThat(order.path("state").asString() + order.path("version").asInt()).isEqualTo("ISSUED3");
        assertThat(invoice).matches("INV-\\d{5,}");
        assertThat(after("confirm", "issue").path("invoiceNumber").asString()).matches("INV-\\d{5,}").isNotEqualTo(invoice);
        order = run(order, "cancel");
        assertThat(order.path("state").asString() + order.path("invoiceNumber").asString()).isEqualTo("CANCELLED" + invoice);
        assertThat(done("GET", ORDERS + "?q=" + order.path("number").asString(), acme, null).get(0).path("state").asString()).isEqualTo("CANCELLED");
    }

    @Test
    void eachActionIsRefusedInAnyOtherState() throws Exception {
        var from = Map.of("DRAFT", made(), "CONFIRMED", after("confirm"), "ISSUED", after("confirm", "issue"), "CANCELLED", after("cancel"));
        var allowed = List.of("DRAFT confirm", "DRAFT cancel", "CONFIRMED issue", "CONFIRMED cancel", "ISSUED cancel");
        for (var one : from.entrySet()) {
            var order = one.getValue();
            assertThat(order.path("state").asString()).isEqualTo(one.getKey());
            for (String action : List.of("confirm", "issue", "cancel")) {
                if (!allowed.contains(one.getKey() + " " + action)) {
                    assertThat(refusalOf(order, action)).as(one.getKey() + " " + action).isEqualTo("400 [state wrongState]");
                }
            }
            // Nothing was written by what was refused: the version that was seen still counts.
            if (!one.getKey().equals("CANCELLED")) {
                assertThat(run(order, "cancel").path("version").asInt()).isEqualTo(order.path("version").asInt() + 1);
            }
        }
        refused(409, "staleVersion", "POST", call(from.get("DRAFT"), "cancel"), acme, null);
        refused(404, "notFound", "POST", ORDERS + "/0/confirm?version=0", acme, null);
        refused(400, "validation", "POST", ORDERS + "/1/confirm", acme, null);
    }

    /** The answer was lost on its way, and the user presses again (ADR 0023). A stale version would leave the form with an order that is no more. */
    @Test
    void theSameActionAgainGetsTheFirstAnswer() throws Exception {
        var confirmed = after("confirm");
        var key = Map.of("Idempotency-Key", UUID.randomUUID().toString());
        var first = callAt(port, "POST", call(confirmed, "issue"), acme, "{}", key);
        var second = callAt(port, "POST", call(confirmed, "issue"), acme, "{}", key);
        assertThat(first.body().path("data").path("state").asString()).isEqualTo("ISSUED");
        assertThat(second.status() + " " + second.body().path("data")).isEqualTo("200 " + first.body().path("data"));
        refused(409, "staleVersion", "POST", call(confirmed, "issue"), acme, null);
    }

    @Test
    void anIssuedOrCancelledOrderStaysAsItIsInTheFormAndInTheTable() throws Exception {
        for (var order : List.of(after("confirm", "issue"), after("cancel"))) {
            String same = body(order.path("version").asInt());
            assertThat(said(call("PUT", path(order), acme, same))).isEqualTo("400 [state wrongState]");
            var free = made();
            String rows = body(0).replaceFirst("\\{", "{\"id\":" + free.path("id").asLong() + ",") + "," + same.replaceFirst("\\{", "{\"id\":" + order.path("id").asLong() + ",");
            assertThat(said(call("POST", ORDERS + "/changes", acme, "{\"changed\":[" + rows + "]}"))).isEqualTo("400 [changed[1].state wrongState]");
            assertThat(said(call("DELETE", path(order) + "?version=" + order.path("version").asInt(), acme, null))).isEqualTo("400 [state wrongState]");
            assertThat(done("GET", ORDERS + "?q=" + order.path("number").asString(), acme, null).get(0)).isEqualTo(order);
        }
        var confirmed = after("confirm");
        assertThat(call("DELETE", path(confirmed) + "?version=1", acme, null).status()).isEqualTo(204);
    }

    @Test
    void confirmingLooksAtTheLimitOfTodayAndTheOthersDoNot() throws Exception {
        var order = made();
        choose("\"demo.limit\":\"WARN\",\"demo.limit-amount\":\"900\"");
        assertThat(refusalOf(order, "confirm")).isEqualTo("409 [customer orderLimit]");
        var accepted = callAt(port, "POST", call(order, "confirm"), acme, null, Map.of("Accepted-Warnings", "orderLimit"));
        assertThat(accepted.body().path("data").path("state").asString()).isEqualTo("CONFIRMED");
        choose("\"demo.limit\":\"REFUSE\"");
        var second = made();
        choose("\"demo.limit\":\"REFUSE\",\"demo.limit-amount\":\"900\"");
        assertThat(refusalOf(second, "confirm")).isEqualTo("400 [customer orderLimit]");
        assertThat(run(second, "cancel").path("state").asString()).isEqualTo("CANCELLED");
        assertThat(run(accepted.body().path("data"), "issue").path("state").asString()).isEqualTo("ISSUED");
    }

    private List<String> buttons(String token, String program) throws Exception {
        var ids = new ArrayList<String>();
        done("GET", "/api/context", token, null).path("programs").forEach(one -> {
            if (one.path("code").asString().equals(program)) {
                one.path("buttons").forEach(button -> ids.add(button.path("id").asString()));
            }
        });
        return ids;
    }

    /** The buttons are data (ADR 0034): each is a right of its own, on both screens. */
    @Test
    void aRoleHasEachActionOrNot() throws Exception {
        assertThat(buttons(acme, "ACC_OPR_DFM")).containsExactly("confirm-order", "issue-order", "cancel-order");
        assertThat(buttons(acme, "ACC_OPR_DFG")).containsExactly("confirm-order", "issue-order", "cancel-order");
        assertThat(buttons(acme, "ACC_OPR_DGR")).isEmpty();
        String writer = userWith("acme", "demo-writer", "UTC", "demo-form:read", "demo-form:write");
        String confirmer = userWith("acme", "demo-confirmer", "UTC", "demo-lines:read", "demo-lines:confirm-order");
        assertThat(buttons(writer, "ACC_OPR_DFM")).isEmpty();
        assertThat(buttons(confirmer, "ACC_OPR_DFG")).containsExactly("confirm-order");
        var order = made();
        for (String action : List.of("confirm", "issue", "cancel")) {
            refused(403, "forbidden", "POST", call(order, action), writer, null);
        }
        var confirmed = done("POST", call(order, "confirm"), confirmer, null);
        refused(403, "forbidden", "POST", call(confirmed, "issue"), confirmer, null);
        refused(403, "forbidden", "POST", call(confirmed, "cancel"), confirmer, null);
    }

    /** Orders from before the actions. What they kept of an option that follows today now would look like something that was tried. */
    @Test
    void anOlderOrderIsADraftForgetsWhatFollowsTodayAndKeepsItsLines() throws Exception {
        String name = "demo_orders_upgrade";
        var at = TestDatabases.empty(name);
        var database = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/" + name, name, at.password());
        var flyway = Flyway.configure().dataSource(database).schemas("trial").locations("classpath:db/migration/trial");
        flyway.target("3").load().migrate();
        var sql = JdbcClient.create(database);
        sql.sql("""
                insert into trial.demo_order (choices, number, customer, currency, rate, lines, net, tax, withheld, total, local_total, created_by, created_at, updated_by, updated_at)
                values ('{"demo.tax": "VAT", "demo.limit": "REFUSE", "demo.delete": "UNTAXED"}', 'OLD', 'x', 'CAD', 1,
                  '[{"description": "B", "amount": 20.5, "vatPercent": 10}, {"description": "A", "amount": 1000, "vatPercent": 0}]', 0, 0, 0, 0, 0, 'x', now(), 'x', now())""").update();
        flyway.target("latest").load().migrate();
        assertThat(sql.sql("select state || ' ' || choices || ' ' || (invoice_number is null) from trial.demo_order").query(String.class).single()).isEqualTo("DRAFT {\"demo.tax\": \"VAT\"} true");
        assertThat(sql.sql("select place || description || amount || ' ' || vat_percent from trial.demo_order_line order by place").query(String.class).list()).containsExactly("0B20.5000 10.00", "1A1000.0000 0.00");
    }
}
