package cargopilot.backend.common.history;

/** A record as the history names it: {@code master}, {@code TradePartner}, 5, {@code BLUEOCEAN}. */
public record RecordRef(String module, String entity, Long id, String code) {
    /** The package after cargopilot.backend, which every module has. */
    public static String moduleOf(Class<?> type) {
        return type.getPackageName().split("\\.")[2];
    }
}
