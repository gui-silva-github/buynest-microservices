import { ProductListPage } from '@/features/products/components/ProductListPage';
import { requireAdminPage } from '@/features/auth/server';

export default async function Page() {
  await requireAdminPage();
  return <ProductListPage />;
}
