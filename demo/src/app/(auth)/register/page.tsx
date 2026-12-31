import { redirect } from 'next/navigation';
import { RegisterPage } from '@/features/auth/components/RegisterPage';
import { getCurrentUser } from '@/features/auth/server';

export default async function Page() {
  if (await getCurrentUser()) redirect('/');
  return <RegisterPage />;
}
