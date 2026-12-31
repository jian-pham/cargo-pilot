package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.platform.api.ProductMenuService.Product;

/** Whether the database of a company and the catalog come from the same release. */
public interface ReleaseCheck {
    /**
     * Called with what each company's database says, before that database is served.
     *
     * @throws cargopilot.backend.catalog.domain.error.ProductDifference when it has other programs or buttons than the catalog
     */
    void compare(Product read);
}
