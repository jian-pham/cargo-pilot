package cargopilot.backend.catalog.application.service.program.save;

import cargopilot.backend.catalog.application.dto.program.ProgramChange;
import cargopilot.backend.catalog.application.port.out.ProgramVersions;
import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.application.service.program.util.OwnButtons;
import cargopilot.backend.catalog.application.service.program.util.ProgramCodes;
import cargopilot.backend.catalog.application.service.program.util.ProgramFacts;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.MenuLayer;
import org.springframework.stereotype.Component;

/** Changes one program that the catalog has already. Used inside a transaction. */
@Component
public class ProgramEdits {
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final OwnButtons buttons;
    private final ProgramCodes codes;
    private final ProgramRenames renames;
    private final ProgramVersions versions;
    private final CatalogReload reload;
    private final AuditTrail audit;

    ProgramEdits(SoldProgramStore programs, SoldControlStore controls, OwnButtons buttons, ProgramCodes codes, ProgramRenames renames, ProgramVersions versions,
            CatalogReload reload, AuditTrail audit) {
        this.programs = programs;
        this.controls = controls;
        this.buttons = buttons;
        this.codes = codes;
        this.renames = renames;
        this.versions = versions;
        this.reload = reload;
        this.audit = audit;
    }

    /** Writes nothing. */
    void check(Program program, ProgramChange body) {
        String code = program.getCode();
        MenuLayer.name(body.name());
        if (Boolean.FALSE.equals(body.active()) && program.isFixed()) {
            throw Problem.of(CommonError.MENU_NEEDED, code + " cannot be turned off: a company needs it to manage itself");
        }
        if (body.controls() != null && !program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "the buttons of " + code + " come with a release");
        }
        if (codes.renames(program, body.newCode())) {
            // Packages know it by its id, so it may be in some.
            codes.requireGroup("newCode", body.newCode());
        }
    }

    public void apply(Program program, ProgramChange body) {
        check(program, body);
        var before = factsOf(program);
        int version = program.getVersion();
        setValues(program, body);
        // Flushed here so that the answer carries the new version.
        programs.flush();
        if (body.controls() != null) {
            buttons.replace(program.getCode(), body.controls());
        }
        var after = factsOf(program);
        if (!after.equals(before)) {
            if (program.getVersion() == version) {
                versions.increase(program);
            }
            audit.add(AuditAction.CHANGE_PROGRAM, null, before, after);
            reload.loadAfterCommit();
        }
    }

    private void setValues(Program program, ProgramChange body) {
        if (codes.renames(program, body.newCode())) {
            renames.rename(program, body.newCode());
        } else if (body.newCode() != null) {
            program.setAlias(body.newCode());
        }
        if (body.name() != null) {
            program.setName(MenuLayer.name(body.name()));
        }
        if (body.active() != null) {
            program.setActive(body.active());
        }
        if (body.url() != null) {
            program.setUrl(body.url());
        }
    }

    private ProgramFacts factsOf(Program program) {
        return ProgramFacts.of(program, controls.findByProgramCodeOrderBySortOrderAscIdAsc(program.getCode()));
    }
}
