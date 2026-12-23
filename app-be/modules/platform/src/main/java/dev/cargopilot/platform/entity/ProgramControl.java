package dev.cargopilot.platform.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** One thing that can be allowed on a screen. Its code, such as partner:write, is the permission that roles hold and access rules name. */
@Entity
@Table(schema = "platform")
public class ProgramControl extends MenuEntry {
    /** Opening the screen. Any other control of a screen includes it. */
    private static final String READ = ":read";

    private String programCode;

    /** Null when no screen has it yet, such as the rights to users. */
    public String getProgramCode() {
        return programCode;
    }

    /** The code of the control that opens the screen of this one. */
    public static String openingOf(String code) {
        return code.substring(0, code.indexOf(':')) + READ;
    }
}
