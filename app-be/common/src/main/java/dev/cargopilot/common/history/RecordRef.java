package dev.cargopilot.common.history;

/** A record as the history names it: {@code master}, {@code TradePartner}, 5, {@code BLUEOCEAN}. */
record RecordRef(String module, String entity, Long id, String code) {
    /** The package after dev.cargopilot, which every module has. */
    static String moduleOf(Class<?> type) {
        return type.getPackageName().split("\\.")[2];
    }
}
