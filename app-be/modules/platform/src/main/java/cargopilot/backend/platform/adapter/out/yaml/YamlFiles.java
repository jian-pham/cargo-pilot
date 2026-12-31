package cargopilot.backend.platform.adapter.out.yaml;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import tools.jackson.databind.json.JsonMapper;

/** Files of one kind, of which every module can bring some. */
final class YamlFiles {
    private YamlFiles() {}

    static Resource[] find(String pattern) {
        try {
            return new PathMatchingResourcePatternResolver().getResources(pattern);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static <T> List<T> read(JsonMapper json, Class<T> shape, Resource... files) {
        var parts = new ArrayList<T>();
        for (Resource file : files) {
            try (var text = file.getInputStream()) {
                parts.add(json.convertValue(new Yaml(new SafeConstructor(new LoaderOptions())).load(text), shape));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
        return parts;
    }
}
