import { redirect } from 'next/navigation';
import { LoginPage } from '@/features/auth/components/LoginPage';
import { getCurrentUser } from '@/features/auth/server';
import { safePath } from '@/lib/safe-path';

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const from = safePath((await searchParams).from);
  if (await getCurrentUser()) redirect(from);
  return <LoginPage from={from} />;
}
