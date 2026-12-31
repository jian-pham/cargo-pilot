package cargopilot.backend.platform.domain.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** One thing that can be allowed on a screen. Its code, such as partner:write, is the permission that roles hold and access rules name. */
@Entity
@Table(schema = "platform")
public class ProgramControl extends MenuEntry {
    private String programCode;

    /** Null when no screen has it yet. */
    public String getProgramCode() {
        return programCode;
    }
}
