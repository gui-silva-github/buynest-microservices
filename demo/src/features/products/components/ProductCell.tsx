import {
  AppstoreOutlined,
  BookOutlined,
  HeartOutlined,
  HomeOutlined,
  LaptopOutlined,
  SkinOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import type { ProductCategory } from '@/features/products/types';

const CATEGORY_ICON: Record<ProductCategory, ReactNode> = {
  Electronics: <LaptopOutlined />,
  Fashion: <SkinOutlined />,
  Home: <HomeOutlined />,
  Books: <BookOutlined />,
  Health: <HeartOutlined />,
  Other: <AppstoreOutlined />,
};

interface ProductCellProps {
  name: string;
  category: ProductCategory;
  children?: ReactNode;
}

/** Nome do produto com o ícone da categoria. */
export function ProductCell({ name, category, children }: ProductCellProps) {
  return (
    <span className="bn-cell">
      <span className={`bn-category bn-category-${category.toLowerCase()}`} aria-hidden>
        {CATEGORY_ICON[category] ?? <AppstoreOutlined />}
      </span>
      <strong>{name}</strong>
      {children}
    </span>
  );
}
