package cargopilot.backend.catalog.application.service.program;

import cargopilot.backend.catalog.application.dto.program.NewProgram;
import cargopilot.backend.catalog.application.dto.program.ProgramChange;
import cargopilot.backend.catalog.application.dto.program.ProgramChanges;
import cargopilot.backend.catalog.application.dto.program.SystemProgramResponse;
import cargopilot.backend.catalog.application.mapper.ProgramMapper;
import cargopilot.backend.catalog.application.port.in.ProgramService;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.service.program.save.ProgramEdits;
import cargopilot.backend.catalog.application.service.program.save.ProgramRows;
import cargopilot.backend.catalog.application.service.program.save.ProgramTableCheck;
import cargopilot.backend.catalog.application.service.program.util.ProgramAnswers;
import cargopilot.backend.catalog.application.service.program.util.ProgramCodes;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.error.Problem;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class ProgramServiceImpl implements ProgramService {
    private final SoldProgramStore programs;
    private final ProgramCodes codes;
    private final ProgramTableCheck table;
    private final ProgramEdits edits;
    private final ProgramRows rows;
    private final ProgramAnswers answers;
    private final ProgramMapper mapper;

    ProgramServiceImpl(SoldProgramStore programs, ProgramCodes codes, ProgramTableCheck table, ProgramEdits edits, ProgramRows rows, ProgramAnswers answers,
            ProgramMapper mapper) {
        this.programs = programs;
        this.codes = codes;
        this.table = table;
        this.edits = edits;
        this.rows = rows;
        this.answers = answers;
        this.mapper = mapper;
    }

    @Override
    public List<SystemProgramResponse> list() {
        var listed = programs.findAllByOrderByName();
        var known = listed.stream().map(Program::getCode).collect(Collectors.toSet());
        return Stream.concat(answers.of(listed).stream(), codes.reserved(known).values().stream().map(mapper::toReserved)).toList();
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse add(NewProgram body) {
        codes.requireFreeUrl(body.url(), body.code());
        codes.requireFreeCode("code", body.code(), body.code());
        return answers.of(rows.insert(body));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public SystemProgramResponse change(String code, ProgramChange body) {
        var program = existing(code);
        Problem.checkVersion(body.version(), program.getVersion());
        codes.requireFreeUrl(body.url(), code);
        codes.requireFreeCode("newCode", body.newCode(), code);
        edits.apply(program, body);
        return answers.of(program);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<SystemProgramResponse> save(ProgramChanges body) {
        var known = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, Function.identity()));
        table.check(body, known);
        var reserved = codes.reserved(known.keySet());
        body.changed().forEach(row -> {
            if (known.containsKey(row.code())) {
                edits.apply(known.get(row.code()), row.change());
            } else {
                known.put(row.code(), rows.takeOver(row, reserved.get(row.code())));
            }
        });
        // The one that was typed first stands first in its group.
        var added = body.added().reversed().stream().map(rows::insert).toList();
        body.deleted().forEach(row -> rows.remove(known.get(row.code())));
        return answers.of(Stream.concat(added.reversed().stream(), body.changed().stream().map(row -> known.get(row.code()))).toList());
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void delete(String code) {
        var program = existing(code);
        rows.requireRemovable(program);
        rows.remove(program);
    }

    private Program existing(String code) {
        return programs.findByCode(code).orElseThrow(() -> Problem.notFound("program", code));
    }
}
