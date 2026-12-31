package cargopilot.backend.common.repeat.adapter.persistence;

import cargopilot.backend.common.repeat.config.RepeatProperties;
import cargopilot.backend.common.repeat.port.AnsweredCalls;
import cargopilot.backend.common.tenancy.ModuleSchema;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;

/** Every module's store, and what forgets the old keys. */
@Component
public class CallStores implements AnsweredCalls {
    private static final Logger log = LoggerFactory.getLogger(CallStores.class);
    /** Has no controllers, so nothing of it is saved by a call. */
    private static final String COMMON = "common";

    private final Map<String, CallStore> ofCompanies;
    private final Map<String, CallStore> others;
    private final TenantRegistry tenants;
    private final RepeatProperties properties;

    CallStores(List<ModuleSchema> modules, List<CallStore> others, JdbcClient jdbc, PlatformTransactionManager transactions, TenantRegistry tenants,
            RepeatProperties properties) {
        this.ofCompanies = modules.stream().map(ModuleSchema::name).filter(name -> !name.equals(COMMON))
                .collect(Collectors.toMap(Function.identity(), name -> new CallStore(name, jdbc, transactions)));
        this.others = others.stream().collect(Collectors.toMap(CallStore::module, Function.identity()));
        this.tenants = tenants;
        this.properties = properties;
    }

    @Override
    public CallStore of(String module) {
        var store = others.getOrDefault(module, ofCompanies.get(module));
        if (store == null) {
            throw new IllegalStateException("the module " + module + " has no ModuleSchema and no CallStore");
        }
        return store;
    }

    @Scheduled(fixedDelayString = "${cargopilot.repeat.check-every}")
    public void forgetOld() {
        others.values().forEach(store -> forget(store.module(), () -> store.forget(properties.keep())));
        for (String tenant : tenants.available()) {
            forget(tenant, () -> TenantContext.call(tenant, () -> {
                ofCompanies.values().forEach(store -> store.forget(properties.keep()));
                return null;
            }));
        }
    }

    private static void forget(String whose, Runnable work) {
        try {
            work.run();
        } catch (RuntimeException e) {
            log.warn("The old idempotency keys of {} were not deleted, will retry: {}", whose, e.getMessage());
        }
    }
}
