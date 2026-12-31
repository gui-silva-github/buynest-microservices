import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { getCurrentUser } from '@/features/auth/server';

export default async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return <AppLayout user={user}>{children}</AppLayout>;
}
