package cargopilot.backend.catalog.application.service.program.save;

import cargopilot.backend.catalog.application.dto.program.ChangedProgram;
import cargopilot.backend.catalog.application.dto.program.DeletedProgram;
import cargopilot.backend.catalog.application.dto.program.NewControl;
import cargopilot.backend.catalog.application.dto.program.NewProgram;
import cargopilot.backend.catalog.application.dto.program.ProgramChanges;
import cargopilot.backend.catalog.application.service.program.util.OwnButtons;
import cargopilot.backend.catalog.application.service.program.util.ProgramCodes;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.MenuLayer;
import cargopilot.backend.platform.api.MenuNode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Looks at a whole table before anything is written, so that one answer names every row that is wrong. */
@Component
public class ProgramTableCheck {
    /**
     * What was found in the rows so far.
     *
     * @param seen programs that a row names already
     * @param codes of all programs, also those that other rows of this table take
     * @param taken the buttons that rows of this table take
     */
    private record Findings(Map<String, Program> known, Map<String, MenuNode> reserved, List<FieldError> wrong, List<FieldError> stale, Set<String> seen,
            Set<String> codes, Set<String> taken) {
        void invalid(String field) {
            wrong.add(FieldError.of(field, FieldError.INVALID));
        }

        void inUse(String field) {
            wrong.add(FieldError.of(field, FieldError.IN_USE));
        }

        void old(String row) {
            stale.add(FieldError.of(row + ".version", FieldError.STALE));
        }
    }

    private final ProgramCodes codes;
    private final ProgramClashes clashes;
    private final ProgramEdits edits;
    private final ProgramRows rows;
    private final OwnButtons buttons;

    ProgramTableCheck(ProgramCodes codes, ProgramClashes clashes, ProgramEdits edits, ProgramRows rows, OwnButtons buttons) {
        this.codes = codes;
        this.clashes = clashes;
        this.edits = edits;
        this.rows = rows;
        this.buttons = buttons;
    }

    /** @param known the programs that the catalog has, by code */
    public void check(ProgramChanges body, Map<String, Program> known) {
        var found = new Findings(known, codes.reserved(known.keySet()), new ArrayList<>(), new ArrayList<>(), new HashSet<>(), new HashSet<>(known.keySet()), new HashSet<>());
        for (int i = 0; i < body.changed().size(); i++) {
            checkChanged("changed[" + i + "]", body.changed().get(i), found);
        }
        for (int i = 0; i < body.added().size(); i++) {
            checkAdded("added[" + i + "]", body.added().get(i), found);
        }
        for (int i = 0; i < body.deleted().size(); i++) {
            checkDeleted("deleted[" + i + "]", body.deleted().get(i), found);
        }
        clashes.checkUrls(body, known, found.wrong());
        clashes.checkCodes(body, known, found.reserved().keySet(), found.wrong());
        if (!found.wrong().isEmpty()) {
            throw Problem.fields(found.wrong());
        }
        if (!found.stale().isEmpty()) {
            throw Problem.stale(found.stale());
        }
    }

    private void checkChanged(String name, ChangedProgram row, Findings found) {
        var program = found.known().get(row.code());
        boolean takesOver = program == null && row.version() == null && found.reserved().containsKey(row.code());
        if (program == null && !takesOver || !found.seen().add(row.code())) {
            found.invalid(name + ".code");
        } else if (takesOver) {
            checkReserved(name, row, found);
        } else if (!Objects.equals(program.getVersion(), row.version())) {
            found.old(name);
        } else {
            checkKnown(name, row, program, found);
        }
    }

    private void checkKnown(String name, ChangedProgram row, Program program, Findings found) {
        try {
            edits.check(program, row.change());
            if (row.controls() != null) {
                checkButtons(row.code(), row.controls(), found);
            }
            if (codes.renames(program, row.newCode()) && !found.codes().add(row.newCode())) {
                found.inUse(name + ".newCode");
            }
        } catch (Problem refused) {
            found.wrong().addAll(refused.inRow(name, row.newCode() != null ? "newCode" : row.controls() != null && !program.isOwn() ? "controls" : "active"));
        }
    }

    /** One that the product only reserves gets what a new program gets. */
    private void checkReserved(String name, ChangedProgram row, Findings found) {
        if (!found.codes().add(row.code())) {
            found.inUse(name + ".code");
        }
        try {
            MenuLayer.name(row.name());
            checkButtons(row.code(), row.controls(), found);
        } catch (Problem refused) {
            found.wrong().addAll(refused.inRow(name, "controls"));
        }
    }

    private void checkAdded(String name, NewProgram row, Findings found) {
        try {
            codes.requireGroup("code", row.code());
            if (!found.codes().add(row.code())) {
                found.inUse(name + ".code");
            }
        } catch (Problem refused) {
            found.wrong().addAll(refused.inRow(name, "code"));
        }
        try {
            checkButtons(row.code(), row.controls(), found);
        } catch (Problem refused) {
            found.wrong().addAll(refused.inRow(name, "controls"));
        }
    }

    private void checkDeleted(String name, DeletedProgram row, Findings found) {
        var program = found.known().get(row.code());
        if (program == null || !found.seen().add(row.code())) {
            found.invalid(name + ".code");
        } else if (program.getVersion() != row.version()) {
            found.old(name);
        } else {
            try {
                rows.requireRemovable(program);
            } catch (Problem refused) {
                found.wrong().addAll(refused.inRow(name, "code"));
            }
        }
    }

    /** @param sent null for none */
    private void checkButtons(String program, List<NewControl> sent, Findings found) {
        var wanted = Objects.requireNonNullElse(sent, List.<NewControl>of());
        buttons.check(program, wanted, found.taken());
        wanted.forEach(one -> found.taken().add(one.code()));
    }
}
