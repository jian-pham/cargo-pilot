package cargopilot.backend.common.i18n;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The code of one of {@link Languages}. Null is valid, as for every constraint but NotNull. */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SupportedLanguage.Validator.class)
public @interface SupportedLanguage {
    String message() default "is not a supported language";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    /** Spring makes it, so it can be given the list. */
    class Validator implements ConstraintValidator<SupportedLanguage, String> {
        private final Languages languages;

        public Validator(Languages languages) {
            this.languages = languages;
        }

        @Override
        public boolean isValid(String code, ConstraintValidatorContext context) {
            return code == null || languages.supports(code);
        }
    }
}
