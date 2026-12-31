package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.platform.CompanyTest;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** What options do before and after a save, on the orders of the demo. AC numbers: app-document/02-design/option-effects.md. */
class DemoOrdersTest extends CompanyTest {
    private static final String ORDERS = "/api/demo-orders";
    private static final AtomicInteger NEXT = new AtomicInteger();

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
        // It keeps the choice that it was made with, and one without tax goes with its task.
        String untaxed = ORDERS + "/" + done("POST", ORDERS, acme, order("")).path("id").asLong();
        refused(409, "staleVersion", "DELETE", untaxed + "?version=7", acme, null);
        refused(403, "forbidden", "DELETE", untaxed + "?version=0", userWith("acme", "demo-keeper", "UTC", "demo-form:read", "demo-grid:write"), null);
        assertThat(call("DELETE", untaxed + "?version=0", acme, null).status()).isEqualTo(204);
        refused(404, "notFound", "DELETE", untaxed + "?version=0", acme, null);
        choose("acme", "");
        assertThat(call("DELETE", taxed + "?version=0", acme, null).status()).isEqualTo(400);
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
}
