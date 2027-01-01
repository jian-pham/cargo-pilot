package cargopilot.backend.platform.application.service.option.util;

import java.util.Comparator;

/** Where an option of a company is set, and which. */
public record OptionKey(String place, String name) implements Comparable<OptionKey> {
    private static final Comparator<OptionKey> BY_PLACE = Comparator.comparing(OptionKey::place).thenComparing(OptionKey::name);

    @Override
    public int compareTo(OptionKey other) {
        return BY_PLACE.compare(this, other);
    }

    @Override
    public String toString() {
        return place + " " + name;
    }
}
