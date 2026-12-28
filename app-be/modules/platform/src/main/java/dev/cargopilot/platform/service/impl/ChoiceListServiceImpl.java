package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.choices.ChoiceUse;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.config.ChoiceListDeclarations;
import dev.cargopilot.platform.config.ChoiceListDeclarations.ChoiceList;
import dev.cargopilot.platform.constant.ChoiceListKind;
import dev.cargopilot.platform.dto.ChangedChoice;
import dev.cargopilot.platform.dto.ChoiceChanges;
import dev.cargopilot.platform.dto.ChoiceListResponse;
import dev.cargopilot.platform.dto.ChoiceResponse;
import dev.cargopilot.platform.entity.Choice;
import dev.cargopilot.platform.mapper.ChoiceMapper;
import dev.cargopilot.platform.repository.ChoiceRepository;
import dev.cargopilot.platform.service.ChoiceListService;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Rule numbers: app-document/01-business/code-lists.md. */
@Service
@Transactional(readOnly = true)
class ChoiceListServiceImpl implements ChoiceListService {
    private static final String LIST_FIXED = "listFixed";
    private static final String LAST_CHOICE = "lastChoice";
    private static final String CHOICE_IN_USE = "choiceInUse";

    private final ChoiceListDeclarations declared;
    private final ChoiceRepository choices;
    private final ChoiceSave steps;
    private final Saves saves;
    private final Map<String, List<ChoiceUse>> uses;
    private final PackageCheck packages;
    private final CompanyMenu menu;
    private final MessageSource texts;
    private final ChoiceMapper mapper;

    ChoiceListServiceImpl(ChoiceListDeclarations declared, ChoiceRepository choices, ChoiceSave steps, Saves saves, List<ChoiceUse> uses,
            PackageCheck packages, CompanyMenu menu, MessageSource texts, ChoiceMapper mapper) {
        this.declared = declared;
        this.choices = choices;
        this.steps = steps;
        this.saves = saves;
        this.uses = uses.stream().collect(Collectors.groupingBy(ChoiceUse::list));
        this.packages = packages;
        this.menu = menu;
        this.texts = texts;
        this.mapper = mapper;
        declared.lists().forEach((code, list) -> {
            if (list.kind() == ChoiceListKind.OPEN && !this.uses.containsKey(code)) {
                throw new IllegalStateException("no ChoiceUse says which choices of " + code + " are used, so one that is could be deleted");
            }
        });
    }

    @Override
    public List<ChoiceListResponse> list(RequestContext caller) {
        var programs = menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM).toList();
        return declared.lists().entrySet().stream().filter(entry -> isShown(entry.getValue(), caller)).map(entry -> {
            var list = entry.getValue();
            var screens = programs.stream().filter(node -> list.fields().containsKey(node.code()) && packages.shows(caller.tenant(), node.code()))
                    .map(node -> node.nameIn(caller.locale())).toList();
            return new ChoiceListResponse(entry.getKey(), texts.getMessage("choice-list." + entry.getKey(), null, caller.locale()), list.kind(), screens);
        }).sorted(Comparator.comparing(ChoiceListResponse::name, Collator.getInstance(caller.locale()))).toList();
    }

    @Override
    public List<ChoiceResponse> choices(String list, RequestContext caller) {
        shown(list, caller);
        return choices.findInOrder(List.of(list)).stream().map(mapper::toResponse).toList();
    }

    @Override
    @Transactional
    public List<ChoiceResponse> save(String list, ChoiceChanges body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var kind = shown(list, caller).kind();
        choices.lock(list);
        // Asked again, because only now is there what another administrator added while this one waited.
        var known = choices.findInOrder(List.of(list)).stream().collect(Collectors.toMap(Choice::getId, Function.identity()));
        check(list, kind, body, known);
        var saved = new ArrayList<Choice>();
        body.added().forEach(row -> saved.add(saves.create(steps, new ChoiceSave.Added(list, row))));
        body.changed().forEach(row -> saved.add(saves.change(steps, row.id(), row.version(), row)));
        // Row by row, never by one query: the history hears only of those.
        body.deleted().forEach(row -> choices.delete(known.get(row.id())));
        return saved.stream().map(mapper::toResponse).toList();
    }

    /** Rule 9: one screen that the company can use is enough. */
    private boolean isShown(ChoiceList list, RequestContext caller) {
        return list.fields().keySet().stream().anyMatch(program -> packages.shows(caller.tenant(), program));
    }

    private ChoiceList shown(String code, RequestContext caller) {
        var list = declared.lists().get(code);
        if (list == null || !isShown(list, caller)) {
            throw Problem.notFound("choice list", code);
        }
        return list;
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(String list, ChoiceListKind kind, ChoiceChanges body, Map<Long, Choice> known) {
        var wrong = new ArrayList<FieldError>();
        var stale = new ArrayList<FieldError>();
        boolean fixed = kind == ChoiceListKind.FIXED;

        // A code that is deleted in the same save counts as well: the new choice would be taken for the old one.
        var codes = known.values().stream().map(Choice::getCode).collect(Collectors.toCollection(HashSet::new));
        for (int i = 0; i < body.added().size(); i++) {
            var row = body.added().get(i);
            String at = "added[" + i + "]";
            if (fixed) {
                wrong.add(FieldError.of(at + ".code", LIST_FIXED));
            } else if (!codes.add(row.code())) {
                wrong.add(FieldError.of(at + ".code", FieldError.IN_USE));
            }
            wrong.addAll(wrongNames(at, row.names(), Map.of()));
        }

        var seen = new HashSet<Long>();
        for (int i = 0; i < body.changed().size(); i++) {
            var row = body.changed().get(i);
            var choice = known.get(row.id());
            String at = "changed[" + i + "]";
            if (choice == null || !seen.add(row.id())) {
                wrong.add(FieldError.of(at + ".id", FieldError.INVALID));
                continue;
            }
            if (choice.getVersion() != row.version()) {
                stale.add(FieldError.of(at + ".version", FieldError.STALE));
            }
            wrong.addAll(wrongNames(at, row.names(), choice.getNames()));
        }
        if (fixed) {
            wrong.addAll(withoutActive(body.changed(), known));
        }

        var used = used(list, body, known);
        for (int i = 0; i < body.deleted().size(); i++) {
            var row = body.deleted().get(i);
            var choice = known.get(row.id());
            String at = "deleted[" + i + "]";
            // Those of a fixed list are only renamed, ordered and hidden.
            if (choice == null || !seen.add(row.id()) || choice.isProduct() || fixed) {
                wrong.add(FieldError.of(at + ".code", FieldError.INVALID));
            } else if (used.contains(choice.getCode())) {
                wrong.add(FieldError.of(at + ".code", CHOICE_IN_USE));
            } else if (choice.getVersion() != row.version()) {
                stale.add(FieldError.of(at + ".version", FieldError.STALE));
            }
        }

        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
    }

    private List<FieldError> wrongNames(String row, Map<String, String> sent, Map<String, String> had) {
        try {
            steps.names(sent, had);
            return List.of();
        } catch (Problem wrong) {
            return wrong.inRow(row, "names");
        }
    }

    /** Rule 6: every row that would take the last active choice away. */
    private static List<FieldError> withoutActive(List<ChangedChoice> changed, Map<Long, Choice> known) {
        var active = known.values().stream().filter(Choice::isActive).map(Choice::getId).collect(Collectors.toCollection(HashSet::new));
        var before = Set.copyOf(active);
        changed.forEach(row -> {
            if (row.active()) {
                active.add(row.id());
            } else {
                active.remove(row.id());
            }
        });
        var wrong = new ArrayList<FieldError>();
        for (int i = 0; active.isEmpty() && i < changed.size(); i++) {
            if (before.contains(changed.get(i).id())) {
                wrong.add(FieldError.of("changed[" + i + "].active", LAST_CHOICE));
            }
        }
        return wrong;
    }

    /** Asked only after the rows are locked, so that no record can get one of them any more. */
    private Set<String> used(String list, ChoiceChanges body, Map<Long, Choice> known) {
        var codes = body.deleted().stream().map(row -> known.get(row.id())).filter(choice -> choice != null).map(Choice::getCode).toList();
        if (codes.isEmpty()) {
            return Set.of();
        }
        return uses.getOrDefault(list, List.of()).stream().flatMap(use -> use.used(codes).stream()).collect(Collectors.toSet());
    }
}
