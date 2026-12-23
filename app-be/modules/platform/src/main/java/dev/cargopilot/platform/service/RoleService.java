package dev.cargopilot.platform.service;

import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.NewRole;
import dev.cargopilot.platform.dto.RoleChange;
import dev.cargopilot.platform.dto.RoleControlsChange;
import dev.cargopilot.platform.dto.RoleControlsResponse;
import dev.cargopilot.platform.dto.RoleResponse;

/** The roles of the current company. Nobody gives a role more than they may do themselves, nor what the company has not bought. */
public interface RoleService {
    PageResult<RoleResponse> list(PageQuery query);

    RoleControlsResponse create(NewRole body, RequestContext caller);

    RoleResponse rename(long id, RoleChange body, RequestContext caller);

    /** Refused while anybody has the role, also somebody inactive. */
    void delete(long id, RequestContext caller);

    RoleControlsResponse controls(long id, RequestContext caller);

    /** What the role has outside the package stays, without effect, so that buying it again brings it back. */
    RoleControlsResponse changeControls(long id, RoleControlsChange body, RequestContext caller);
}
