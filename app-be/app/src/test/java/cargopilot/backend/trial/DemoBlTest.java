package cargopilot.backend.trial;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.CompanyTest;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;

/** The large screen of the option demo: a bill of lading with containers and freight. Every option is tried for one record, so the companies stay as they are. */
class DemoBlTest extends CompanyTest {
    private static final String BLS = "/api/demo-bls";
    private static final String SEEN = "Seen-Choices";
    private static final AtomicInteger NEXT = new AtomicInteger();

    @Autowired
    JdbcClient jdbc;

    private String acme;

    @BeforeEach
    void signIn() throws Exception {
        acme = token("acme", "admin");
    }

    /** As the screen does: a save and a deletion say by which choices it was drawn. A test that is about them gives its own. */
    @Override
    protected Reply callAt(int port, String method, String path, String token, String body, Map<String, String> headers) throws Exception {
        if (!path.startsWith(BLS) || method.equals("GET") || headers.containsKey(SEEN)) {
            return super.callAt(port, method, path, token, body, headers);
        }
        var saying = new HashMap<>(headers);
        saying.put(SEEN, header(seen(method, path, token, body)));
        return super.callAt(port, method, path, token, body, saying);
    }

    /** What the company chose, then what is tried for a new one, or what a stored one is told to have. */
    private Map<String, String> seen(String method, String path, String token, String body) throws Exception {
        var seen = new TreeMap<String, String>();
        var own = method.equals("POST") ? json.readTree(body).path("tried") : done("GET", path.replaceFirst("[?].*", ""), token, null).path("choices");
        for (var choices : List.of(done("GET", "/api/options/choices?program=ACC_OPR_DBL", token, null), own)) {
            choices.propertyNames().forEach(name -> seen.put(name, choices.path(name).asString()));
        }
        return seen;
    }

    private static String header(Map<String, String> seen) {
        return seen.entrySet().stream().map(one -> one.getKey() + "=" + one.getValue()).collect(Collectors.joining(","));
    }

    private int bills() throws Exception {
        return call("GET", BLS + "?size=1", acme, null).body().path("meta").path("total").asInt();
    }

    /** @param more fields beside the usual ones, such as {@code "consignee":"Echo"} */
    private static String bl(String more) {
        return """
                {"number":"B-%d","customer":"Delta","packages":3,"weightKg":"30","volumeCbm":"1.5","version":0,
                "containers":[{"number":"TCLU1234567","type":"40HC","packages":10,"weightKg":"100.250","volumeCbm":"2"},{"number":"TCLU7654321","packages":5,"weightKg":"50","volumeCbm":"1.125"}],
                "charges":[%s],"agentCharges":[],"costs":[%s]%s}
                """.formatted(NEXT.incrementAndGet(), line("OFR", "BILL", "1000", "1", "\"vatPercent\":\"10\""), line("OFR", "BILL", "700", "1", ""), more.isEmpty() ? "" : "," + more);
    }

    /** One with these lines only, each list as it stands in JSON. */
    private static String freight(String charges, String agentCharges, String costs, String choices) {
        return bl(tried(choices)).replaceFirst("\"charges\":\\[.*],\"agentCharges\":\\[],\"costs\":\\[.*],\"tried\"",
                "\"charges\":[%s],\"agentCharges\":[%s],\"costs\":[%s],\"tried\"".formatted(charges, agentCharges, costs));
    }

    /** @param more cells beside the usual ones, such as {@code "side":"CREDIT"} */
    private static String line(String code, String unit, String rate, String quantity, String more) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"unit\":\"%s\",\"rate\":\"%s\",\"quantity\":\"%s\"%s}".formatted(code, code, unit, rate, quantity, more.isEmpty() ? "" : "," + more);
    }

    private static String byContainer(String code, String type, String quantity, String more) {
        return line(code, "CONTAINER", "100", quantity, "\"containerType\":\"" + type + "\"" + (more.isEmpty() ? "" : "," + more));
    }

    private static String in(String currency, String exchangeRate) {
        return "\"currency\":\"%s\",\"exchangeRate\":\"%s\",\"exchangeDay\":\"2027-01-02\"".formatted(currency, exchangeRate);
    }

    private static String told(JsonNode line, String... cells) {
        return Stream.of(cells).map(cell -> line.path(cell).isNull() ? "-" : line.path(cell).asString()).collect(Collectors.joining(" "));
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
    void theShipperCanBeTheCustomerWhateverWasTyped() throws Exception {
        var made = done("POST", BLS, acme, bl("\"shipper\":\"Foxtrot\",\"consignee\":\"Echo\"," + tried("\"bl.parties\":\"SAME\"")));
        assertThat(made.path("shipper").asString()).isEqualTo("Delta");
        assertThat(made.path("notifyParty").isNull()).isTrue();
    }

    @Test
    void anOriginalIsRefusedWhereNoneIsOfferedUnlessItWasOneBefore() throws Exception {
        String none = tried("\"bl.kind\":\"NO_ORIGINAL\"");
        assertThat(said(call("POST", BLS, acme, bl("\"kind\":\"ORIGINAL\"," + none)))).isEqualTo("400 [kind notOffered]");
        var made = done("POST", BLS, acme, bl("\"kind\":\"SEAWAY\"," + none));
        assertThat(said(call("PUT", BLS + "/" + made.path("id").asLong(), acme, bl("\"kind\":\"ORIGINAL\"")))).isEqualTo("400 [kind notOffered]");
    }

    @Test
    void tooManyPackagesAreRefusedAlsoWhenTheyAreAddedUp() throws Exception {
        assertThat(call("POST", BLS, acme, bl("").replace("\"packages\":3", "\"packages\":1000")).status()).isEqualTo(201);
        assertThat(said(call("POST", BLS, acme, bl("").replace("\"packages\":3", "\"packages\":1001")))).isEqualTo("400 [packages Max]");
        assertThat(said(call("POST", BLS, acme, bl(tried("\"bl.totals\":\"CONTAINERS\"")).replace("\"packages\":10", "\"packages\":996")))).isEqualTo("400 [packages Max]");
    }

    @Test
    void oneIsNeverDeletedWhereTheCompanySaysSo() throws Exception {
        String path = BLS + "/" + done("POST", BLS, acme, bl(tried("\"bl.delete\":\"NEVER\""))).path("id").asLong();
        assertThat(said(call("DELETE", path + "?version=0", acme, null))).isEqualTo("400 [number neverDeleted]");
        assertThat(call("GET", path, acme, null).status()).isEqualTo(200);
    }

    /** ADR 0040, point 7: the screen says by which choices it was drawn. */
    @Test
    void aSaveThatSawOtherSettingsIsRefused() throws Exception {
        String body = bl(tried("\"bl.tax\":\"VAT\""));
        var seen = seen("POST", BLS, acme, body);
        seen.putAll(Map.of("bl.parts", "SHORT", "bl.days", "7"));
        assertThat(callAt(port, "POST", BLS, acme, body, Map.of(SEEN, header(seen))).status()).isEqualTo(201);
        int before = bills();
        for (var other : Map.of("bl.tax", "NONE", "bl.most-packages", "900").entrySet()) {
            var old = new TreeMap<>(seen);
            old.put(other.getKey(), other.getValue());
            assertThat(callAt(port, "POST", BLS, acme, body, Map.of(SEEN, header(old))).body().path("code").asString()).as(other.getKey()).isEqualTo("settingsChanged");
        }
        assertThat(bills()).isEqualTo(before);
    }

    /** A screen whose settings did not load has nothing to say, and one that lost some says too little. */
    @Test
    void aSaveOrDeletionThatDoesNotSayEveryChoiceIsRefusedAndNothingIsWritten() throws Exception {
        var made = done("POST", BLS, acme, bl(""));
        String path = BLS + "/" + made.path("id").asLong();
        int before = bills();
        for (String sent : List.of("", "bl.tax=NONE,bl.totals=TYPED")) {
            for (var save : List.of(List.of("POST", BLS), List.of("PUT", path))) {
                var reply = callAt(port, save.getFirst(), save.getLast(), acme, bl("").replace("Delta", "Golf"), Map.of(SEEN, sent));
                assertThat(reply.status() + " " + reply.body().path("code").asString()).as(save + " " + sent).isEqualTo("409 settingsMissing");
                assertThat(reply.body().path("message").asString()).isEqualTo("Nothing was saved: the settings of this screen were not loaded. Open it again.");
                assertThat(reply.body().path("detail").asString()).contains("bl.number").doesNotContain("bl.parts");
            }
            assertThat(callAt(port, "DELETE", path + "?version=0", acme, null, Map.of(SEEN, sent)).body().path("code").asString()).as("DELETE " + sent).isEqualTo("settingsMissing");
        }
        assertThat(super.callAt(port, "POST", BLS, acme, bl(""), Map.of()).status()).as("no header at all").isEqualTo(409);
        assertThat(bills()).isEqualTo(before);
        assertThat(done("GET", path, acme, null)).isEqualTo(made);
    }

    /** Whether the user was warned is known to the screen alone, so one that was drawn before the company asked for the warning deletes nothing. */
    @Test
    void oneIsNotDeletedByAScreenThatCouldNotWarn() throws Exception {
        String path = BLS + "/" + done("POST", BLS, acme, bl(tried("\"bl.delete\":\"WARNED\""))).path("id").asLong();
        var seen = seen("DELETE", path, acme, null);
        seen.put("bl.delete", "ALLOWED");
        assertThat(callAt(port, "DELETE", path + "?version=0", acme, null, Map.of(SEEN, header(seen))).body().path("code").asString()).isEqualTo("settingsChanged");
        assertThat(call("GET", path, acme, null).status()).isEqualTo(200);
        assertThat(call("DELETE", path + "?version=0", acme, null).status()).isEqualTo(204);
    }

    /** Else no save of the screen could ever go through: it says what the program tells, for a new bill and a stored one. */
    @Test
    void theProgramTellsEveryChoiceThatASaveAsksFor() throws Exception {
        var ofProgram = done("GET", "/api/options/choices?program=ACC_OPR_DBL", acme, null).propertyNames();
        String every = tried("\"bl.tax\":\"VAT\",\"bl.totals\":\"CONTAINERS\",\"bl.zero-lines\":\"WARN\",\"bl.delete\":\"WARNED\"");
        for (String more : List.of("", every)) {
            assertThat(ofProgram).containsAll(done("POST", BLS, acme, bl(more)).path("choices").propertyNames());
        }
    }

    @Test
    void aBillTellsEveryChoiceThatCountsAndTheProgramOnlyItsOwn() throws Exception {
        var told = done("POST", BLS, acme, bl("")).path("choices");
        assertThat(told.path("bl.customs").asString() + " " + told.path("bl.most-packages").asString() + " " + told.has("bl.parts")).isEqualTo("FREE 1000 false");
        var ofProgram = done("GET", "/api/options/choices?program=ACC_OPR_DBL", acme, null);
        assertThat(ofProgram.propertyNames()).contains("bl.tax", "bl.most-packages", "bl.parts").doesNotContain("bl.days").allMatch(name -> name.startsWith("bl."));
        assertThat(done("GET", "/api/options/choices?program=NO_SUCH_ONE", acme, null)).isEmpty();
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

    @Test
    void everyCellOfTheFreightComesBackInEachTable() throws Exception {
        String more = "\"party\":\" Harbour \",\"term\":\"COLLECT\",\"side\":\"CREDIT\",\"vatPercent\":\"10.00\"";
        String line = byContainer("THC", "40HC", "1.000", more);
        var made = done("POST", BLS, acme, freight(line, line + "," + line("HDL", "REVENUE_TON", "75.5", "1.125", ""), line, ""));
        String[] cells = {"code", "name", "party", "side", "unit", "containerType", "term", "currency", "rate", "quantity", "exchangeRate", "exchangeDay", "vatPercent", "amount", "localAmount"};
        // What a table does not have is null there.
        assertThat(told(made.path("charges").get(0), cells)).isEqualTo("THC THC Harbour - CONTAINER 40HC COLLECT CAD 100 1 1 - 10 100.00 100.00");
        assertThat(told(made.path("agentCharges").get(0), cells)).isEqualTo("THC THC Harbour CREDIT CONTAINER 40HC COLLECT CAD 100 1 1 - - 100.00 100.00");
        assertThat(told(made.path("agentCharges").get(1), cells)).isEqualTo("HDL HDL - DEBIT REVENUE_TON - - CAD 75.5 1.125 1 - - 84.94 84.94");
        assertThat(told(made.path("costs").get(0), cells)).isEqualTo("THC THC Harbour - CONTAINER 40HC COLLECT CAD 100 1 1 - - 100.00 100.00");
        assertThat(done("GET", BLS + "/" + made.path("id").asLong(), acme, null)).isEqualTo(made);
    }

    @Test
    void eachAmountIsRoundedInItsOwnCurrencyAndThenInThatOfTheCompany() throws Exception {
        String charges = line("OFR", "CBM", "1.005", "3", in("USD", "1.35") + ",\"vatPercent\":\"10\"") + "," + line("THC", "CBM", "10.5", "3", in("JPY", "0.0125") + ",\"vatPercent\":\"0\"")
                + "," + line("DOC", "BILL", "45", "1", in("CAD", "7") + ",\"vatPercent\":\"10\"");
        var made = done("POST", BLS, acme, freight(charges, "", "", "\"bl.currencies\":\"ANY\",\"bl.tax\":\"VAT\""));
        String[] cells = {"currency", "exchangeRate", "exchangeDay", "amount", "localAmount"};
        assertThat(told(made.path("charges").get(0), cells)).isEqualTo("USD 1.35 2027-01-02 3.02 4.08");
        assertThat(told(made.path("charges").get(1), cells)).isEqualTo("JPY 0.0125 2027-01-02 32 0.40");
        // In its own currency there is nothing to convert, whatever was sent.
        assertThat(told(made.path("charges").get(2), cells)).isEqualTo("CAD 1 - 45.00 45.00");
        assertThat(amounts(made) + " " + made.path("currency").asString()).isEqualTo("49.48 4.91 0.00 49.48 CAD");
        assertThat(done("GET", BLS + "/" + made.path("id").asLong(), acme, null)).isEqualTo(made);
    }

    @Test
    void theAgentOwesTheDebitsLessTheCredits() throws Exception {
        String agent = line("HDL", "BILL", "75", "1", "\"side\":\"DEBIT\"") + "," + line("OFR", "BILL", "200", "1", "\"side\":\"CREDIT\"");
        var made = done("POST", BLS, acme, freight(line("OFR", "BILL", "1000", "1", ""), agent, line("OFR", "BILL", "700", "1", ""), ""));
        assertThat(made.path("agentBalance").asString() + " " + amounts(made)).isEqualTo("-125.00 1000.00 0.00 700.00 175.00");
    }

    @Test
    void onlyTheCurrencyOfTheCompanyCountsUnlessItChoseAny() throws Exception {
        String cost = line("OFR", "BILL", "100", "2", in("USD", "1.35"));
        var own = done("POST", BLS, acme, freight("", "", cost, ""));
        assertThat(told(own.path("costs").get(0), "currency", "exchangeRate", "exchangeDay", "amount", "localAmount")).isEqualTo("CAD 1 - 200.00 200.00");
        // It keeps that, and another one what it was made with.
        assertThat(own.path("choices").path("bl.currencies").asString()).isEqualTo("OWN");
        var any = done("POST", BLS, acme, freight("", "", cost, "\"bl.currencies\":\"ANY\""));
        assertThat(any.path("payable").asString()).isEqualTo("270.00");
        assertThat(done("PUT", BLS + "/" + any.path("id").asLong(), acme, freight("", "", cost, "")).path("payable").asString()).isEqualTo("270.00");
    }

    @Test
    void whatConvertingNeedsIsRequired() throws Exception {
        String lines = line("OFR", "BILL", "1", "1", "") + "," + line("OFR", "BILL", "1", "1", "\"currency\":\"XYZ\",\"exchangeRate\":\"1\",\"exchangeDay\":\"2027-01-02\"")
                + "," + line("OFR", "BILL", "1", "1", "\"currency\":\"USD\"");
        assertThat(said(call("POST", BLS, acme, freight("", lines, "", "\"bl.currencies\":\"ANY\"")))).isEqualTo("400 [agentCharges[0].currency NotNull, "
                + "agentCharges[1].currency invalid, agentCharges[2].exchangeRate NotNull, agentCharges[2].exchangeDay NotNull]");
        assertThat(said(call("POST", BLS, acme, freight("", "", line("OFR", "BILL", "1", "1", in("USD", "0")), "\"bl.currencies\":\"ANY\"")))).isEqualTo("400 [costs[0].exchangeRate Positive]");
    }

    @Test
    void anAmountThatNoBillHasIsRefused() throws Exception {
        assertThat(said(call("POST", BLS, acme, freight(line("OFR", "CBM", "999999999999", "1000", ""), "", "", "")))).isEqualTo("400 [charges[0].amount Max]");
        assertThat(said(call("POST", BLS, acme, freight("", "", line("OFR", "BILL", "999999999999", "1", in("USD", "1.35")), "\"bl.currencies\":\"ANY\"")))).isEqualTo("400 [costs[0].localAmount Max]");
    }

    @Test
    void whatNoCompanyMaySaveIsRefusedAtItsCell() throws Exception {
        String wrong = line("CTF", "TRUCK", "1", "1", "") + "," + line("OFR", "BILL", "1", "1.5", "") + "," + line("OFR", "TON", "1", "0.5", "") + "," + line("OFR", "CONTAINER", "1", "1", "")
                + "," + line("OFR", "KG", "1", "0.5", "\"containerType\":\"40HC\"");
        assertThat(said(call("POST", BLS, acme, freight(wrong, "", "", ""))))
                .isEqualTo("400 [charges[0].code notForTable, charges[1].quantity notWhole, charges[2].quantity notWhole, charges[3].containerType NotNull, charges[4].containerType invalid]");
        assertThat(said(call("POST", BLS, acme, freight("", line("DOC", "BILL", "1", "1", ""), "", "")))).isEqualTo("400 [agentCharges[0].code notForTable]");
        assertThat(said(call("POST", BLS, acme, freight("", "", line("OFR", "BILL", "-1", "-1", ""), "")))).contains("costs[0].rate PositiveOrZero", "costs[0].quantity PositiveOrZero");
        assertThat(call("POST", BLS, acme, freight("", "", line("CTF", "REVENUE_TON", "1", "1.5", ""), "")).status()).isEqualTo(201);
    }

    @Test
    void aTaxNeedsItsPercentage() throws Exception {
        String lines = line("OFR", "BILL", "1", "1", "");
        assertThat(said(call("POST", BLS, acme, freight(lines, "", lines, "\"bl.tax\":\"VAT\"")))).isEqualTo("400 [charges[0].vatPercent NotNull]");
        assertThat(call("POST", BLS, acme, freight(lines, "", lines, "")).status()).isEqualTo(201);
    }

    /** The bill has one 40HC, and a container without a type. */
    @Test
    void moreContainersThanThereAreAskOrAreRefused() throws Exception {
        String one = byContainer("OFR", "40HC", "1", "");
        String warn = "\"bl.containers-charged\":\"WARN\"";
        String refuse = "\"bl.containers-charged\":\"REFUSE\"";
        String tooMany = freight(one + "," + one, "", byContainer("THC", "20GP", "1", ""), refuse);
        assertThat(said(call("POST", BLS, acme, tooMany))).isEqualTo("400 [charges[1].quantity moreContainers, costs[0].quantity moreContainers]");
        assertThat(said(call("POST", BLS, acme, tooMany.replace("REFUSE", "WARN")))).isEqualTo("409 [charges[1].quantity moreContainers, costs[0].quantity moreContainers]");
        assertThat(callAt(port, "POST", BLS, acme, freight(one + "," + one, "", "", warn), Map.of("Accepted-Warnings", "moreContainers")).status()).isEqualTo(201);
        assertThat(call("POST", BLS, acme, freight(one + "," + one, "", "", "")).status()).isEqualTo(201);
        // Another charge, side or table has the containers for itself, and another unit has none.
        String agent = byContainer("OFR", "40HC", "1", "\"side\":\"DEBIT\"") + "," + byContainer("OFR", "40HC", "1", "\"side\":\"CREDIT\"");
        assertThat(call("POST", BLS, acme, freight(one + "," + byContainer("THC", "40HC", "1", "") + "," + line("OFR", "BILL", "1", "9", ""), agent, one, refuse)).status()).isEqualTo(201);
    }

    @Test
    void aLineThatComesToNothingAsks() throws Exception {
        String lines = line("OFR", "BILL", "0", "1", "") + "," + line("OFR", "BILL", "5", "1", "") + "," + line("OFR", "BILL", "5", "0", "");
        String warn = "\"bl.zero-lines\":\"WARN\"";
        assertThat(said(call("POST", BLS, acme, freight("", "", lines, warn)))).isEqualTo("409 [costs[0].rate zeroLine, costs[2].rate zeroLine]");
        assertThat(callAt(port, "POST", BLS, acme, freight("", "", lines, warn), Map.of("Accepted-Warnings", "zeroLine")).status()).isEqualTo(201);
        assertThat(call("POST", BLS, acme, freight("", "", lines, "")).status()).isEqualTo(201);
        // 50 VND are 0.0025 CAD, so nothing is left once it is rounded.
        String converted = line("OFR", "BILL", "50", "1", in("VND", "0.00005"));
        assertThat(said(call("POST", BLS, acme, freight("", converted, "", warn + ",\"bl.currencies\":\"ANY\"")))).isEqualTo("409 [agentCharges[0].rate zeroLine]");
    }

    /** The question before a save shows no cell, so the text says where the line is. */
    @Test
    void whatIsSaidOfALineNamesItsTableAndItsNumber() throws Exception {
        String one = byContainer("THC", "40HC", "1", "");
        String nothing = line("DOC", "BILL", "0", "1", "");
        String warn = "\"bl.containers-charged\":\"WARN\",\"bl.zero-lines\":\"WARN\"";
        String body = freight(one + "," + one, line("HDL", "BILL", "0", "1", ""), one + "," + nothing, warn);
        assertThat(call("POST", BLS, acme, body).body().path("fields").findValuesAsString("message")).containsExactly("Account receivable, line 2: too many 40HC for THC. The bill of lading has 1.",
                "Debit/Credit, line 1: HDL comes to nothing.", "Account payable, line 2: DOC comes to nothing.");
        assertThat(callAt(port, "POST", BLS, acme, body, Map.of("Accept-Language", "vi")).body().path("fields").findValuesAsString("message")).containsExactly(
                "Phải thu, dòng 2: quá nhiều container 40HC cho THC. Vận đơn có 1.", "Ghi nợ/Ghi có, dòng 1: HDL có số tiền bằng 0.", "Phải trả, dòng 2: DOC có số tiền bằng 0.");
        assertThat(call("POST", BLS, acme, freight(one + "," + one, "", "", "\"bl.containers-charged\":\"REFUSE\"")).body().path("fields").findValuesAsString("message"))
                .containsExactly("Account receivable, line 2: too many 40HC for THC. The bill of lading has 1.");
    }

    @Test
    void whatCanBeChargedIsNamedInTheLanguageOfTheCaller() throws Exception {
        var charges = done("GET", BLS + "/charges", acme, null);
        assertThat(charges.findValuesAsString("code")).containsExactly("OFR", "THC", "DOC", "HDL", "CUS", "TRK", "PPF", "CTF", "OTH");
        assertThat(told(charges.get(0), "name", "containerUnit", "looseUnit", "sellRate", "agentRate", "buyRate", "vatPercent", "usual", "fee")).isEqualTo("Ocean freight CONTAINER REVENUE_TON 1450 1300 1200 0 true -");
        assertThat(charges.get(0).path("tables").toString()).isEqualTo("[\"charges\",\"agentCharges\",\"costs\"]");
        assertThat(charges.get(6).path("fee").asString() + " " + charges.get(7).path("fee").asString() + " " + charges.get(7).path("tables")).isEqualTo("PORT TRUCK [\"costs\"]");
        var inVietnamese = callAt(port, "GET", BLS + "/charges", acme, null, Map.of("Accept-Language", "vi")).body().path("data").findValuesAsString("name");
        assertThat(inVietnamese).hasSize(9).contains("Cước biển").doesNotContainAnyElementsOf(charges.findValuesAsString("name"));
        refused(403, "forbidden", "GET", BLS + "/charges", userWith("acme", "demo-bl-none", "UTC", "demo-form:read"), null);
    }

    /** Lines from before there were rates, with two fields each. */
    @Test
    void anOlderBillKeepsItsLines() throws Exception {
        String name = "demo_bls_upgrade";
        var at = TestDatabases.empty(name);
        var database = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/" + name, name, at.password());
        var flyway = Flyway.configure().dataSource(database).schemas("trial").locations("classpath:db/migration/trial");
        flyway.target("6").load().migrate();
        var sql = JdbcClient.create(database);
        sql.sql("""
                insert into trial.demo_bl (choices, number, customer, containers, charges, costs, receivable, tax, payable, profit, created_by, created_at, updated_by, updated_at)
                values ('{}', 'OLD', 'x', '[]', '[{"description": "B", "amount": 20.5, "vatPercent": 10}, {"description": "A", "amount": 1000, "vatPercent": 0}]', '[{"description": "C", "amount": 700}]', 1020.5, 2.05, 700, 320.5,
                  'x', now(), 'x', now()), ('{}', 'EMPTY', 'x', '[]', '[]', '[]', 0, 0, 0, 0, 'x', now(), 'x', now())""").update();
        flyway.target("latest").load().migrate();
        assertThat(sql.sql("select concat_ws(' ', charges, agent_charges, costs, agent_balance) from trial.demo_bl where number = 'EMPTY'").query(String.class).single()).isEqualTo("[] [] [] 0.0000");
        assertThat(sql.sql("select receivable || ' ' || payable || ' ' || profit from trial.demo_bl where number = 'OLD'").query(String.class).single()).isEqualTo("1020.5000 700.0000 320.5000");

        // Read as the application reads them, in the place of the lines of another one.
        String charges = sql.sql("select charges::text from trial.demo_bl where number = 'OLD'").query(String.class).single();
        String costs = sql.sql("select costs::text from trial.demo_bl where number = 'OLD'").query(String.class).single();
        long id = done("POST", BLS, acme, bl("")).path("id").asLong();
        TenantContext.call("acme", () -> jdbc.sql("update trial.demo_bl set charges = :charges::jsonb, costs = :costs::jsonb where id = :id").param("charges", charges).param("costs", costs).param("id", id).update());
        var old = done("GET", BLS + "/" + id, acme, null);
        String[] cells = {"code", "name", "side", "unit", "currency", "rate", "quantity", "exchangeRate", "exchangeDay", "vatPercent", "amount", "localAmount"};
        assertThat(told(old.path("charges").get(0), cells)).isEqualTo("OTH B - BILL CAD 20.5 1 1 - 10 20.50 20.50");
        assertThat(told(old.path("charges").get(1), cells)).isEqualTo("OTH A - BILL CAD 1000 1 1 - 0 1000.00 1000.00");
        assertThat(told(old.path("costs").get(0), cells)).isEqualTo("OTH C - BILL CAD 700 1 1 - - 700.00 700.00");
        // As the screen sends it back: nothing is missing, and the sums stay.
        String sent = bl("").replaceFirst("\"charges\":\\[.*]}", Matcher.quoteReplacement("\"charges\":" + old.path("charges") + ",\"agentCharges\":[],\"costs\":" + old.path("costs") + "}"));
        var saved = done("PUT", BLS + "/" + id, acme, sent);
        assertThat(amounts(saved)).isEqualTo("1020.50 0.00 700.00 320.50");
        assertThat(saved.path("charges")).isEqualTo(old.path("charges"));
    }
}
