package cargopilot.backend.catalog.adapter.in.startup;

import cargopilot.backend.catalog.application.dto.administrator.NewAdministrator;
import cargopilot.backend.catalog.application.port.in.AdministratorService;
import jakarta.validation.Validator;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ExitCodeGenerator;
import org.springframework.stereotype.Component;

/**
 * {@code --create-administrator=<login>} lets somebody in when nobody can sign in (three-levels.md). The application then serves nobody
 * and ends. The link is printed and never logged: whoever reads the log must not be able to use it.
 */
@Component
class AdministratorCommand implements ApplicationRunner, ExitCodeGenerator {
    /** The main class looks for it too, to serve nobody. */
    private static final String OPTION = "create-administrator";

    private final AdministratorService administrators;
    private final Validator validator;
    private int exitCode;

    AdministratorCommand(AdministratorService administrators, Validator validator) {
        this.administrators = administrators;
        this.validator = validator;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        if (!arguments.containsOption(OPTION)) {
            return;
        }
        var logins = arguments.getOptionValues(OPTION);
        String login = logins.size() == 1 ? logins.getFirst() : "";
        if (!validator.validate(new NewAdministrator(login, login)).isEmpty()) {
            refuse("give one login of letters, digits and . _ @ -, such as --" + OPTION + "=anna");
            return;
        }
        try {
            var link = administrators.letIn(login);
            System.out.println("\n" + login + " chooses a password here, once:\n" + link.link() + "\n");
        } catch (IllegalStateException refusal) {
            refuse(refusal.getMessage());
        }
    }

    private void refuse(String reason) {
        System.err.println("\nRefused: " + reason + "\n");
        exitCode = 1;
    }

    @Override
    public int getExitCode() {
        return exitCode;
    }
}
