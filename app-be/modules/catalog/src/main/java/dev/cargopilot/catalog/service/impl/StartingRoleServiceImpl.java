package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.StartingRightsChange;
import dev.cargopilot.catalog.dto.StartingRightsResponse;
import dev.cargopilot.catalog.dto.StartingRoleResponse;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.entity.StartingControl;
import dev.cargopilot.catalog.entity.StartingRole;
import dev.cargopilot.catalog.mapper.ProgramMapper;
import dev.cargopilot.catalog.repository.SoldControlRepository;
import dev.cargopilot.catalog.repository.StartingRoleRepository;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.catalog.service.StartingRoleService;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.ProgramButton;
import dev.cargopilot.platform.api.StandardMenu;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class StartingRoleServiceImpl implements StartingRoleService {
    private final StartingRoleRepository roles;
    private final SoldControlRepository controls;
    private final ProgramService programs;
    private final StandardMenu menu;
    private final AuditTrail audit;
    private final ProgramMapper mapper;

    StartingRoleServiceImpl(StartingRoleRepository roles, SoldControlRepository controls, ProgramService programs, StandardMenu menu, AuditTrail audit, ProgramMapper mapper) {
        this.roles = roles;
        this.controls = controls;
        this.programs = programs;
        this.menu = menu;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Override
    public List<StartingRoleResponse> list() {
        return roles.findAllByOrderById().stream().map(mapper::toResponse).toList();
    }

    @Override
    public StartingRightsResponse rights(String code, Locale locale) {
        return answer(existing(code), locale);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public StartingRightsResponse change(String code, StartingRightsChange body, Locale locale) {
        var role = existing(code);
        Problem.checkVersion(body.version(), role.getVersion());
        var all = controls.findAll().stream().collect(Collectors.toMap(ProgramControl::getCode, Function.identity()));
        if (!all.keySet().containsAll(body.controls())) {
            throw Problem.field("controls", FieldError.INVALID);
        }
        var wanted = new HashSet<>(body.controls());
        body.controls().stream().map(ProgramButton::openingOf).filter(all::containsKey).forEach(wanted::add);
        var before = AuditTrail.StartingRights.of(role);
        role.allowOnly(wanted.stream().map(button -> new StartingControl(all.get(button).getProgramCode(), button)).toList());
        var after = AuditTrail.StartingRights.of(role);
        if (!after.equals(before)) {
            audit.add(AuditAction.CHANGE_STARTING_ROLE, null, before, after);
        }
        // Flushed here so that the answer carries the new version.
        roles.flush();
        return answer(role, locale);
    }

    @Override
    public Map<String, Set<String>> rights() {
        // A release that replaced an added program may have left out a button of it.
        var exist = controls.findAll().stream().map(ProgramControl::getCode).collect(Collectors.toSet());
        return roles.findAll().stream().collect(Collectors.toMap(StartingRole::getCode, role -> role.getControlCodes().stream().filter(exist::contains).collect(Collectors.toSet())));
    }

    /** In the order of the standard menu, as far as it is known. */
    private StartingRightsResponse answer(StartingRole role, Locale locale) {
        var names = programs.list().stream().collect(Collectors.toMap(SystemProgramResponse::code, SystemProgramResponse::name));
        // As the menu calls them, once it is known.
        menu.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM).forEach(node -> names.put(node.code(), node.nameIn(locale)));
        var order = menu.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM).map(MenuNode::code).toList();
        var given = role.getControlCodes();
        return new StartingRightsResponse(mapper.toResponse(role), controls.findAllByOrderBySortOrderAscIdAsc().stream()
                .sorted(Comparator.<ProgramControl>comparingInt(control -> order.indexOf(control.getProgramCode())).thenComparing(ProgramControl::getProgramCode))
                .map(control -> mapper.toStarting(control, names.get(control.getProgramCode()), given.contains(control.getCode()), locale)).toList(), role.getVersion());
    }

    private StartingRole existing(String code) {
        return roles.findByCode(code).orElseThrow(() -> Problem.notFound("starting role", code));
    }
}
