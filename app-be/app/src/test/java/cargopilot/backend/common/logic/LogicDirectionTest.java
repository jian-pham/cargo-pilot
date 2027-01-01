package cargopilot.backend.common.logic;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.trial.application.port.in.DemoOrderService;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.stereotype.Service;

/** Calls go one way: service of a record, RecordGate and its steps, logic of an option, data (ADR 0039, point 7). A new class is checked without editing this. */
class LogicDirectionTest {
    private static final String ROOT = "cargopilot.backend";

    private final JavaClasses classes = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages(ROOT);

    private static boolean isLogic(JavaClass type) {
        return type.isAnnotatedWith(OptionLogic.class);
    }

    /** An interface of an api package is let through: data of another module comes that way. */
    private static boolean isBefore(JavaClass type) {
        String name = type.getPackageName() + ".";
        return name.startsWith(ROOT + ".common.saving.") || type.isAssignableTo(OptStep.class) || type.isAssignableTo(SaveSteps.class) || type.isAnnotatedWith(Service.class)
                || name.contains(".application.port.in.") || isLogic(type);
    }

    private record Path(JavaClass type, String names) {}

    /** What each class of logic reaches against the direction, itself or through a helper. */
    private static List<String> wrongWays(JavaClasses among) {
        var wrong = new ArrayList<String>();
        among.stream().filter(LogicDirectionTest::isLogic).forEach(logic -> {
            var seen = new HashSet<JavaClass>(Set.of(logic));
            var open = new ArrayDeque<>(List.of(new Path(logic, logic.getSimpleName())));
            while (!open.isEmpty()) {
                var from = open.remove();
                for (var dependency : from.type().getDirectDependenciesFromSelf()) {
                    JavaClass target = dependency.getTargetClass().getBaseComponentType();
                    if (target.getPackageName().startsWith(ROOT) && seen.add(target)) {
                        String names = from.names() + " -> " + target.getSimpleName();
                        if (isBefore(target)) {
                            wrong.add(names);
                        } else {
                            open.add(new Path(target, names));
                        }
                    }
                }
            }
        });
        return wrong;
    }

    @Test
    void theLogicOfAnOptionCallsNothingThatCallsIt() {
        assertThat(classes.stream().filter(LogicDirectionTest::isLogic)).isNotEmpty();
        assertThat(wrongWays(classes)).isEmpty();
    }

    /** Or it would escape the test above. */
    @Test
    void whoeverReadsAnOptionIsItsLogicOrAStep() {
        var others = classes.stream().flatMap(type -> type.getFields().stream()).filter(field -> field.getRawType().isEquivalentTo(LogicOption.class))
                .flatMap(field -> field.getAccessesToSelf().stream().map(access -> access.getOriginOwner()).filter(type -> !type.equals(field.getOwner())))
                .filter(type -> !type.getPackageName().endsWith(".config") && !isLogic(type) && !type.isAssignableTo(OptStep.class))
                .map(JavaClass::getSimpleName).collect(Collectors.toCollection(TreeSet::new));
        assertThat(others).isEmpty();
    }

    @OptionLogic
    private static class Good {
        LogicOption<?> option;
    }

    @OptionLogic
    private static class CallsGate {
        RecordGate gate;
    }

    private static class Helper {
        OptStep<?, ?> step;
    }

    @OptionLogic
    private static class CallsAStepThroughAHelper {
        Helper helper;
    }

    @OptionLogic
    private static class CallsSteps {
        SaveSteps<?, ?, ?> steps;
    }

    @OptionLogic
    private static class CallsAService {
        DemoOrderService[] services;
    }

    @OptionLogic
    private static class CallsOtherLogic {
        Good other;
    }

    @Test
    void eachWrongWayIsFound() {
        var wrong = wrongWays(new ClassFileImporter().importClasses(Good.class, CallsGate.class, Helper.class, CallsAStepThroughAHelper.class, CallsSteps.class, CallsAService.class, CallsOtherLogic.class));
        assertThat(wrong).containsExactlyInAnyOrder("CallsGate -> RecordGate", "CallsAStepThroughAHelper -> Helper -> OptStep", "CallsSteps -> SaveSteps", "CallsAService -> DemoOrderService",
                "CallsOtherLogic -> Good");
    }
}
