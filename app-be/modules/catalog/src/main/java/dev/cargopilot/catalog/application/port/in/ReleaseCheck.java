package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.platform.api.ProductMenuService.Product;

/** Whether the database of a company and the catalog come from the same release. */
public interface ReleaseCheck {
    /**
     * Called with what each company's database says, before that database is served.
     *
     * @throws dev.cargopilot.catalog.domain.error.ProductDifference when it has other programs or buttons than the catalog
     */
    void compare(Product read);
}
