import {
  DeleteOutlined,
  EditOutlined,
  HistoryOutlined,
  InboxOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { Alert, Button, Descriptions, Form as AntForm, Result, Skeleton, Space } from 'antd';
import { Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { PageHeader } from '@/components/layout/PageHeader';
import { HistoryModal } from '@/components/modals/HistoryModal';
import { StatusChangeModal } from '@/components/modals/StatusChangeModal';
import { useAuth } from '@/contexts/AuthContext';
import { formatDateTime } from '@/utils/format';
import { ProductFormFields } from '../components/ProductFormFields';
import type { ProductFormValues } from '../utils/productForm';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';

/**
 * Details + Edit na mesma tela:
 *  - abre em modo leitura (campos Disabled)
 *  - "Editar" habilita; "Salvar" faz o PUT e volta ao modo leitura
 *  - ações: alterar status (modal de bloqueio), histórico (modal), excluir
 */
export default function ProductDetailsPage() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const states = usePageState();
  const api = usePageData(states);
  const actions = usePageActions(states, api);
  const { schema, initialValues, isBlocked } = usePageView(api);

  const { editing, statusOpen, historyOpen } = states;
  const { data: product, isLoading, error } = api.product;

  if (isLoading) return <Skeleton active />;
  if (error || !product)
    return <Result status={error?.status === 404 ? '404' : 'error'} title={error?.message ?? t('errors.title')} />;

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
              <Button icon={<InboxOutlined />} onClick={actions.goToInventory}>
                {t('menu.inventory')}
              </Button>
              <Button icon={<HistoryOutlined />} onClick={actions.openHistory}>
                {t('actions.history')}
              </Button>
              <Button icon={<LockOutlined />} onClick={actions.openStatus}>
                {t('actions.changeStatus')}
              </Button>
              {isAdmin && (
                <Button danger icon={<DeleteOutlined />} onClick={actions.handleDelete}>
                  {t('actions.delete')}
                </Button>
              )}
              <Button type="primary" icon={<EditOutlined />} disabled={isBlocked} onClick={actions.startEditing}>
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
          message={t('products.blockedTitle')}
          description={product.statusReason}
        />
      )}

      <Formik<ProductFormValues>
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={actions.handleSubmit}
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
                  <Button onClick={() => actions.cancelEditing(resetForm)}>{t('actions.cancel')}</Button>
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
        loading={api.changeStatus.isPending}
        onCancel={actions.closeStatus}
        onSubmit={actions.handleChangeStatus}
      />
      <HistoryModal productId={product.id} open={historyOpen} onClose={actions.closeHistory} />
    </>
  );
}
