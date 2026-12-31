package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.signin.PasswordLinkResponse;
import cargopilot.backend.platform.application.dto.user.NewUser;
import cargopilot.backend.platform.application.dto.user.UserChange;
import cargopilot.backend.platform.application.dto.user.UserCreated;
import cargopilot.backend.platform.application.dto.user.UserLimitResponse;
import cargopilot.backend.platform.application.dto.user.UserResponse;

/** The users of the current company, as its administrators manage them. Nobody ever sees or chooses the password of another. */
public interface UserService {
    /** {@code office} is the code of one office, or null for all of them. */
    PageResult<UserResponse> list(PageQuery query, String office);

    /** How many active users there are, and how many there may be. */
    UserLimitResponse limit(RequestContext caller);

    UserResponse get(long id);

    /** What was changed on this user, newest first. It never holds a password or a link. */
    PageResult<ChangeResponse> history(long id, PageQuery query);

    /** Refused when the package allows no more active users, or when a role has a right that the caller lacks. */
    UserCreated create(NewUser body, RequestContext caller);

    /** Making somebody inactive ends all their sessions, and is possible also after the end of the subscription. */
    UserResponse change(long id, UserChange body, RequestContext caller);

    /**
     * A new link in place of the one before. It ends all sessions of the user. Only for somebody with no more rights than the
     * caller: whoever has the link can sign in as that user.
     */
    PasswordLinkResponse makeLink(long id, RequestContext caller);
}
