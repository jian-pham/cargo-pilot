package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.time.TimeZones;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.NewOffice;
import dev.cargopilot.platform.dto.OfficeChange;
import dev.cargopilot.platform.entity.Office;
import dev.cargopilot.platform.entity.Role;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import java.time.ZoneId;
import org.springframework.stereotype.Component;

@Component
class OfficeSave implements SaveSteps<NewOffice, OfficeChange, Office> {
    private final OfficeRepository repository;
    private final AppUserRepository users;
    private final RoleRepository roles;

    OfficeSave(OfficeRepository repository, AppUserRepository users, RoleRepository roles) {
        this.repository = repository;
        this.users = users;
        this.roles = roles;
    }

    @Override
    public String name() {
        return "office";
    }

    @Override
    public OfficeRepository repository() {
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
