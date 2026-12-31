package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.SystemAccount;
import cargopilot.backend.common.signin.port.AccountStore;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface SystemAccountStore extends AccountStore<SystemAccount> {
    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    Page<SystemAccount> search(String pattern, Pageable page);

    List<String> findLoginIds(Collection<String> loginIds);

    /** Locks them, so two administrators cannot make each other inactive at the same moment. In one order, so they cannot block each other. */
    List<SystemAccount> findActiveForUpdate();
}
