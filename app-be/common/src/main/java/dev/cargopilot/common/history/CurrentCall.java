package dev.cargopilot.common.history;

import dev.cargopilot.common.history.adapter.persistence.RecordRef;
import dev.cargopilot.common.history.adapter.web.ActivityFilter;
import dev.cargopilot.common.security.CalledApis;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * What the history needs to know about the call that this thread answers. ActivityFilter opens and closes it; the token, or
 * the sign-in, says who it is. Work without a call, such as a scheduled job, has none.
 */
public final class CurrentCall {
    private static final ThreadLocal<CurrentCall> CURRENT = new ThreadLocal<>();

    private static final Set<String> READING = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    /** Work without a user is recorded under this name, as the columns of BaseEntity do. */
    public static final String SYSTEM = "system";

    private final String method;
    private final CalledApis.Api api;
    private String tenant;
    private String loginId;
    private String userName;
    private String office;
    private String screen;
    /** What the call changed. The action names the record when there is one only. */
    private final Set<RecordRef> changed = new LinkedHashSet<>();

    private CurrentCall(String method, CalledApis.Api api) {
        this.method = method;
        this.api = api;
    }

    public static CurrentCall open(String method, CalledApis.Api api) {
        var call = new CurrentCall(method, api);
        CURRENT.set(call);
        return call;
    }

    public static void close() {
        CURRENT.remove();
    }

    public static CurrentCall get() {
        return CURRENT.get();
    }

    /** For a caller without a token. All but the tenant may be null: a login that does not exist must not be written down. */
    public static void isMadeBy(String tenant, String loginId, String userName, String office) {
        var call = get();
        if (call != null) {
            call.tenant = tenant;
            call.loginId = loginId;
            call.userName = userName;
            call.office = office;
        }
    }

    /** What the caller did, or null for one who only reads. */
    public ActivityAction action() {
        if (api != null && api.action() != null) {
            return api.action();
        }
        return READING.contains(method) ? null : ActivityAction.SAVE;
    }

    /** Only what users of a company do. What system administrators do is in the log of the catalog. */
    public boolean isRecorded() {
        return tenant != null && action() != null && action() != ActivityAction.NOT_RECORDED && (api == null || !api.ofSystem());
    }

    void cameFrom(String screen) {
        this.screen = screen;
    }

    public void changed(RecordRef record) {
        changed.add(record);
    }

    /** The one record the call was about, as far as that is known. A refused call changed none: then only its number is. */
    RecordRef record(boolean done) {
        Long id = api == null ? null : api.recordId();
        var candidates = done ? changed.stream().filter(record -> id == null || id.equals(record.id())).toList() : List.<RecordRef>of();
        if (candidates.size() == 1) {
            return candidates.getFirst();
        }
        return new RecordRef(null, null, id, api == null ? null : api.recordCode());
    }

    public String tenant() {
        return tenant;
    }

    public String loginId() {
        return loginId;
    }

    public String userName() {
        return userName;
    }

    public String office() {
        return office;
    }

    public String screen() {
        return screen;
    }

    public String method() {
        return method;
    }

    /** Null when no rule names the address. It is not written down then: anything can stand in it. */
    public String path() {
        return api == null ? null : api.path();
    }
}
