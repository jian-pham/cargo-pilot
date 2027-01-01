package cargopilot.backend.platform.application.service.option;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.OptionChange;
import cargopilot.backend.platform.application.dto.option.OptionSubjectResponse;
import cargopilot.backend.platform.application.port.in.OptionService;
import cargopilot.backend.platform.application.port.out.OptionVersionStore;
import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.application.service.option.util.OptionPlaces;
import cargopilot.backend.platform.application.service.option.util.OptionSubjects;
import cargopilot.backend.platform.application.service.option.util.OptionValues;
import cargopilot.backend.platform.application.service.option.util.SettingResolver.Stored;
import cargopilot.backend.platform.application.service.option.util.SettingResolver;
import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class OptionServiceImpl implements OptionService {
    private final SettingDeclarations declared;
    private final SettingValueStore values;
    private final PackageCheck packages;
    private final OptionPlaces places;
    private final OptionSubjects subjects;
    private final OptionValues optionValues;
    private final OptionVersionStore versions;
    private final JsonMapper json;
    private final LogicOptions logicOptions;
    private final CompanyLogic companyLogic;

    OptionServiceImpl(SettingDeclarations declared, SettingValueStore values, PackageCheck packages, OptionPlaces places,
            OptionSubjects subjects, OptionValues optionValues, OptionVersionStore versions, JsonMapper json, LogicOptions logicOptions, CompanyLogic companyLogic) {
        this.declared = declared;
        this.values = values;
        this.packages = packages;
        this.places = places;
        this.subjects = subjects;
        this.optionValues = optionValues;
        this.versions = versions;
        this.json = json;
        this.logicOptions = logicOptions;
        this.companyLogic = companyLogic;
    }

    @Override
    public List<OptionSubjectResponse> list(RequestContext caller) {
        return subjects.of(new SettingResolver(declared, Stored.of(values.findByLoginIdIsNull(), json)), caller);
    }

    @Override
    public List<LogicOptionView> logic(RequestContext caller) {
        var names = places.programs(caller.locale());
        names.keySet().removeIf(program -> !packages.shows(caller.tenant(), program));
        return logicOptions.show(companyLogic.chosen(caller.tenant()), companyLogic.countryOf(caller.tenant()), names, caller.locale());
    }

    @Override
    public Map<String, String> choices(String program, RequestContext caller) {
        return logicOptions.counting(companyLogic.chosen(caller.tenant()), companyLogic.countryOf(caller.tenant()), program);
    }

    @Override
    @Transactional
    public void set(String place, String name, OptionChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var setting = settingAt(place, name, caller);
        var wanted = optionValues.accepted(place, setting, body.value(), body.locked());
        var version = versions.lock();
        var value = values.findByPlaceAndNameAndLoginIdIsNull(place, name).orElseGet(() -> new SettingValue(place, name, null));
        if (optionValues.write(setting, wanted, value)) {
            values.saveAndFlush(value);
            version.next();
        }
    }

    @Override
    @Transactional
    public void reset(String place, String name, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        settingAt(place, name, caller);
        var version = versions.lock();
        values.findByPlaceAndNameAndLoginIdIsNull(place, name).ifPresent(value -> {
            values.delete(value);
            version.next();
        });
    }

    /** What nothing declares at this place, or only a screen that the company did not buy, does not exist. */
    private Setting settingAt(String place, String name, RequestContext caller) {
        return places.find(place, name, caller.tenant()).orElseThrow(() -> Problem.notFound("option", place + " " + name));
    }
}
