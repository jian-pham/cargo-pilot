package cargopilot.backend.gateway.adapter.web;

import org.springframework.cloud.gateway.server.mvc.filter.HttpHeadersFilter.RequestHttpHeadersFilter;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.function.ServerRequest;

/**
 * Tells the application who connected to the gateway, for the history of sign-ins. Always the address of the connection and
 * never what the caller wrote in this or a forwarded header, so nobody can invent it. When something stands in front of the
 * gateway, such as the server of the frontend, it is the address of that.
 */
@Component
class ClientAddressHeader implements RequestHttpHeadersFilter {
    static final String NAME = "X-Client-Address";

    @Override
    public HttpHeaders apply(HttpHeaders sent, ServerRequest request) {
        var passedOn = new HttpHeaders();
        passedOn.addAll(sent);
        passedOn.set(NAME, request.servletRequest().getRemoteAddr());
        return passedOn;
    }
}
