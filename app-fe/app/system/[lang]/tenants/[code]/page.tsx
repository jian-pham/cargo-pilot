import { TenantDetail } from '@/system/tenants/TenantDetail';

/** `new` is taken by the page beside this one, so a tenant with that code could not be opened. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TenantDetail key={code} code={code} />;
}
