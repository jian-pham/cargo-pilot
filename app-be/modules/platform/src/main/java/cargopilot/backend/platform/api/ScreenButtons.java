package cargopilot.backend.platform.api;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Puts together what a page brings and what the system administrator set. */
public final class ScreenButtons {
    private static final String OPENING = ":read";

    private ScreenButtons() {}

    /** The word that the codes of a program begin with. Empty for one that nobody can be allowed to open, which has no buttons either. */
    public static Optional<String> thingOf(Collection<String> controls) {
        return controls.stream().filter(code -> code.endsWith(OPENING)).map(code -> code.substring(0, code.length() - OPENING.length())).findFirst();
    }

    /** Whether this program may call it. One that shows the page of another program does not get the rights of that one. */
    public static boolean canCall(PageDeclaration.Function function, String thing) {
        return function.rights().stream().allMatch(right -> right.startsWith(thing + ":"));
    }

    /**
     * In their order. One that the page brings and that the settings do not name comes last.
     *
     * @param page of the code that the program shows
     * @param controls of the program, whose names the buttons of the page have
     */
    public static List<ScreenButton> of(String program, PageDeclaration page, List<MenuControl> controls, ButtonSettings settings) {
        var thing = thingOf(controls.stream().map(MenuControl::code).toList()).orElse(null);
        if (thing == null) {
            return List.of();
        }
        var brought = broughtBy(page, thing, controls);
        var all = new LinkedHashMap<String, ButtonValues>();
        settings.buttons().forEach(set -> all.put(set.id(), brought.containsKey(set.id()) ? set.over(brought.get(set.id())) : set.complete()));
        brought.forEach(all::putIfAbsent);
        var groups = settings.groups().stream().collect(Collectors.toMap(ButtonGroup::id, Function.identity()));
        return all.values().stream().map(values -> {
            var function = page.function(values.function()).filter(one -> canCall(one, thing));
            boolean opens = ButtonValues.OPEN_PROGRAM.equals(values.function());
            return new ScreenButton(program, thing + ":" + values.id(), function.map(PageDeclaration.Function::rights).orElse(Set.of()), values, groups.get(values.group()),
                    brought.containsKey(values.id()), !page.places().contains(values.place()) || !opens && function.isEmpty());
        }).toList();
    }

    /** By id. The names are those of the control with the same code. */
    public static Map<String, ButtonValues> broughtBy(PageDeclaration page, String thing, List<MenuControl> controls) {
        var brought = new LinkedHashMap<String, ButtonValues>();
        page.buttons().stream().filter(button -> page.function(button.function()).filter(one -> canCall(one, thing)).isPresent())
                .forEach(button -> controls.stream().filter(control -> control.code().equals(thing + ":" + button.id())).findFirst()
                        .ifPresent(control -> brought.put(button.id(), new ButtonValues(button.id(), null, null, control.name(), control.names(), null, null, null, null, null, null, null, null, null)
                                .over(button).complete())));
        return brought;
    }

    /** What can be allowed: the controls, without the buttons that were taken off, and then those that only the settings have. */
    public static List<MenuControl> controls(List<MenuControl> controls, Collection<ScreenButton> buttons) {
        var byCode = buttons.stream().collect(Collectors.toMap(ScreenButton::code, Function.identity(), (one, other) -> one, LinkedHashMap::new));
        var answer = new ArrayList<MenuControl>();
        var known = new HashSet<String>();
        for (var control : controls) {
            known.add(control.code());
            var button = byCode.get(control.code());
            if (button == null) {
                answer.add(control);
            } else if (button.values().shown()) {
                answer.add(controlOf(button, buttons));
            }
        }
        byCode.values().stream().filter(button -> !known.contains(button.code()) && button.values().shown()).forEach(button -> answer.add(controlOf(button, buttons)));
        return answer;
    }

    private static MenuControl controlOf(ScreenButton button, Collection<ScreenButton> all) {
        boolean shared = all.stream().anyMatch(other -> other.values().shown() && button.sharesWith(other));
        return new MenuControl(button.program(), button.code(), button.values().name(), button.values().names(), shared);
    }
}
