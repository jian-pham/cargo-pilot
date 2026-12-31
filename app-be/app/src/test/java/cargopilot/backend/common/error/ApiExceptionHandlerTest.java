package cargopilot.backend.common.error;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.error.adapter.web.ApiExceptionHandler;
import cargopilot.backend.common.tenancy.TenantUnavailableException;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.context.support.StaticMessageSource;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.i18n.FixedLocaleResolver;
import tools.jackson.databind.json.JsonMapper;

/** Each kind of failure, without a database. */
class ApiExceptionHandlerTest {
    @RestController
    static class Failing {
        Exception next;

        @GetMapping("/fail")
        void fail() throws Exception {
            throw next;
        }

        @GetMapping("/needs")
        void needs(@RequestParam String from) {}

        @PostMapping("/body")
        void body(@RequestBody Set<Integer> body) {}
    }

    private final Failing failing = new Failing();
    private final MockMvc http;

    ApiExceptionHandlerTest() {
        var texts = new StaticMessageSource();
        texts.setUseCodeAsDefaultMessage(true);
        var errors = new ApiErrors(texts, new FixedLocaleResolver(Locale.ENGLISH), JsonMapper.shared());
        http = MockMvcBuilders.standaloneSetup(failing).setControllerAdvice(new ApiExceptionHandler(errors)).build();
    }

    static Stream<Arguments> failures() {
        return Stream.of(
                Arguments.of(Problem.of(CommonError.CONFLICT, "x"), 409, "conflict"),
                Arguments.of(Problem.field("eta", "beforeEtd"), 400, "validation"),
                Arguments.of(new ConstraintViolationException(Set.of()), 400, "validation"),
                Arguments.of(new BadCredentialsException("x"), 401, "unauthenticated"),
                Arguments.of(new AccessDeniedException("x"), 403, "forbidden"),
                Arguments.of(new OptimisticLockingFailureException("x"), 409, "staleVersion"),
                Arguments.of(new DataIntegrityViolationException("x", new SQLException("secret", "23505")), 409, "conflict"),
                Arguments.of(new DataIntegrityViolationException("x", new SQLException("secret", "22021")), 400, "malformed"),
                Arguments.of(new MaxUploadSizeExceededException(1), 413, "tooLarge"),
                Arguments.of(new CannotAcquireLockException("x"), 503, "unavailable"),
                Arguments.of(new QueryTimeoutException("x"), 503, "unavailable"),
                Arguments.of(new DataAccessResourceFailureException("secret"), 503, "unavailable"),
                Arguments.of(new CannotCreateTransactionException("secret"), 503, "unavailable"),
                Arguments.of(new IllegalStateException("secret", new TenantUnavailableException("x", null)), 503, "unavailable"),
                Arguments.of(new IllegalStateException("secret"), 500, "internal"));
    }

    @ParameterizedTest
    @MethodSource("failures")
    void eachFailureHasItsStatusAndCodeAndTellsNoSecret(Exception failure, int status, String code) throws Exception {
        failing.next = failure;
        check(http.perform(MockMvcRequestBuilders.get("/fail")).andReturn().getResponse(), status, code);
    }

    @ParameterizedTest
    @MethodSource("requests")
    void eachWrongRequestIsRefused(HttpMethod method, String path, String type, int status, String code) throws Exception {
        check(http.perform(MockMvcRequestBuilders.request(method, path).contentType(type).content("{")).andReturn().getResponse(), status, code);
    }

    static Stream<Arguments> requests() {
        String json = MediaType.APPLICATION_JSON_VALUE;
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/needs", json, 400, "validation"),
                Arguments.of(HttpMethod.POST, "/body", json, 400, "malformed"),
                Arguments.of(HttpMethod.POST, "/body", MediaType.TEXT_PLAIN_VALUE, 415, "unsupportedMediaType"),
                Arguments.of(HttpMethod.DELETE, "/body", json, 405, "methodNotAllowed"));
    }

    private static void check(MockHttpServletResponse response, int status, String code) throws Exception {
        String body = response.getContentAsString();
        var json = JsonMapper.shared().readTree(body);
        assertThat(json.propertyNames()).containsExactly("status", "code", "message", "detail", "fields");
        assertThat(response.getStatus()).isEqualTo(status);
        assertThat(json.path("status").asInt()).isEqualTo(status);
        assertThat(json.path("code").asString()).isEqualTo(code);
        assertThat(body).doesNotContain("secret");
    }
}
