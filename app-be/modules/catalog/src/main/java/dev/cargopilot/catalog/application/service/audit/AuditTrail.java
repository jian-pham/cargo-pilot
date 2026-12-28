package dev.cargopilot.catalog.application.service.audit;

import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;
import dev.cargopilot.catalog.application.port.out.AuditLogStore;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.AuditLog;
import dev.cargopilot.catalog.domain.model.Customer;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.ProgramControl;
import dev.cargopilot.catalog.domain.model.StartingRole;
import dev.cargopilot.catalog.domain.model.Subscription;
import dev.cargopilot.catalog.domain.model.SubscriptionPackage;
import dev.cargopilot.catalog.domain.model.SystemAccount;
import dev.cargopilot.catalog.domain.model.Tenant;
import dev.cargopilot.catalog.domain.model.TenantDatabase;
import dev.cargopilot.common.rules.RuleSet;
import dev.cargopilot.platform.api.ButtonSettings;
import dev.cargopilot.platform.api.MenuNode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Writes what a system administrator did, in the transaction that does it. The base entity records who and when. The
 * values are flat, each a text, a number or a boolean, so that any screen can show them. None is ever a password.
 */
@Component
public class AuditTrail {
    /** The key id stands for the password: it is enough to see that the password was entered again. */
    public record Connection(String host, int port, String databaseName, String username, String keyId, int poolSize) {
        public static Connection of(TenantDatabase d) {
            return new Connection(d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
        }
    }

    /** @param result OK, or the name of the reason */
    public record Test(String host, int port, String databaseName, String username, String result) {
        public static Test of(DatabaseConnection c, String result) {
            return new Test(c.host(), c.port(), c.databaseName(), c.username(), result);
        }
    }

    public record State(String state, String reason) {
        public static State of(Tenant tenant) {
            return new State(tenant.getState().name(), tenant.getStateReason() == null ? null : tenant.getStateReason().name());
        }
    }

    public record Registration(String name, String customerCode, String country, String currency, String timeZone, String language,
            String packageCode, LocalDate startsOn, LocalDate endsOn, String host, int port, String databaseName, String username, String keyId, int poolSize) {
        public static Registration of(Tenant t, Subscription s, TenantDatabase d) {
            return new Registration(t.getName(), t.getCustomer().getCode(), t.getCountry(), t.getCurrency(), t.getTimeZone(), t.getLanguage(),
                    s.getSubscribed().getCode(), s.getStartsOn(), s.getEndsOn(),
                    d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
        }
    }

    public record TenantFacts(String name, String language) {
        public static TenantFacts of(Tenant tenant) {
            return new TenantFacts(tenant.getName(), tenant.getLanguage());
        }
    }

    /** @param logic such as "bill.credit-limit=50000, bill.vat=PER_RATE". Empty while the company follows the product */
    public record LogicFacts(String logic) {
        public static LogicFacts of(Map<String, String> chosen) {
            return new LogicFacts(chosen.entrySet().stream().sorted(Map.Entry.comparingByKey()).map(one -> one.getKey() + "=" + one.getValue()).collect(Collectors.joining(", ")));
        }
    }

    public record Period(String packageCode, LocalDate startsOn, LocalDate endsOn) {
        public static Period of(Subscription subscription) {
            return new Period(subscription.getSubscribed().getCode(), subscription.getStartsOn(), subscription.getEndsOn());
        }
    }

    public record CustomerFacts(String code, String name, String contact, String state) {
        public static CustomerFacts of(Customer c) {
            return new CustomerFacts(c.getCode(), c.getName(), c.getContact(), c.getState().name());
        }
    }

    public record PackageFacts(String code, String name, int maxUsers, String programs) {
        public static PackageFacts of(SubscriptionPackage p) {
            return new PackageFacts(p.getCode(), p.getName(), p.getMaxUsers(),
                    p.getPrograms().stream().map(Program::getCode).sorted().collect(Collectors.joining(", ")));
        }
    }

    public record ProgramFacts(String code, String alias, String name, boolean active, String url, String controls, String buttons) {
        public static ProgramFacts of(Program program, List<ProgramControl> controls) {
            return new ProgramFacts(program.getCode(), program.getAlias(), program.getName(), program.isActive(), program.getUrl(), controls.stream().map(ProgramFacts::text).collect(Collectors.joining(", ")), text(program.getButtons()));
        }

        /** Only what was set, such as ButtonValues[id=print, icon=printer]. */
        private static String text(ButtonSettings set) {
            return Stream.concat(set.groups().stream(), set.buttons().stream()).map(AuditTrail::said).collect(Collectors.joining("; "));
        }

        private static String text(ProgramControl control) {
            String names = AuditTrail.text(control.getNames());
            return control.getCode() + " (" + control.getName() + (names.isEmpty() ? "" : "; " + names) + ")";
        }
    }

    /** @param rules only those that the other version does not have like this */
    public record RuleFacts(String code, String rules) {
        public static RuleFacts of(String program, RuleSet version, RuleSet other) {
            return new RuleFacts(program, version.rules().stream().filter(rule -> !other.rules().contains(rule)).map(AuditTrail::said).collect(Collectors.joining("; ")));
        }
    }

    /** A record without its fields that are empty. */
    private static String said(Object value) {
        return value.toString().replaceAll("\\w+=(null|\\[]|\\{}|)(, |(?=]))", "");
    }

    /** Such as "ja: …, vi: …". */
    private static String text(Map<String, String> names) {
        return names.entrySet().stream().sorted(Map.Entry.comparingByKey()).map(name -> name.getKey() + ": " + name.getValue()).collect(Collectors.joining(", "));
    }

    public record MenuFacts(String kind, String code, String parentCode, String name, String names, String icon, int sortOrder, boolean hidden) {
        /** Null for an entry that did not exist, or does not any more. */
        public static MenuFacts of(MenuNode node) {
            return node == null ? null : new MenuFacts(node.kind().name(), node.code(), node.parentCode(), node.name(), text(node.names()), node.icon(), node.sortOrder(), node.hidden());
        }
    }

    public record StartingRights(String code, String controls) {
        public static StartingRights of(StartingRole role) {
            return new StartingRights(role.getCode(), role.getControlCodes().stream().sorted().collect(Collectors.joining(", ")));
        }
    }

    public record Administrator(String loginId, String displayName, boolean active) {
        public static Administrator of(SystemAccount account) {
            return new Administrator(account.getLoginId(), account.getDisplayName(), account.isActive());
        }
    }

    public record FirstAdministrator(String loginId) {}

    private final AuditLogStore log;
    private final JsonMapper json;

    AuditTrail(AuditLogStore log, JsonMapper json) {
        this.log = log;
        this.json = json;
    }

    /** @param tenant null when no registered company is concerned */
    public void add(AuditAction action, String tenant, Object before, Object after) {
        log.save(new AuditLog(action, tenant, text(before), text(after)));
    }

    private String text(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }
}
