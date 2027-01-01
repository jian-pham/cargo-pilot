package cargopilot.backend.catalog.application.service.program.util;

import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.service.copy.CatalogCopy;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.MenuNode;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Which codes and urls a program may have. Writes nothing. */
@Component
public class ProgramCodes {
    private final SoldProgramStore programs;
    private final CatalogCopy copy;

    ProgramCodes(SoldProgramStore programs, CatalogCopy copy) {
        this.programs = programs;
        this.copy = copy;
    }

    /**
     * Those that the product only reserves, by code, in the order of the menu. Empty until the database of a company was opened: only those have the
     * menu of the product.
     */
    public Map<String, MenuNode> reserved(Set<String> known) {
        return copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && !known.contains(node.code()))
                .collect(Collectors.toMap(MenuNode::code, Function.identity(), (one, other) -> one, LinkedHashMap::new));
    }

    /** @param code of the program that may have it */
    public void requireFreeUrl(String url, String code) {
        if (url != null && !url.isEmpty() && programs.findAllByOrderByName().stream().anyMatch(other -> url.equals(other.getUrl()) && !other.getCode().equals(code))) {
            throw Problem.field("url", FieldError.IN_USE);
        }
    }

    /** @param code of the program that may show it */
    public void requireFreeCode(String field, String wanted, String code) {
        if (wanted != null && programs.findAllByOrderByName().stream().anyMatch(other -> wanted.equals(other.getShownCode()) && !other.getCode().equals(code))) {
            throw Problem.field(field, FieldError.IN_USE);
        }
    }

    public void requireFree(String code) {
        if (programs.findByCode(code).isPresent()) {
            throw Problem.of(CommonError.CONFLICT, "there is a program " + code);
        }
    }

    public void requireGroup(String field, String code) {
        var product = copy.product().orElseThrow(() -> Problem.of(CommonError.UNAVAILABLE, "no database of a company could be opened since the start, and only those have the groups"));
        if (product.find(MenuKind.GROUP, AddedProgram.groupOf(code)).isEmpty()) {
            throw Problem.field(field, FieldError.INVALID);
        }
    }

    /**
     * Whether this code becomes that of the program itself. The database of each company has one of the product, and one that it reserves would come
     * back as a second line, so those get an alias. So does one that takes over what another program was called before, which still has it inside.
     */
    public boolean renames(Program program, String newCode) {
        return newCode != null && !newCode.equals(program.getShownCode()) && !newCode.equals(program.getCode()) && program.isOwn() && !copy.isOfProduct(program.getCode())
                && programs.findByCode(newCode).isEmpty();
    }
}
