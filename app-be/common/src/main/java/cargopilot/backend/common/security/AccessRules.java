package cargopilot.backend.common.security;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/** The rules of every module. Which role has which permission is not here: tenants decide that in their database. */
public record AccessRules(List<AccessRule> rules) {
    private static final String FILES = "classpath*:access-rules/*.yml";

    public AccessRules {
        var seen = new TreeSet<String>();
        for (AccessRule rule : rules) {
            if (!seen.add(rule.key())) {
                throw new IllegalStateException("two access rules for " + rule.key());
            }
        }
    }

    public static AccessRules load() {
        try {
            var rules = new ArrayList<AccessRule>();
            for (Resource file : new PathMatchingResourcePatternResolver().getResources(FILES)) {
                rules.addAll(read(file));
            }
            return new AccessRules(List.copyOf(rules));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static List<AccessRule> read(Resource file) throws IOException {
        var source = ConfigurationPropertySources.from(new YamlPropertySourceLoader().load(file.getDescription(), file));
        return new Binder(source).bind("rules", Bindable.listOf(AccessRule.class))
                .orElseThrow(() -> new IllegalStateException("no rules in " + file.getDescription()));
    }

    /** Fails unless the rules and the APIs of the application are exactly the same set. */
    public void mustMatch(Set<String> apis) {
        var named = rules.stream().map(AccessRule::key).collect(Collectors.toCollection(TreeSet::new));
        var unnamed = new TreeSet<>(apis);
        unnamed.removeAll(named);
        named.removeAll(apis);
        if (!unnamed.isEmpty() || !named.isEmpty()) {
            throw new IllegalStateException("access-rules files are wrong. APIs without a rule: " + unnamed + ". Rules without an API: " + named);
        }
    }
}
