import { UserListPage } from '@/features/users/components/UserListPage';
import { requireAdminPage } from '@/features/auth/server';

export default async function Page() {
  await requireAdminPage();
  return <UserListPage />;
}
