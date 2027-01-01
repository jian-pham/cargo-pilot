package cargopilot.backend.platform.application.service.office;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.time.TimeZones;
import cargopilot.backend.platform.application.dto.office.NewOffice;
import cargopilot.backend.platform.application.dto.office.OfficeChange;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.OfficeStore;
import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import cargopilot.backend.platform.domain.model.Office;
import cargopilot.backend.platform.domain.model.Role;
import java.time.ZoneId;
import org.springframework.stereotype.Component;

@Component
class OfficeSave implements SaveSteps<NewOffice, OfficeChange, Office> {
    private final OfficeStore repository;
    private final AppUserStore users;
    private final RoleStore roles;

    OfficeSave(OfficeStore repository, AppUserStore users, RoleStore roles) {
        this.repository = repository;
        this.users = users;
        this.roles = roles;
    }

    @Override
    public String name() {
        return "office";
    }

    @Override
    public OfficeStore repository() {
        return repository;
    }

    /** With the lock that every change of a user takes too, or somebody could be put in an office that is being closed. */
    @Override
    public Office find(long id) {
        roles.findForUpdate(Role.ADMINISTRATOR).orElseThrow();
        return SaveSteps.super.find(id);
    }

    /** Whether it was active. */
    @Override
    public Object remember(Office office) {
        return office.isActive();
    }

    @Override
    public Office create(NewOffice body) {
        return new Office(body.code(), TextCleaner.clean(body.name()), zone(body.timeZone()));
    }

    @Override
    public void change(Office office, OfficeChange body) {
        office.change(TextCleaner.clean(body.name()), zone(body.timeZone()), body.active());
    }

    /** There is no office without a clock, so a wrong one is refused here already. */
    private static ZoneId zone(String name) {
        return TimeZones.find(name).orElseThrow(() -> Problem.field("timeZone", FieldError.INVALID));
    }

    @Override
    public void check(Saving<Office> saving) {
        var office = saving.record();
        if (!saving.added() && saving.stored(Boolean.class) && !office.isActive()) {
            long active = users.countByOfficeCodeAndActiveTrue(office.getCode());
            if (active > 0) {
                throw Problem.of(PlatformError.OFFICE_IN_USE, office.getCode() + " has " + active + " active users", active);
            }
        }
    }
}
