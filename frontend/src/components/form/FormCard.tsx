import { Card } from 'antd';
import type { ReactNode } from 'react';

/** Seção de formulário em card (Cards (Form)). */
export function FormCard({
  title,
  extra,
  children,
}: {
  title?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card title={title} extra={extra} style={{ marginBottom: 16 }}>
      {children}
    </Card>
  );
}