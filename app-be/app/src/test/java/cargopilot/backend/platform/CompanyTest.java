package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.catalog.TestDatabases;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import tools.jackson.databind.JsonNode;

/** For tests that need a company of their own. Its code must be among the sample tenants of RunningApplication. */
public abstract class CompanyTest extends RunningApplication {
    protected JsonNode done(String method, String path, String token, String body) throws Exception {
        var reply = call(method, path, token, body);
        assertThat(reply.status()).as(method + " " + path + " " + reply.body()).isBetween(200, 204);
        return reply.body().path("data");
    }

    protected void refused(int status, String code, String method, String path, String token, String body) throws Exception {
        var reply = call(method, path, token, body);
        assertThat(reply.status() + " " + reply.body().path("code").asString()).as(method + " " + path).isEqualTo(status + " " + code);
    }

    /** An active company with a package of its own, that starts long ago. Answers the id of the package. */
    protected long open(String code, int maxUsers, LocalDate end) throws Exception {
        String system = systemToken("sysadmin");
        String upper = code.toUpperCase();
        long id = done("POST", "/api/system/packages", system, "{\"code\":\"%s\",\"name\":\"x\",\"maxUsers\":%d,\"programs\":[\"MDM_CMP_PTN\"]}".formatted(upper, maxUsers))
                .path("id").asLong();
        done("POST", "/api/system/customers", system, "{\"code\":\"%s\",\"name\":\"x\"}".formatted(upper));
        var db = TestDatabases.empty(code);
        done("POST", "/api/system/tenants", system, """
                {"code":"%s","name":"x","customerCode":"%s","country":"CA","currency":"CAD","timeZone":"America/Toronto","language":"en","packageCode":"%s",
                 "startsOn":"2026-01-01","endsOn":%s,"connection":{"host":"%s","port":%d,"databaseName":"%s","username":"%s","password":"%s","poolSize":3}}"""
                .formatted(code, upper, upper, end == null ? "null" : "\"" + end + "\"", db.host(), db.port(), db.databaseName(), db.username(), db.password()));
        done("POST", "/api/system/tenants/" + code + "/activate", system, null);
        return id;
    }

    /** The id of the role with this code. */
    protected long role(String token, String code) throws Exception {
        for (JsonNode role : done("GET", "/api/roles?q=" + code, token, null)) {
            if (role.path("code").asString().equals(code)) {
                return role.path("id").asLong();
            }
        }
        throw new AssertionError("no role " + code);
    }

    /** Saves exactly these controls, given as they stand in JSON. */
    protected JsonNode allow(String token, String code, String controls) throws Exception {
        String path = "/api/roles/" + role(token, code) + "/controls";
        int version = done("GET", path, token, null).path("role").path("version").asInt();
        return done("PUT", path, token, "{\"controls\":[%s],\"version\":%d}".formatted(controls, version));
    }

    protected static List<String> given(JsonNode answer) {
        var codes = new ArrayList<String>();
        answer.path("controls").forEach(control -> {
            if (control.path("given").asBoolean()) {
                codes.add(control.path("code").asString());
            }
        });
        return codes;
    }
}
