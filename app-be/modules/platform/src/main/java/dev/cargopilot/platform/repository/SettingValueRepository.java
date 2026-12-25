package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.SettingValue;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SettingValueRepository extends JpaRepository<SettingValue, Long> {
    /** Those of the company and those of this user. */
    @Query("select v from SettingValue v where v.place in :places and (v.loginId is null or v.loginId = :loginId)")
    List<SettingValue> findFor(String loginId, Collection<String> places);

    /** Those of the company. */
    List<SettingValue> findByLoginIdIsNull();

    List<SettingValue> findByLoginIdIsNullAndPlaceIn(Collection<String> places);

    Optional<SettingValue> findByPlaceAndNameAndLoginIdIsNull(String place, String name);

    List<SettingValue> findByPlaceAndLoginId(String place, String loginId);

    Optional<SettingValue> findByPlaceAndNameAndLoginId(String place, String name, String loginId);
}
