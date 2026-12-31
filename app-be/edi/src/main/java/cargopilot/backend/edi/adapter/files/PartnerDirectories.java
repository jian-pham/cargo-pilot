package cargopilot.backend.edi.adapter.files;

import cargopilot.backend.edi.application.port.out.PartnerMailbox;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * One file for each message, in the pick-up directory of the partner. The file is named by
 * event id. The partner takes the file away, so each handled event also leaves an
 * empty file in {@code .handled}, outside the partner's directory: a repeated delivery finds it and sends nothing twice.
 */
@Component
class PartnerDirectories implements PartnerMailbox {
    private final Path directory;

    PartnerDirectories(@Value("${cargopilot.edi.output-directory}") Path directory) {
        this.directory = directory;
    }

    @Override
    public boolean deliverOnce(UUID eventId, String tenant, Supplier<String> message) throws IOException {
        Path folder = Files.createDirectories(directory.resolve(tenant));
        Path target = folder.resolve(eventId + ".txt");
        Path handled = Files.createDirectories(directory.resolve(".handled").resolve(tenant)).resolve(eventId.toString());
        if (Files.exists(handled) || Files.exists(target)) {
            return false;
        }
        writeAtOnce(target, message);
        // Last: a crash before this line can repeat a message, but never lose one.
        Files.createFile(handled);
        return true;
    }

    private static void writeAtOnce(Path target, Supplier<String> message) throws IOException {
        Path partial = Files.createTempFile(target.getParent(), "partial-", ".tmp");
        Files.writeString(partial, message.get(), StandardCharsets.UTF_8);
        try {
            Files.move(partial, target, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException e) {
            Files.move(partial, target);
        }
    }
}
