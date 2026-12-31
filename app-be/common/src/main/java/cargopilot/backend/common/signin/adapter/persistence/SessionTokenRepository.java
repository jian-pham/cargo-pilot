package cargopilot.backend.common.signin.adapter.persistence;

import cargopilot.backend.common.signin.SessionToken;
import cargopilot.backend.common.signin.port.SessionTokenStore;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface SessionTokenRepository<T extends SessionToken<?>> extends JpaRepository<T, Long>, SessionTokenStore<T> {
    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from #{#entityName} t where t.tokenHash = :hash")
    Optional<T> findForUpdate(String hash);

    @Override
    @Query("select t.user.id from #{#entityName} t where t.tokenHash = :hash")
    Optional<Long> findOwner(String hash);

    @Override
    @Query("select distinct t.familyId from #{#entityName} t where t.user.id = :user and t.expired = false")
    List<UUID> findFamiliesOf(long user);

    @Override
    @Modifying
    @Query("update #{#entityName} t set t.revoked = true, t.updatedAt = instant, t.updatedBy = :author where t.familyId = :family")
    void revokeFamily(UUID family, String author);

    @Override
    @Modifying
    @Query("""
            update #{#entityName} t set t.revoked = true, t.updatedAt = instant, t.updatedBy = :author
            where t.user.id = :user and t.revoked = false""")
    void revokeFamiliesOf(long user, String author);
}
