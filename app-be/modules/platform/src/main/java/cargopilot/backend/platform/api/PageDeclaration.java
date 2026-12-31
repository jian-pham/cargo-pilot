package cargopilot.backend.platform.api;

import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * What a page has for buttons, as its module declares it.
 *
 * @param code of the program
 * @param places where it draws buttons
 * @param fields of its record, for conditions
 * @param buttons those that it brings
 */
public record PageDeclaration(String code, List<ButtonPlace> places, List<Field> fields, List<Function> functions, List<ButtonValues> buttons) {
    /** @param values the only ones it can have, or empty when it is a free text */
    public record Field(String name, List<String> values) {
        public Field {
            values = values == null ? List.of() : List.copyOf(values);
        }
    }

    /** @param rights what its calls need. Whoever has a button that calls it has them */
    public record Function(String name, Set<String> rights, List<ButtonPlace> places) {}

    public PageDeclaration {
        places = places == null ? List.of() : List.copyOf(places);
        fields = fields == null ? List.of() : List.copyOf(fields);
        functions = functions == null ? List.of() : List.copyOf(functions);
        buttons = buttons == null ? List.of() : List.copyOf(buttons);
    }

    /** A program whose code nobody declares. */
    static PageDeclaration none(String code) {
        return new PageDeclaration(code, null, null, null, null);
    }

    public Optional<Function> function(String name) {
        return functions.stream().filter(one -> one.name().equals(name)).findFirst();
    }

    public Optional<ButtonValues> button(String id) {
        return buttons.stream().filter(one -> one.id().equals(id)).findFirst();
    }
}
