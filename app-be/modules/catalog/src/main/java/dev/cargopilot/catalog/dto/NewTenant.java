package dev.cargopilot.catalog.dto;

import dev.cargopilot.common.web.Problem;
import java.time.ZoneId;
import java.util.Currency;
import java.util.Locale;
import java.util.Set;

/** A company to add. The code can never be changed later. */
public record NewTenant(String code, String name, String customerCode, String country, String currency, String timeZone, String language) {
    private static final Set<String> LANGUAGES = Set.of("en", "vi");

    public NewTenant {
        require(code != null && code.matches("[a-z][a-z0-9-]{1,29}"), "code");
        require(name != null && !name.isBlank() && name.length() <= 200, "name");
        require(customerCode != null, "customerCode");
        require(country != null && Set.of(Locale.getISOCountries()).contains(country), "country");
        require(currency != null && Currency.getAvailableCurrencies().stream().anyMatch(c -> c.getCurrencyCode().equals(currency)), "currency");
        require(timeZone != null && ZoneId.getAvailableZoneIds().contains(timeZone), "timeZone");
        require(language != null && LANGUAGES.contains(language), "language");
    }

    private static void require(boolean valid, String field) {
        if (!valid) {
            throw Problem.field(field, "invalid");
        }
    }
}
