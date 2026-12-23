import { CustomerForm } from '@/system/customers/CustomerForm';

/** `new` is a customer that does not exist yet. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerForm key={id} id={id} />;
}
