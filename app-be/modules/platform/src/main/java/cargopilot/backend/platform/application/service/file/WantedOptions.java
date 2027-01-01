package cargopilot.backend.platform.application.service.file;

import cargopilot.backend.platform.application.dto.option.OptionFile.Entry;
import cargopilot.backend.platform.application.service.option.util.OptionKey;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;

/**
 * What a file says that counts here, and what does not.
 *
 * @param leftOut options of which nothing counts, so they stay as they are
 * @param wrong by its name, also a part of an option such as "MDM_CMP_PTN columns: fax", the option that has it
 */
record WantedOptions(Map<OptionKey, Entry> values, Set<OptionKey> leftOut, Map<String, OptionKey> wrong) {
    /** What the file would change. */
    List<OptionKey> differingFrom(Map<OptionKey, Entry> now) {
        var keys = new TreeSet<>(now.keySet());
        keys.addAll(values.keySet());
        keys.removeAll(leftOut);
        return keys.stream().filter(key -> !Objects.equals(now.get(key), values.get(key))).toList();
    }
}
