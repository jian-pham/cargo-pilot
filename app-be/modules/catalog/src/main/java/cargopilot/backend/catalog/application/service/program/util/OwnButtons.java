package cargopilot.backend.catalog.application.service.program.util;

import cargopilot.backend.catalog.application.dto.program.NewControl;
import cargopilot.backend.catalog.application.port.out.SoldControlStore;
import cargopilot.backend.catalog.application.port.out.StartingRoleStore;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.security.KnownRights;
import cargopilot.backend.platform.api.MenuLayer;
import cargopilot.backend.platform.api.ProgramButton;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** The buttons of a program that the system administrator added. Entering one must never hand out a right that the product has. */
@Component
public class OwnButtons {
    private static final int STEP = 10;

    private final SoldControlStore controls;
    private final StartingRoleStore roles;
    private final KnownRights known;
    private final Languages languages;

    OwnButtons(SoldControlStore controls, StartingRoleStore roles, KnownRights known, Languages languages) {
        this.controls = controls;
        this.roles = roles;
        this.known = known;
        this.languages = languages;
    }

    /** Leaves the program with these, in this order. The starting roles lose those that go. */
    public List<ProgramControl> replace(String program, List<NewControl> wanted) {
        check(program, wanted, Set.of());
        var had = controls.findByProgramCodeOrderBySortOrderAscIdAsc(program).stream().collect(Collectors.toMap(ProgramControl::getCode, Function.identity()));
        var kept = new ArrayList<ProgramControl>();
        for (NewControl one : wanted) {
            var control = had.containsKey(one.code()) ? had.remove(one.code()) : new ProgramControl(program, one.code());
            var names = Names.checked("controls[" + kept.size() + "].names", Objects.requireNonNullElse(one.names(), Map.of()), Objects.requireNonNullElse(control.getNames(), Map.of()), languages);
            control.set(MenuLayer.name(one.name()), names, (kept.size() + 1) * STEP);
            kept.add(control);
        }
        if (!had.isEmpty()) {
            controls.deleteAll(had.values());
            Set<String> gone = had.keySet();
            roles.findAll().forEach(role -> role.takeAway(program, gone));
        }
        return controls.saveAllAndFlush(kept);
    }

    /**
     * Writes nothing.
     *
     * @param taken codes that other programs get in the same save
     */
    public void check(String program, List<NewControl> wanted, Set<String> taken) {
        if (wanted.isEmpty()) {
            return;
        }
        String opening = ProgramButton.openingOf(wanted.getFirst().code());
        var seen = new HashSet<String>();
        var had = new HashMap<String, Map<String, String>>();
        controls.findByProgramCodeOrderBySortOrderAscIdAsc(program).forEach(control -> had.put(control.getCode(), control.getNames()));
        for (int i = 0; i < wanted.size(); i++) {
            String code = wanted.get(i).code();
            String field = "controls[" + i + "].code";
            if (!seen.add(code) || taken.contains(code) || known.contains(code) || controls.findByCode(code).filter(other -> !other.getProgramCode().equals(program)).isPresent()) {
                throw Problem.field(field, FieldError.IN_USE);
            }
            // One thing for all of them: giving a role any button gives it the read of the same thing.
            if (!ProgramButton.openingOf(code).equals(opening)) {
                throw Problem.field(field, FieldError.INVALID);
            }
            Names.checked("controls[" + i + "].names", Objects.requireNonNullElse(wanted.get(i).names(), Map.of()), Objects.requireNonNullElse(had.get(code), Map.of()), languages);
        }
        if (!seen.contains(opening)) {
            throw Problem.field("controls", FieldError.INVALID);
        }
    }
}
