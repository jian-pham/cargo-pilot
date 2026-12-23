export type Partner = {
  id: number; code: string; name: string; taxId: string | null; address: string | null; email: string | null; active: boolean; version: number;
};
export type PartnerInput = Omit<Partner, 'id'>;
