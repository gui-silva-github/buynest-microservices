'use client';

import { Button, Form as AntForm, Space } from 'antd';
import { Form, Formik, type FormikHelpers } from 'formik';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { PageHeader } from '@/components/layout/PageHeader';
import { inventoryKeys } from '@/features/inventory/api';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { useNavigate } from '@/lib/navigation';
import { productKeys, ProductsApi } from '../api';
import { emptyProduct, productSchema, toDto, type ProductFormValues } from '../form';
import type { CreateProductDto } from '../types';
import { ProductFormFields } from './ProductFormFields';

export function ProductCreatePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [createdId, setCreatedId] = useState<string | null>(null);

  const create = useApiMutation<CreateProductDto, { id: string }>({
    mutationFn: ProductsApi.create,
    invalidateKeys: [productKeys.all, inventoryKeys.all],
    successMessage: t('products.created'),
    onSuccess: (result) => setCreatedId(result.id),
  });
  const schema = useMemo(() => productSchema(t), [t]);

  // no efeito: aqui o aviso de alterações já foi desligado pela renderização anterior
  useEffect(() => {
    if (createdId) navigate(`/products/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  const handleSubmit = (values: ProductFormValues, helpers: FormikHelpers<ProductFormValues>) =>
    create.mutateAsync(toDto(values)).catch((error: unknown) => applyApiErrorsToForm(error, helpers));

  return (
    <>
      <PageHeader title={t('products.new')} backTo="/products" />
      <Formik<ProductFormValues> initialValues={emptyProduct} validationSchema={schema} onSubmit={handleSubmit}>
        {({ dirty, isSubmitting }) => (
          <AntForm layout="vertical" component={false}>
            <Form noValidate>
              <UnsavedChangesGuard when={dirty && !createdId} />
              <FormCard>
                <ProductFormFields />
              </FormCard>
              <Space>
                <Button onClick={() => navigate('/products')}>{t('actions.cancel')}</Button>
                <Button type="primary" htmlType="submit" loading={isSubmitting}>
                  {t('actions.save')}
                </Button>
              </Space>
            </Form>
          </AntForm>
        )}
      </Formik>
    </>
  );
}
