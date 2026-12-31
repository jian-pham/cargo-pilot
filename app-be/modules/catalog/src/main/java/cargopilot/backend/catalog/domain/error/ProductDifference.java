package cargopilot.backend.catalog.domain.error;

import cargopilot.backend.platform.api.ProductMenuService.Product;
import cargopilot.backend.platform.api.ProgramButton;
import java.util.Set;
import java.util.TreeSet;

/**
 * The migrations of the catalog and those of platform list the same programs and buttons. When they do not, a button could be given
 * to nobody, or a program could not be turned off.
 */
public class ProductDifference extends RuntimeException {
    private ProductDifference(String message) {
        super(message);
    }

    public static void refuse(Set<String> programs, Set<ProgramButton> buttons, Product product) {
        var differ = new TreeSet<String>();
        addMissing(differ, programs, product.programs(), "only in the catalog");
        addMissing(differ, product.programs(), programs, "not in the catalog");
        addMissing(differ, buttons, product.buttons(), "only in the catalog");
        addMissing(differ, product.buttons(), buttons, "not in the catalog");
        if (!differ.isEmpty()) {
            throw new ProductDifference("the programs and buttons of the catalog and of the company's database differ: " + String.join("; ", differ));
        }
    }

    private static <T> void addMissing(Set<String> differ, Set<T> in, Set<T> notIn, String what) {
        in.stream().filter(one -> !notIn.contains(one)).forEach(one -> differ.add(one + " " + what));
    }
}
