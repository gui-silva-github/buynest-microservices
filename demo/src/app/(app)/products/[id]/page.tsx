import { requireAdminPage } from '@/features/auth/server';
import { ProductDetailsPage } from '@/features/products/components/ProductDetailsPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  return <ProductDetailsPage id={(await params).id} />;
}
