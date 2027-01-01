package cargopilot.backend.catalog.application.service.program.save;

import cargopilot.backend.catalog.application.dto.program.NewProgram;
import cargopilot.backend.catalog.application.dto.program.ProgramChanges;
import cargopilot.backend.catalog.application.service.program.util.ProgramCodes;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.error.FieldError;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** Urls and codes that two programs would have. All are looked at as they are after the save, so that two programs can change places. */
@Component
class ProgramClashes {
    private final ProgramCodes codes;

    ProgramClashes(ProgramCodes codes) {
        this.codes = codes;
    }

    void checkUrls(ProgramChanges body, Map<String, Program> known, List<FieldError> wrong) {
        var urls = new HashMap<String, String>();
        known.values().forEach(program -> urls.put(program.getCode(), Objects.requireNonNullElse(program.getUrl(), "")));
        body.changed().stream().filter(row -> row.url() != null).forEach(row -> urls.put(row.code(), row.url()));
        body.deleted().forEach(row -> urls.remove(row.code()));
        var all = Stream.concat(urls.values().stream(), body.added().stream().map(NewProgram::url).filter(Objects::nonNull)).toList();
        for (int i = 0; i < body.changed().size(); i++) {
            checkUrl("changed[" + i + "].url", body.changed().get(i).url(), all, wrong);
        }
        for (int i = 0; i < body.added().size(); i++) {
            checkUrl("added[" + i + "].url", body.added().get(i).url(), all, wrong);
        }
    }

    private static void checkUrl(String field, String url, List<String> all, List<FieldError> wrong) {
        if (url != null && !url.isEmpty() && Collections.frequency(all, url) > 1) {
            wrong.add(FieldError.of(field, FieldError.IN_USE));
        }
    }

    /** The codes that are shown. An added program may take one that the product only reserves. */
    void checkCodes(ProgramChanges body, Map<String, Program> known, Set<String> reserved, List<FieldError> wrong) {
        var shown = shownAfter(body, known, reserved);
        var all = Stream.concat(shown.values().stream(), body.added().stream().map(NewProgram::code)).toList();
        for (int i = 0; i < body.changed().size(); i++) {
            checkCode("changed[" + i + "].newCode", body.changed().get(i).newCode(), all, wrong);
        }
        for (int i = 0; i < body.added().size(); i++) {
            // Two that are added with one code were found before.
            String code = body.added().get(i).code();
            checkCode("added[" + i + "].code", code, Stream.concat(shown.values().stream(), Stream.of(code)).toList(), wrong);
        }
    }

    /** By the code of the program, without those that are added. */
    private Map<String, String> shownAfter(ProgramChanges body, Map<String, Program> known, Set<String> reserved) {
        var shown = new HashMap<String, String>();
        reserved.forEach(code -> shown.put(code, code));
        known.values().forEach(program -> shown.put(program.getCode(), program.getShownCode()));
        body.changed().stream().filter(row -> row.newCode() != null).forEach(row -> {
            shown.put(row.code(), row.newCode());
            if (known.containsKey(row.code()) && codes.renames(known.get(row.code()), row.newCode()) && reserved.contains(row.newCode())) {
                shown.remove(row.newCode());
            }
        });
        body.deleted().forEach(row -> shown.remove(row.code()));
        body.added().stream().map(NewProgram::code).filter(reserved::contains).forEach(shown::remove);
        return shown;
    }

    private static void checkCode(String field, String code, List<String> all, List<FieldError> wrong) {
        if (code != null && Collections.frequency(all, code) > 1 && wrong.stream().noneMatch(error -> error.name().equals(field))) {
            wrong.add(FieldError.of(field, FieldError.IN_USE));
        }
    }
}
