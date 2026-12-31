package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.domain.error.ProductDifference;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.MenuLayer;
import cargopilot.backend.platform.api.MenuNode;
import cargopilot.backend.platform.api.MenuTree;
import cargopilot.backend.platform.api.ProductMenuService.Product;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * The menu that the release brings, with what the catalog changes in it. Only the databases of the companies have the first part, so it is known
 * as soon as one was opened. {@link CatalogCopy} changes it for one caller at a time; everybody may read meanwhile.
 */
class ProductMenu {
    /** From the first company's database that was opened. Every one has the same: one release wrote them all. */
    private volatile List<MenuNode> released;
    /** The same with the programs that the system administrator added. */
    private volatile MenuTree product;
    private volatile MenuTree standard = MenuTree.of(List.of());
    private volatile ProductDifference difference;

    MenuTree standard() {
        return standard;
    }

    Optional<MenuTree> product() {
        return Optional.ofNullable(product);
    }

    boolean has(String program) {
        return released != null && released.stream().anyMatch(node -> node.kind() == MenuKind.PROGRAM && node.code().equals(program));
    }

    /** @throws ProductDifference when this database has other programs or buttons than the catalog */
    void compare(Product read, Snapshot now) {
        try {
            ProductDifference.refuse(now.release().programs(), now.release().buttons(), read);
        } catch (ProductDifference e) {
            difference = e;
            throw e;
        }
        if (released == null) {
            released = List.copyOf(read.menu());
            merge(now);
        }
    }

    void mustHaveAgreed() {
        if (released == null && difference != null) {
            throw difference;
        }
    }

    void merge(Snapshot now) {
        if (released != null) {
            var nodes = new ArrayList<MenuNode>();
            released.forEach(node -> nodes.add(node.kind() == MenuKind.PROGRAM && now.names().containsKey(node.code()) ? node.named(now.names().get(node.code())) : node));
            // After the others: one with a code that the product reserves takes the place of that entry.
            now.added().stream().map(AddedProgram::toNode).filter(node -> released.stream().anyMatch(group -> group.kind() == MenuKind.GROUP && group.code().equals(node.parentCode())))
                    .forEach(nodes::add);
            nodes.replaceAll(node -> node.kind() == MenuKind.PROGRAM ? node.shownAs(now.aliases().get(node.code())) : node);
            product = MenuTree.of(nodes);
            standard = product.with(now.menu(), MenuLayer.STANDARD_PREFIX);
        }
    }
}
