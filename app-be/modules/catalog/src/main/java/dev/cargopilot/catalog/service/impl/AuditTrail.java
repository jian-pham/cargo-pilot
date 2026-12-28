package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.entity.AuditLog;
import dev.cargopilot.catalog.entity.Customer;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.entity.StartingRole;
import dev.cargopilot.catalog.entity.Subscription;
import dev.cargopilot.catalog.entity.SubscriptionPackage;
import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.entity.TenantDatabase;
import dev.cargopilot.catalog.repository.AuditLogRepository;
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
class AuditTrail {
    /** The key id stands for the password: it is enough to see that the password was entered again. */
    record Connection(String host, int port, String databaseName, String username, String keyId, int poolSize) {
        static Connection of(TenantDatabase d) {
            return new Connection(d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
        }
    }

    /** @param result OK, or the name of the reason */
    record Test(String host, int port, String databaseName, String username, String result) {
        static Test of(DatabaseConnection c, String result) {
            return new Test(c.host(), c.port(), c.databaseName(), c.username(), result);
        }
    }

    record State(String state, String reason) {
        static State of(Tenant tenant) {
            return new State(tenant.getState().name(), tenant.getStateReason() == null ? null : tenant.getStateReason().name());
        }
    }

    record Registration(String name, String customerCode, String country, String currency, String timeZone, String language,
            String packageCode, LocalDate startsOn, LocalDate endsOn, String host, int port, String databaseName, String username, String keyId, int poolSize) {
        static Registration of(Tenant t, Subscription s, TenantDatabase d) {
            return new Registration(t.getName(), t.getCustomer().getCode(), t.getCountry(), t.getCurrency(), t.getTimeZone(), t.getLanguage(),
                    s.getSubscribed().getCode(), s.getStartsOn(), s.getEndsOn(),
                    d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
        }
    }

    record TenantFacts(String name, String language) {
        static TenantFacts of(Tenant tenant) {
            return new TenantFacts(tenant.getName(), tenant.getLanguage());
        }
    }

    /** @param logic such as "bill.credit-limit=50000, bill.vat=PER_RATE". Empty while the company follows the product */
    record LogicFacts(String logic) {
        static LogicFacts of(Map<String, String> chosen) {
            return new LogicFacts(chosen.entrySet().stream().sorted(Map.Entry.comparingByKey()).map(one -> one.getKey() + "=" + one.getValue()).collect(Collectors.joining(", ")));
        }
    }

    record Period(String packageCode, LocalDate startsOn, LocalDate endsOn) {
        static Period of(Subscription subscription) {
            return new Period(subscription.getSubscribed().getCode(), subscription.getStartsOn(), subscription.getEndsOn());
        }
    }

    record CustomerFacts(String code, String name, String contact, String state) {
        static CustomerFacts of(Customer c) {
            return new CustomerFacts(c.getCode(), c.getName(), c.getContact(), c.getState().name());
        }
    }

    record PackageFacts(String code, String name, int maxUsers, String programs) {
        static PackageFacts of(SubscriptionPackage p) {
            return new PackageFacts(p.getCode(), p.getName(), p.getMaxUsers(),
                    p.getPrograms().stream().map(Program::getCode).sorted().collect(Collectors.joining(", ")));
        }
    }

    record ProgramFacts(String code, String alias, String name, boolean active, String url, String controls, String buttons) {
        static ProgramFacts of(Program program, List<ProgramControl> controls) {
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
    record RuleFacts(String code, String rules) {
        static RuleFacts of(String program, RuleSet version, RuleSet other) {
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

    record MenuFacts(String kind, String code, String parentCode, String name, String names, String icon, int sortOrder, boolean hidden) {
        /** Null for an entry that did not exist, or does not any more. */
        static MenuFacts of(MenuNode node) {
            return node == null ? null : new MenuFacts(node.kind().name(), node.code(), node.parentCode(), node.name(), text(node.names()), node.icon(), node.sortOrder(), node.hidden());
        }
    }

    record StartingRights(String code, String controls) {
        static StartingRights of(StartingRole role) {
            return new StartingRights(role.getCode(), role.getControlCodes().stream().sorted().collect(Collectors.joining(", ")));
        }
    }

    record Administrator(String loginId, String displayName, boolean active) {
        static Administrator of(SystemAccount account) {
            return new Administrator(account.getLoginId(), account.getDisplayName(), account.isActive());
        }
    }

    record FirstAdministrator(String loginId) {}

    private final AuditLogRepository log;
    private final JsonMapper json;

    AuditTrail(AuditLogRepository log, JsonMapper json) {
        this.log = log;
        this.json = json;
    }

    /** @param tenant null when no registered company is concerned */
    void add(AuditAction action, String tenant, Object before, Object after) {
        log.save(new AuditLog(action, tenant, text(before), text(after)));
    }

    private String text(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }
}
