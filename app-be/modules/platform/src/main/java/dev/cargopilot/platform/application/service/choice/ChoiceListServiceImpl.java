package dev.cargopilot.platform.application.service.choice;

import dev.cargopilot.common.choices.ChoiceUse;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.TableChanges;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.application.dto.choice.ChoiceChanges;
import dev.cargopilot.platform.application.dto.choice.ChoiceListResponse;
import dev.cargopilot.platform.application.dto.choice.ChoiceResponse;
import dev.cargopilot.platform.application.mapper.ChoiceMapper;
import dev.cargopilot.platform.application.port.in.ChoiceListService;
import dev.cargopilot.platform.application.port.out.ChoiceStore;
import dev.cargopilot.platform.application.service.menu.CompanyMenu;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations.ChoiceList;
import dev.cargopilot.platform.domain.model.ChoiceListKind;
import java.text.Collator;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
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
    private final ChoiceStore choices;
    private final Languages languages;
    private final Saves saves;
    private final Map<String, List<ChoiceUse>> uses;
    private final PackageCheck packages;
    private final CompanyMenu menu;
    private final MessageSource texts;
    private final ChoiceMapper mapper;

    ChoiceListServiceImpl(ChoiceListDeclarations declared, ChoiceStore choices, Languages languages, Saves saves, List<ChoiceUse> uses,
            PackageCheck packages, CompanyMenu menu, MessageSource texts, ChoiceMapper mapper) {
        this.declared = declared;
        this.choices = choices;
        this.languages = languages;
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
        var steps = new ChoiceSave(choices, languages, uses.getOrDefault(list, List.of()), list, kind, choices.findInOrder(List.of(list)));
        return saves.saveTable(steps, new TableChanges<>(body.added(), body.changed(), body.deleted())).stream().map(mapper::toResponse).toList();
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
}
