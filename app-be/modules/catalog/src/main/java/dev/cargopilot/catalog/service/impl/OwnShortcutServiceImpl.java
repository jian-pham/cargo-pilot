package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.repository.SystemAccountRepository;
import dev.cargopilot.catalog.service.OwnShortcutService;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(transactionManager = AdministratorServiceImpl.CATALOG, readOnly = true)
class OwnShortcutServiceImpl implements OwnShortcutService {
    private final SystemAccountRepository accounts;
    private final JsonMapper json;

    OwnShortcutServiceImpl(SystemAccountRepository accounts, JsonMapper json) {
        this.accounts = accounts;
        this.json = json;
    }

    @Override
    public Map<String, String> of(String loginId) {
        return accounts.findByLoginId(loginId).map(SystemAccount::getShortcuts)
                .map(stored -> json.readValue(stored, new TypeReference<Map<String, String>>() {})).orElse(Map.of());
    }

    @Override
    @Transactional(AdministratorServiceImpl.CATALOG)
    public void keep(String loginId, Map<String, String> shortcuts) {
        accounts.keepShortcuts(loginId, shortcuts.isEmpty() ? null : json.writeValueAsString(shortcuts));
    }
}
