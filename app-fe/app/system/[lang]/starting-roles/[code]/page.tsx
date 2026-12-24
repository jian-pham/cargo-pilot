import { StartingRoleForm } from '@/system/starting-roles/StartingRoleForm';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <StartingRoleForm key={code} code={code} />;
}
