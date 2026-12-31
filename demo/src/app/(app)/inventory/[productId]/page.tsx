import { InventoryDetailsPage } from '@/features/inventory/components/InventoryDetailsPage';

export default async function Page({ params }: { params: Promise<{ productId: string }> }) {
  return <InventoryDetailsPage productId={(await params).productId} />;
}
