package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SettingValueStore extends RecordStore<SettingValue, Long> {
    /** Those of the company and those of this user. */
    List<SettingValue> findFor(String loginId, Collection<String> places);

    /** Those of the company. */
    List<SettingValue> findByLoginIdIsNull();

    List<SettingValue> findByLoginIdIsNullAndPlaceIn(Collection<String> places);

    Optional<SettingValue> findByPlaceAndNameAndLoginIdIsNull(String place, String name);

    List<SettingValue> findByPlaceAndLoginId(String place, String loginId);

    Optional<SettingValue> findByPlaceAndNameAndLoginId(String place, String name, String loginId);
}
