package dev.cargopilot.platform.service.impl;

import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.service.RightsService;
import java.util.Optional;
import org.springframework.stereotype.Service;

/** Without a transaction: it is one statement on every request, and beginning and ending one would be two more. */
@Service
class RightsServiceImpl implements RightsService {
    private final AppUserRepository users;

    RightsServiceImpl(AppUserRepository users) {
        this.users = users;
    }

    @Override
    public Optional<SignedInUser> find(String loginId) {
        var rows = users.findRights(loginId);
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        var rights = rows.stream().filter(row -> row.permission() != null).map(row -> new Right(row.permission(), row.program())).toList();
        return Optional.of(new SignedInUser(rows.getFirst().office(), rows.getFirst().zone(), rights));
    }
}
