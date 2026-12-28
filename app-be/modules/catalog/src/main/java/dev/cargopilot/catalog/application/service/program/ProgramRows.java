package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.dto.program.ChangedProgram;
import dev.cargopilot.catalog.application.dto.program.NewControl;
import dev.cargopilot.catalog.application.dto.program.NewProgram;
import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.StartingRoleStore;
import dev.cargopilot.catalog.application.port.out.SubscriptionPackageStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.catalog.application.service.copy.CatalogReload;
import dev.cargopilot.catalog.application.service.role.AllowedControls;
import dev.cargopilot.catalog.domain.error.CatalogError;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuNode;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.stereotype.Component;

/** Adds programs of the system administrator to the catalog, and takes them out again. Used inside a transaction. */
@Component
class ProgramRows {
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final SubscriptionPackageStore packages;
    private final StartingRoleStore roles;
    private final OwnButtons buttons;
    private final AllowedControls allowed;
    private final ProgramCodes codes;
    private final StandardPlaces places;
    private final CatalogCopy copy;
    private final CatalogReload reload;
    private final AuditTrail audit;

    ProgramRows(SoldProgramStore programs, SoldControlStore controls, SubscriptionPackageStore packages, StartingRoleStore roles, OwnButtons buttons,
            AllowedControls allowed, ProgramCodes codes, StandardPlaces places, CatalogCopy copy, CatalogReload reload, AuditTrail audit) {
        this.programs = programs;
        this.controls = controls;
        this.packages = packages;
        this.roles = roles;
        this.buttons = buttons;
        this.allowed = allowed;
        this.codes = codes;
        this.places = places;
        this.copy = copy;
        this.reload = reload;
        this.audit = audit;
    }

    Program insert(NewProgram body) {
        String code = body.code();
        codes.requireGroup("code", code);
        codes.requireFree(code);
        // What was typed now counts.
        places.forget(code);
        return store(new Program(code, MenuLayer.name(body.name()), Map.of(), places.endOf(code)), body.url(), body.controls());
    }

    /**
     * The first change of a program that the product only reserves. What was not changed stays: its place and its names in other languages, and what the
     * standard menu had set for it.
     *
     * @param shown as the menu has it now
     */
    Program takeOver(ChangedProgram row, MenuNode shown) {
        String code = row.code();
        var product = copy.product().flatMap(menu -> menu.find(MenuKind.PROGRAM, code)).orElse(shown);
        String typed = MenuLayer.name(row.name());
        if (typed != null) {
            places.forgetName(code);
        }
        var program = new Program(code, typed != null ? typed : shown.name(), product.names(), product.sortOrder());
        program.setActive(Boolean.TRUE.equals(row.active()));
        program.setAlias(row.newCode());
        return store(program, row.url(), row.controls());
    }

    /** @param its null for none */
    private Program store(Program program, String url, List<NewControl> its) {
        program.setUrl(url);
        var added = programs.saveAndFlush(program);
        buttons.replace(program.getCode(), Objects.requireNonNullElse(its, List.of()));
        audit.add(AuditAction.ADD_PROGRAM, null, null, factsOf(added));
        reload.loadAfterCommit();
        return added;
    }

    void requireRemovable(Program program) {
        String code = program.getCode();
        if (!program.isOwn()) {
            throw Problem.of(CatalogError.PROGRAM_OF_PRODUCT, "a release brought " + code);
        }
        if (packages.existsByProgramsCode(code)) {
            throw Problem.of(CatalogError.PROGRAM_IN_PACKAGE, "a package has " + code);
        }
    }

    void remove(Program program) {
        String code = program.getCode();
        audit.add(AuditAction.DELETE_PROGRAM, null, factsOf(program), null);
        places.forget(code);
        var its = allowed.of(program, controls.findByProgramCodeOrderBySortOrderAscIdAsc(code)).stream().map(MenuControl::code).toList();
        roles.findAll().forEach(role -> role.takeAway(code, its));
        buttons.replace(code, List.of());
        programs.delete(program);
        programs.flush();
        reload.loadAfterCommit();
    }

    private ProgramFacts factsOf(Program program) {
        return ProgramFacts.of(program, controls.findByProgramCodeOrderBySortOrderAscIdAsc(program.getCode()));
    }
}
