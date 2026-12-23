package dev.cargopilot.master.partner;

record PartnerResponse(Long id, String code, String name, String taxId, String address, String email, boolean active, int version) {
    static PartnerResponse of(TradePartner p) {
        return new PartnerResponse(p.getId(), p.code, p.name, p.taxId, p.address, p.email, p.active, p.getVersion());
    }
}
