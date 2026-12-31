package cargopilot.backend.common.error.adapter.web;

import cargopilot.backend.common.error.ApiError;
import cargopilot.backend.common.error.ApiErrors;
import cargopilot.backend.common.error.CommonError;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Answers what fails before a controller is reached, such as in a filter or in the check of the address. Without it
 * Spring answers with a body of its own shape. Only the server can come here: a caller who asks for it is refused.
 */
@RestController
class ErrorPageController implements ErrorController {
    private final ApiErrors errors;

    ErrorPageController(ApiErrors errors) {
        this.errors = errors;
    }

    @RequestMapping("${spring.web.error.path:/error}")
    ResponseEntity<ApiError> error(HttpServletRequest request) {
        int status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE) instanceof Integer known ? known : CommonError.INTERNAL.status();
        return ResponseEntity.status(status).body(errors.of(request, status, CommonError.ofStatus(status), "refused before it reached the API", List.of()));
    }
}
