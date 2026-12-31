package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.platform.CompanyTest;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** What the system administrator chooses for a company, on the trial bill. AC numbers: app-document/02-design/logic-options.md. */
class LogicOptionsOfBillsTest extends CompanyTest {
    private static final String BILLS = "/api/trial-bills";
    private static final String LINES = "{\"description\":\"Freight\",\"amount\":\"100.00\",\"vatPercent\":\"10\"},{\"description\":\"Papers\",\"amount\":\"50.00\",\"vatPercent\":\"8\"}";
    private static final AtomicInteger NEXT = new AtomicInteger();

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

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

    private static String logicOf(String tenant) {
        return "/api/system/tenants/" + tenant + "/logic";
    }

    /** @param values such as {@code "bill.vat":"PER_RATE"} */
    private JsonNode choose(String tenant, String values) throws Exception {
        return done("PUT", logicOf(tenant), system, body(tenant, values));
    }

    private String body(String tenant, String values) throws Exception {
        return "{\"version\":%d,\"values\":{%s}}".formatted(done("GET", logicOf(tenant), system, null).path("version").asInt(), values);
    }

    private long customer(String token) throws Exception {
        return done("POST", "/api/partners", token, "{\"code\":\"BILL-%d\",\"name\":\"x\",\"active\":true,\"version\":0}".formatted(NEXT.incrementAndGet())).path("id").asLong();
    }

    /** @param more fields beside the usual ones, such as {@code "vat":"5"} */
    private static String bill(long customer, String currency, String lines, int version, String more) {
        return "{\"number\":\"B-%d\",\"customerId\":%d,\"billDate\":\"2026-12-01\",\"currency\":%s,\"lines\":[%s],\"version\":%d%s}"
                .formatted(NEXT.incrementAndGet(), customer, currency == null ? "null" : "\"" + currency + "\"", lines, version, more.isEmpty() ? "" : "," + more);
    }

    private static String said(Reply reply) {
        var said = new ArrayList<String>();
        reply.body().path("fields").forEach(field -> said.add(field.path("name").asString() + " " + field.path("code").asString()));
        return reply.status() + " " + said;
    }

    private static String amounts(JsonNode bill) {
        return bill.path("vatWay").asString() + " " + bill.path("vatLines").size() + " " + bill.path("net").asString() + "+" + bill.path("vat").asString() + "=" + bill.path("total").asString();
    }

    @Test
    void ac1ACompanyCalculatesItsWayAndAnotherOneDoesNot() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        assertThat(amounts(done("POST", BILLS, acme, bill(customer(acme), "CAD", LINES, 0, "")))).isEqualTo("PER_RATE 2 150.00+14.00=164.00");
        choose("acme", "\"bill.vat\":\"ONE_LINE\"");
        assertThat(amounts(done("POST", BILLS, acme, bill(customer(acme), "CAD", LINES, 0, "")))).isEqualTo("ONE_LINE 1 150.00+14.00=164.00");
        assertThat(done("GET", BILLS + "/start", acme, null).toString()).isEqualTo("{\"vatWay\":\"ONE_LINE\",\"rateDateFrom\":\"BILL_DATE\",\"localCurrency\":\"CAD\"}");
        long theirs = customer(globex);
        assertThat(amounts(done("POST", BILLS, globex, bill(theirs, "MXN", LINES, 0, "\"vat\":\"3.5\"")))).isEqualTo("BY_HAND 1 150.00+3.50=153.50");
        assertThat(said(call("POST", BILLS, globex, bill(theirs, "MXN", LINES, 0, "")))).isEqualTo("400 [vat NotNull]");
        // What is worked out cannot be typed: it would be lost without a word.
        assertThat(said(call("POST", BILLS, acme, bill(customer(acme), "CAD", LINES, 0, "\"vat\":\"3.5\"")))).isEqualTo("400 [vat workedOut]");
    }

    @Test
    void ac2ABillKeepsTheWayItWasMadeWith() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        long customer = customer(acme);
        var made = done("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, ""));
        choose("acme", "\"bill.vat\":\"BY_HAND\",\"bill.rate-date\":\"DEPARTURE_DATE\"");
        var changed = done("PUT", BILLS + "/" + made.path("id").asLong(), acme, bill(customer, "CAD", LINES.replace("100.00", "200.00"), 0, ""));
        assertThat(amounts(changed)).isEqualTo("PER_RATE 2 250.00+24.00=274.00");
        assertThat(changed.path("rateDateFrom").asString() + changed.path("rateDate").asString()).isEqualTo("BILL_DATE2026-12-01");
        assertThat(said(call("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, "")))).isEqualTo("400 [departureDate NotNull, vat NotNull]");
        var history = done("GET", BILLS + "/" + made.path("id").asLong() + "/history", acme, null);
        assertThat(history).hasSize(2);
        var lines = history.get(0).path("changes").valueStream().filter(change -> change.path("field").asString().equals("lines")).findFirst().orElseThrow();
        assertThat(lines.path("before").get(0).path("amount").asInt() + " " + lines.path("after").get(0).path("amount").asInt()).isEqualTo("100 200");
    }

    /** 100 comes back as 100.00, and is sent like that again. */
    @Test
    void aBillThatIsSavedAgainAsItIsDidNotChange() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        long customer = customer(acme);
        String body = bill(customer, "CAD", LINES.replace("100.00", "100"), 0, "");
        var made = done("POST", BILLS, acme, body);
        String path = BILLS + "/" + made.path("id").asLong();
        assertThat(done("PUT", path, acme, body.replace("\"100\"", "\"100.00\"")).path("version").asInt()).isEqualTo(made.path("version").asInt());
        assertThat(done("GET", path + "/history", acme, null)).hasSize(1);
    }

    @Test
    void whoeverMakesBillsFindsActiveCustomersWithoutTheRightToPartners() throws Exception {
        String clerk = userWith("acme", "bill-clerk", "UTC", "trial-bill:read", "trial-bill:write");
        long customer = customer(acme);
        String code = done("GET", "/api/partners/" + customer, acme, null).path("code").asString();
        assertThat(done("GET", BILLS + "/customers?q=" + code, clerk, null).findValuesAsString("code")).containsExactly(code);
        done("PUT", "/api/partners/" + customer, acme, "{\"code\":\"%s\",\"name\":\"x\",\"active\":false,\"version\":0}".formatted(code));
        assertThat(done("GET", BILLS + "/customers?q=" + code, clerk, null)).isEmpty();
    }

    @Test
    void theDayOfTheRateIsTheChosenOneAndTheRateConverts() throws Exception {
        choose("acme", "\"bill.vat\":\"ONE_LINE\",\"bill.rate-date\":\"DEPARTURE_DATE\"");
        long customer = customer(acme);
        var made = done("POST", BILLS, acme, bill(customer, "USD", LINES, 0, "\"departureDate\":\"2026-12-09\",\"rate\":\"1.35555\""));
        assertThat(made.path("rateDate").asString() + " " + made.path("rate").asString() + " " + made.path("localTotal").asString()).isEqualTo("2026-12-09 1.35555 222.31");
        assertThat(said(call("POST", BILLS, acme, bill(customer, "USD", LINES, 0, "")))).isEqualTo("400 [departureDate NotNull, rate NotNull]");
        // The currency of the company needs no rate, and another one is not taken.
        assertThat(done("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, "\"departureDate\":\"2026-12-09\",\"rate\":\"7\"")).path("localTotal").asString()).isEqualTo("164.00");
        // As it is stored, read back.
        assertThat(done("GET", BILLS + "/" + made.path("id").asLong(), acme, null)).isEqualTo(made);
    }

    @Test
    void ac3WhatIsNoValueIsRefusedAtItsField() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        var reply = call("PUT", logicOf("acme"), system, body("acme", "\"bill.vat\":\"SOMEHOW\",\"bill.credit-limit\":\"-1\",\"bill.colour\":\"RED\",\"bill.credit\":null"));
        assertThat(said(reply)).isEqualTo("400 [values.bill.colour invalid, values.bill.credit invalid, values.bill.credit-limit invalid, values.bill.vat invalid]");
        var options = done("GET", logicOf("acme"), system, null).path("options");
        assertThat(options.findValuesAsString("name")).containsSubsequence("bill.vat", "bill.rate-date", "bill.credit", "bill.credit-limit");
        assertThat(options.get(0).path("value").asString() + options.get(0).path("initial").asString() + options.get(1).path("value").isNull()).isEqualTo("PER_RATEBY_HANDtrue");
        int version = done("GET", logicOf("acme"), system, null).path("version").asInt();
        refused(409, "staleVersion", "PUT", logicOf("acme"), system, "{\"version\":%d,\"values\":{}}".formatted(version - 1));
        refused(404, "notFound", "GET", logicOf("nobody"), system, null);
    }

    @Test
    void ac4TheLogSaysWhatWasBefore() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        choose("acme", "\"bill.vat\":\"PER_RATE\",\"bill.credit-limit\":\"5000.0\"");
        var log = JdbcClient.create(catalog).sql("""
                select tenant_code || ' ' || created_by || ' ' || (before_value::jsonb ->> 'logic') || ' > ' || (after_value::jsonb ->> 'logic') from catalog.audit_log
                where action = 'CHANGE_LOGIC' order by id desc limit 1""");
        String expected = "acme sysadmin bill.vat=PER_RATE > bill.credit-limit=5000, bill.vat=PER_RATE";
        assertThat(log.query(String.class).single()).isEqualTo(expected);
        // Saving the same again is no change.
        choose("acme", "\"bill.vat\":\"PER_RATE\",\"bill.credit-limit\":\"5000\"");
        assertThat(log.query(String.class).single()).isEqualTo(expected);
    }

    @Test
    void ac5TheCompanyReadsItsChoicesAndCannotChangeThem() throws Exception {
        choose("acme", "\"bill.vat\":\"PER_RATE\"");
        var options = done("GET", "/api/options/logic", acme, null);
        assertThat(options.get(0).path("name").asString() + " " + options.get(0).path("value").asString()).isEqualTo("bill.vat PER_RATE");
        assertThat(options.get(0).path("programs").get(0).asString()).isEqualTo("Trial bills");
        assertThat(callAt(port, "GET", "/api/options/logic", acme, null, Map.of("Accept-Language", "vi")).body().path("data").get(0).path("label").asString()).isEqualTo("Cách đưa VAT vào phiếu");
        refused(401, "unauthenticated", "GET", logicOf("acme"), acme, null);
        refused(401, "unauthenticated", "PUT", logicOf("acme"), acme, body("acme", ""));
        assertThat(call("PUT", "/api/options/logic", acme, "{}").status()).isGreaterThanOrEqualTo(400);
        assertThat(call("PUT", "/api/options/logic/bill.vat", acme, "{\"value\":\"BY_HAND\"}").status()).isEqualTo(404);
        refused(403, "forbidden", "GET", "/api/options/logic", userWith("acme", "bill-reader", "UTC", "trial-bill:read"), null);
    }

    @Test
    void ac6AboveTheLimitItAsksOrRefusesAsTheCompanyChose() throws Exception {
        String more = ",\"bill.vat\":\"ONE_LINE\",\"bill.credit-limit\":\"300\"";
        choose("acme", "\"bill.credit\":\"WARN\"" + more);
        long customer = customer(acme);
        var first = done("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, ""));
        String second = bill(customer, "CAD", LINES, 0, "");
        var asked = callAt(port, "POST", BILLS, acme, second, Map.of("Accept-Language", "en"));
        assertThat(said(asked)).isEqualTo("409 [customerId creditLimit]");
        assertThat(asked.body().path("fields").get(0).path("message").asString()).contains("328", "300");
        assertThat(said(callAt(port, "POST", BILLS, acme, second, Map.of("Accepted-Warnings", "3")))).isEqualTo("409 [customerId creditLimit]");
        assertThat(callAt(port, "POST", BILLS, acme, second, Map.of("Accepted-Warnings", "creditLimit")).status()).isEqualTo(201);

        choose("acme", "\"bill.credit\":\"REFUSE\"" + more);
        assertThat(said(callAt(port, "POST", BILLS, acme, bill(customer, "CAD", LINES, 0, ""), Map.of("Accepted-Warnings", "creditLimit")))).isEqualTo("400 [customerId creditLimit]");
        // Above the limit already: what lowers the debt can be saved, what raises it cannot.
        String path = BILLS + "/" + first.path("id").asLong();
        assertThat(call("PUT", path, acme, bill(customer, "CAD", LINES.replace("100.00", "99.00"), 0, "")).status()).isEqualTo(200);
        assertThat(said(call("PUT", path, acme, bill(customer, "CAD", LINES.replace("100.00", "101.00"), 1, "")))).isEqualTo("400 [customerId creditLimit]");
        assertThat(call("POST", BILLS, acme, bill(customer(acme), "CAD", LINES, 0, "")).status()).isEqualTo(201);
    }

    @Test
    void ac7ARuleFillsInWhatIsCalculatedWith() throws Exception {
        String rules = "/api/system/programs/ACC_OPR_TRL/rules";
        choose("acme", "\"bill.vat\":\"ONE_LINE\"");
        long customer = customer(acme);
        String lines = LINES.replace("100.00", "105").replace("50.00", "50");
        String body = bill(customer, null, lines, 0, "\"rate\":\"0.009\"");
        assertThat(said(call("POST", BILLS, acme, body))).isEqualTo("400 [currency NotNull]");
        String fill = "{\"id\":null,\"name\":\"Yen\",\"state\":\"ON\",\"companies\":null,\"action\":\"FILL\",\"field\":\"currency\",\"value\":\"JPY\",\"conditions\":[]}";
        String set = "{\"number\":%d,\"rules\":[%s]}";
        done("PUT", rules, system, set.formatted(done("GET", rules, system, null).path("number").asInt(), fill));
        try {
            assertThat(amounts(done("POST", BILLS, acme, body))).isEqualTo("ONE_LINE 1 155+15=170");
            assertThat(said(call("POST", BILLS, acme, bill(customer, null, LINES.replace("50.00", "50.5"), 0, "\"rate\":\"0.009\"")))).isEqualTo("400 [lines[1].amount decimals]");
        } finally {
            done("PUT", rules, system, set.formatted(done("GET", rules, system, null).path("number").asInt(), ""));
        }
    }

    /** As after going back to an older version. */
    @Test
    void ac8AChoiceThatThisVersionDoesNotKnowNeverCountsAsTheDefault() throws Exception {
        choose("acme", "\"bill.vat\":\"ONE_LINE\"");
        long customer = customer(acme);
        var made = done("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, ""));
        JdbcClient.create(catalog).sql("update catalog.tenant set logic = '{\"bill.vat\": \"NEWER\"}' where code = 'acme'").update();
        // Any change of another company reads the catalog again.
        choose("globex", "\"bill.credit\":\"OFF\"");
        choose("globex", "");
        assertThat(call("POST", BILLS, acme, bill(customer, "CAD", LINES, 0, "\"vat\":\"1\"")).status()).isEqualTo(500);
        assertThat(call("PUT", BILLS + "/" + made.path("id").asLong(), acme, bill(customer, "CAD", LINES, 0, "")).status()).isEqualTo(200);
        assertThat(done("GET", logicOf("acme"), system, null).path("options").get(0).path("value").asString()).isEqualTo("NEWER");
    }

    @Test
    void anOptionOfAnotherVersionStaysWhenOthersAreChanged() throws Exception {
        var catalogDb = JdbcClient.create(catalog);
        catalogDb.sql("update catalog.tenant set logic = '{\"bill.newer\": \"X\"}' where code = 'acme'").update();
        try {
            choose("acme", "\"bill.vat\":\"ONE_LINE\"");
            assertThat(catalogDb.sql("select logic ->> 'bill.newer' || (logic ->> 'bill.vat') from catalog.tenant where code = 'acme'").query(String.class).single()).isEqualTo("XONE_LINE");
        } finally {
            catalogDb.sql("update catalog.tenant set logic = '{}' where code = 'acme'").update();
        }
    }

    @Test
    void whatIsWrongIsSaidTogether() throws Exception {
        choose("acme", "\"bill.vat\":\"ONE_LINE\"");
        assertThat(said(call("POST", BILLS, acme, bill(0, "XXX", LINES, 0, "")))).isEqualTo("400 [customerId invalid, currency invalid, rate NotNull]");
        assertThat(said(call("POST", BILLS, acme, bill(1, "CAD", "", 0, "")))).isEqualTo("400 [lines Size]");
        assertThat(said(call("POST", BILLS, acme, bill(customer(acme), "USD", LINES.replace("100.00", "999999999999"), 0, "\"rate\":\"999999999\"")))).isEqualTo("400 [rate invalid]");
        refused(403, "forbidden", "POST", BILLS, userWith("acme", "bill-reader", "UTC", "trial-bill:read"), bill(1, "CAD", LINES, 0, ""));
    }
}
