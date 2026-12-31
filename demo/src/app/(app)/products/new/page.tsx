import { ProductCreatePage } from '@/features/products/components/ProductCreatePage';
import { requireAdminPage } from '@/features/auth/server';

export default async function Page() {
  await requireAdminPage();
  return <ProductCreatePage />;
}
