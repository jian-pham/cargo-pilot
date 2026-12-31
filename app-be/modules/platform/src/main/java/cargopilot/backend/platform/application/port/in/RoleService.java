package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.role.NewRole;
import cargopilot.backend.platform.application.dto.role.RoleChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsChange;
import cargopilot.backend.platform.application.dto.role.RoleControlsResponse;
import cargopilot.backend.platform.application.dto.role.RoleResponse;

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
