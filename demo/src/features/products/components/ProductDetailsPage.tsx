'use client';

import { DeleteOutlined, EditOutlined, HistoryOutlined, InboxOutlined, LockOutlined } from '@ant-design/icons';
import { Alert, Button, Descriptions, Form as AntForm, Skeleton, Space } from 'antd';
import { Form, Formik, type FormikHelpers } from 'formik';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadError } from '@/components/feedback/LoadError';
import { StatusTag } from '@/components/feedback/StatusTag';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { PageHeader } from '@/components/layout/PageHeader';
import { useConfirmDelete } from '@/components/modals/useConfirmDelete';
import { inventoryKeys } from '@/features/inventory/api';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { formatDateTime } from '@/lib/format';
import { useNavigate } from '@/lib/navigation';
import { productKeys, ProductsApi } from '../api';
import { emptyProduct, productSchema, toDto, toFormValues, type ProductFormValues } from '../form';
import type { ChangeStatusDto, UpdateProductDto } from '../types';
import { HistoryModal } from './HistoryModal';
import { ProductFormFields } from './ProductFormFields';
import { StatusChangeModal } from './StatusChangeModal';

const INVALIDATE_KEYS = [productKeys.all, inventoryKeys.all];

/** Detalhe e edição na mesma tela: abre em leitura e "Editar" libera os campos. */
export function ProductDetailsPage({ id }: { id: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const confirmDelete = useConfirmDelete();
  const [editing, setEditing] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const query = useApiQuery({
    queryKey: productKeys.detail(id),
    fetcher: () => ProductsApi.getById(id),
    enabled: !deleted, // invalidar o cache depois de excluir buscaria um produto que não existe mais
  });
  const product = query.data;

  const update = useApiMutation<UpdateProductDto>({
    mutationFn: (dto) => ProductsApi.update(id, dto),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.updated'),
    onSuccess: () => setEditing(false),
  });
  const changeStatus = useApiMutation<ChangeStatusDto>({
    mutationFn: (dto) => ProductsApi.changeStatus(id, dto),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.statusChanged'),
    formHandlesValidation: false,
    onSuccess: () => setStatusOpen(false),
  });
  const remove = useApiMutation({
    mutationFn: async () => {
      await ProductsApi.remove(id);
      setDeleted(true);
    },
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.deleted'),
    onSuccess: () => navigate('/products', { replace: true }),
  });

  const schema = useMemo(() => productSchema(t), [t]);
  // com enableReinitialize, um objeto novo a cada renderização apagaria o que a pessoa digitou
  const initialValues = useMemo(() => (product ? toFormValues(product) : emptyProduct), [product]);

  if (query.isLoading) return <Skeleton active />;
  if (!product) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;

  const isBlocked = product.status === 'Blocked';

  const handleSubmit = (values: ProductFormValues, helpers: FormikHelpers<ProductFormValues>) => {
    const { sku: _sku, ...dto } = toDto(values);
    // a versão que a pessoa estava vendo: se alguém salvou depois, a API responde 409 em vez de sobrescrever
    return update
      .mutateAsync({ ...dto, version: product.version })
      .catch((error: unknown) => applyApiErrorsToForm(error, helpers));
  };

  return (
    <>
      <PageHeader
        backTo="/products"
        title={product.name}
        subtitle={
          <Space>
            {product.sku}
            <StatusTag value={product.status} />
          </Space>
        }
        extra={
          !editing && (
            <>
              <Button icon={<InboxOutlined />} onClick={() => navigate(`/inventory/${id}`)}>
                {t('menu.inventory')}
              </Button>
              <Button icon={<HistoryOutlined />} onClick={() => setHistoryOpen(true)}>
                {t('actions.history')}
              </Button>
              <Button icon={<LockOutlined />} onClick={() => setStatusOpen(true)}>
                {t('actions.changeStatus')}
              </Button>
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => confirmDelete(product.name, () => remove.mutateAsync())}
              >
                {t('actions.delete')}
              </Button>
              <Button type="primary" icon={<EditOutlined />} disabled={isBlocked} onClick={() => setEditing(true)}>
                {t('actions.edit')}
              </Button>
            </>
          )
        }
      />

      {isBlocked && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          title={t('products.blockedTitle')}
          description={product.statusReason}
        />
      )}

      <Formik<ProductFormValues>
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={handleSubmit}
      >
        {({ dirty, isSubmitting, resetForm }) => (
          <AntForm layout="vertical" component={false}>
            <Form noValidate>
              <UnsavedChangesGuard when={editing && dirty} />
              <FormCard>
                <ProductFormFields disabled={!editing} isEdit />
              </FormCard>
              {editing && (
                <Space style={{ marginBottom: 16 }}>
                  <Button
                    onClick={() => {
                      resetForm();
                      setEditing(false);
                    }}
                  >
                    {t('actions.cancel')}
                  </Button>
                  <Button type="primary" htmlType="submit" loading={isSubmitting} disabled={!dirty}>
                    {t('actions.save')}
                  </Button>
                </Space>
              )}
            </Form>
          </AntForm>
        )}
      </Formik>

      <FormCard title={t('common.audit')}>
        <Descriptions size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label={t('common.createdAt')}>{formatDateTime(product.createdAt)}</Descriptions.Item>
          <Descriptions.Item label={t('common.updatedAt')}>{formatDateTime(product.updatedAt)}</Descriptions.Item>
        </Descriptions>
      </FormCard>

      <StatusChangeModal
        open={statusOpen}
        currentStatus={product.status}
        loading={changeStatus.isPending}
        onCancel={() => setStatusOpen(false)}
        onSubmit={(dto) => changeStatus.mutate(dto)}
      />
      <HistoryModal productId={product.id} open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  );
}
