package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.platform.CompanyTest;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** The large screen of the option demo: a bill of lading with containers and charges. Every option is tried for one record, so the companies stay as they are. */
class DemoBlTest extends CompanyTest {
    private static final String BLS = "/api/demo-bls";
    private static final AtomicInteger NEXT = new AtomicInteger();

    private String acme;

    @BeforeEach
    void signIn() throws Exception {
        acme = token("acme", "admin");
    }

    /** @param more fields beside the usual ones, such as {@code "consignee":"Echo"} */
    private static String bl(String more) {
        return """
                {"number":"B-%d","customer":"Delta","packages":3,"weightKg":"30","volumeCbm":"1.5","version":0,
                "containers":[{"number":"TCLU1234567","type":"40HC","packages":10,"weightKg":"100.250","volumeCbm":"2"},{"number":"TCLU7654321","packages":5,"weightKg":"50","volumeCbm":"1.125"}],
                "charges":[{"description":"Ocean freight","amount":"1000","vatPercent":"10"}],"costs":[{"description":"Carrier","amount":"700"}]%s}
                """.formatted(NEXT.incrementAndGet(), more.isEmpty() ? "" : "," + more);
    }

    private static String tried(String choices) {
        return "\"tried\":{" + choices + "}";
    }

    private static String said(Reply reply) {
        var said = new ArrayList<String>();
        reply.body().path("fields").forEach(field -> said.add(field.path("name").asString() + " " + field.path("code").asString()));
        return reply.status() + " " + said;
    }

    private static String amounts(JsonNode bl) {
        return bl.path("receivable").asString() + " " + bl.path("tax").asString() + " " + bl.path("payable").asString() + " " + bl.path("profit").asString();
    }

    private static String cargo(JsonNode bl) {
        return bl.path("packages").asInt() + " " + bl.path("weightKg").asString() + " " + bl.path("volumeCbm").asString();
    }

    @Test
    void everyFieldComesBackAndCanBeChanged() throws Exception {
        String body = bl("\"masterNumber\":\"M1\",\"kind\":\"SEAWAY\",\"term\":\"COLLECT\",\"departure\":\"2027-01-05\",\"arrival\":\"2027-02-01\",\"marks\":\"1/10\",\"goods\":\"Shoes\"");
        var made = done("POST", BLS, acme, body);
        String path = BLS + "/" + made.path("id").asLong();
        assertThat(done("GET", path, acme, null)).isEqualTo(made);
        assertThat(made.path("kind").asString() + made.path("term").asString() + made.path("departure").asString() + made.path("marks").asString()).isEqualTo("SEAWAYCOLLECT2027-01-051/10");
        assertThat(cargo(made)).isEqualTo("3 30 1.5");
        assertThat(amounts(made)).isEqualTo("1000.00 0.00 700.00 300.00");
        assertThat(made.path("containers").get(0).path("weightKg").asString()).isEqualTo("100.25");

        var changed = done("PUT", path, acme, body.replace("Delta", "Golf").replace("\"700\"", "\"800\""));
        assertThat(changed.path("customer").asString() + " " + changed.path("profit").asString()).isEqualTo("Golf 200.00");
        assertThat(done("GET", BLS + "?q=" + made.path("number").asString(), acme, null)).hasSize(1);
        refused(409, "staleVersion", "PUT", path, acme, body);
        assertThat(call("DELETE", path + "?version=1", acme, null).status()).isEqualTo(204);
        refused(404, "notFound", "GET", path, acme, null);
    }

    @Test
    void aWrongLineAndAnArrivalBeforeTheDepartureAreRefusedAtTheirField() throws Exception {
        assertThat(said(call("POST", BLS, acme, bl("").replace("TCLU7654321", " ")))).isEqualTo("400 [containers[1].number NotBlank]");
        assertThat(said(call("POST", BLS, acme, bl("\"departure\":\"2027-02-01\",\"arrival\":\"2027-01-05\"")))).isEqualTo("400 [arrival beforeDeparture]");
        assertThat(said(call("POST", BLS, acme, bl("").replaceFirst("\"B-\\d+\"", "null")))).isEqualTo("400 [number NotNull]");
    }

    @Test
    void theSystemGivesTheNumberAndFillsInTheParties() throws Exception {
        String choices = tried("\"bl.number\":\"GIVEN\",\"bl.parties\":\"FILLED\"");
        var made = done("POST", BLS, acme, bl("\"consignee\":\"Echo\"," + choices));
        assertThat(made.path("number").asString()).startsWith("HBL-");
        assertThat(made.path("shipper").asString() + " " + made.path("notifyParty").asString()).isEqualTo("Delta Echo");
        assertThat(done("POST", BLS, acme, bl("\"shipper\":\"Foxtrot\"," + choices)).path("shipper").asString()).isEqualTo("Foxtrot");
    }

    @Test
    void theContainersAreAddedUpAndTaxIsWorkedOut() throws Exception {
        var made = done("POST", BLS, acme, bl(tried("\"bl.totals\":\"CONTAINERS\",\"bl.tax\":\"VAT\"")));
        assertThat(cargo(made)).isEqualTo("15 150.25 3.125");
        // Only what the customer is charged has the tax, and it is no profit.
        assertThat(amounts(made)).isEqualTo("1000.00 100.00 700.00 300.00");
        // It keeps both choices, which the company itself does not have.
        var changed = done("PUT", BLS + "/" + made.path("id").asLong(), acme, bl("").replace("\"1000\"", "\"2000\""));
        assertThat(cargo(changed) + " " + changed.path("tax").asString()).isEqualTo("15 150.25 3.125 200.00");
    }

    @Test
    void whatCustomsAskForIsRequired() throws Exception {
        String choices = tried("\"bl.customs\":\"COMPLETE\"");
        assertThat(said(call("POST", BLS, acme, bl(choices)))).isEqualTo("400 [consignee NotNull, discharge NotNull, commodity NotNull]");
        assertThat(call("POST", BLS, acme, bl("\"consignee\":\"Echo\",\"discharge\":\"Manzanillo\",\"commodity\":\"Shoes\"," + choices)).status()).isEqualTo(201);
    }

    @Test
    void aDayFarFromTodayAsksOrIsRefused() throws Exception {
        String far = "\"departure\":\"" + LocalDate.now(ZoneOffset.UTC).plusDays(181) + "\",";
        String near = "\"departure\":\"" + LocalDate.now(ZoneOffset.UTC).plusDays(179) + "\",";
        String warn = tried("\"bl.dates\":\"WARN\"");
        String refuse = tried("\"bl.dates\":\"REFUSE\"");
        assertThat(said(call("POST", BLS, acme, bl(far + warn)))).isEqualTo("409 [departure farDay]");
        assertThat(callAt(port, "POST", BLS, acme, bl(far + warn), Map.of("Accepted-Warnings", "farDay")).status()).isEqualTo(201);
        assertThat(said(call("POST", BLS, acme, bl(far + refuse)))).isEqualTo("400 [departure farDay]");
        assertThat(call("POST", BLS, acme, bl(near + refuse)).status()).isEqualTo(201);
        assertThat(call("POST", BLS, acme, bl(far + tried("\"bl.dates\":\"FREE\""))).status()).isEqualTo(201);
    }

    @Test
    void onlyItsOwnOptionsAreTriedAndOnlyWithTheRight() throws Exception {
        var made = done("POST", BLS, acme, bl(tried("\"demo.tax\":\"VAT\",\"bl.parts\":\"SHORT\"")));
        assertThat(made.path("choices").has("demo.tax") + " " + made.path("choices").has("bl.parts")).isEqualTo("false false");
        assertThat(done("GET", BLS + "/options", acme, null).findValuesAsString("name")).contains("bl.number", "bl.parts").noneMatch(name -> name.startsWith("demo."));
        refused(403, "forbidden", "POST", BLS, userWith("acme", "demo-bl-reader", "UTC", "demo-bl:read"), bl(""));
    }
}
