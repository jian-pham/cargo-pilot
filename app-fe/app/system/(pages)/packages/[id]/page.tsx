import { PackageForm } from '@/system/packages/PackageForm';

/** `new` is a package that does not exist yet. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageForm key={id} id={id} />;
}
