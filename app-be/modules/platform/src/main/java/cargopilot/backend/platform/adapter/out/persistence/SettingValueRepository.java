package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface SettingValueRepository extends JpaRepository<SettingValue, Long>, SettingValueStore {
    @Override
    @Query("select v from SettingValue v where v.place in :places and (v.loginId is null or v.loginId = :loginId)")
    List<SettingValue> findFor(String loginId, Collection<String> places);

    @Override
    List<SettingValue> findByLoginIdIsNull();

    @Override
    List<SettingValue> findByLoginIdIsNullAndPlaceIn(Collection<String> places);

    @Override
    Optional<SettingValue> findByPlaceAndNameAndLoginIdIsNull(String place, String name);

    @Override
    List<SettingValue> findByPlaceAndLoginId(String place, String loginId);

    @Override
    Optional<SettingValue> findByPlaceAndNameAndLoginId(String place, String name, String loginId);
}
