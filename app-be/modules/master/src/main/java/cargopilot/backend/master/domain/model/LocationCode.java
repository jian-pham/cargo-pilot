package cargopilot.backend.master.domain.model;

/** The two forms of a code: a UN/LOCODE, or one that the company made for a place without. The hyphen keeps them apart. */
public final class LocationCode {
    public static final String FORM = "[A-Z]{2}[A-Z2-9]{3}|X-[A-Z0-9]{2,8}";
    private static final String OWN = "X-";

    private LocationCode() {}

    public static boolean isOwn(String code) {
        return code.startsWith(OWN);
    }

    /** Of a UN/LOCODE only. */
    public static String countryOf(String code) {
        return code.substring(0, 2);
    }
}
