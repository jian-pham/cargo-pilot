package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.RefreshToken;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    /** Locks the row, so of two callers with one token the second sees it spent. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from RefreshToken t where t.tokenHash = :hash")
    Optional<RefreshToken> findForUpdate(String hash);

    @Query("select t.user.id from RefreshToken t where t.tokenHash = :hash")
    Optional<Long> findOwner(String hash);

    /** Every session whose last access token may still live, also a revoked one. */
    @Query("select distinct t.familyId from RefreshToken t where t.user.id = :user and t.expired = false")
    List<UUID> findFamiliesOf(long user);

    /** Bypasses the auditing listener, so it names the author. */
    @Modifying
    @Query("update RefreshToken t set t.revoked = true, t.updatedAt = instant, t.updatedBy = :author where t.familyId = :family")
    void revokeFamily(UUID family, String author);

    @Modifying
    @Query("""
            update RefreshToken t set t.revoked = true, t.updatedAt = instant, t.updatedBy = :author
            where t.user.id = :user and t.revoked = false""")
    void revokeFamiliesOf(long user, String author);
}
