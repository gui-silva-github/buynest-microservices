'use client';

import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Col, Form as AntForm, Modal, Row, Skeleton, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Form, Formik, type FormikHelpers } from 'formik';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { LoadError } from '@/components/feedback/LoadError';
import { StatusTag } from '@/components/feedback/StatusTag';
import { NumberInput, RadioGroup, TextInput } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useApiList } from '@/hooks/api/useApiList';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { formatDateTime, formatText, shortId } from '@/lib/format';
import { emptyToNull } from '@/lib/isEmpty';
import { InventoryApi, inventoryKeys } from '../api';
import type { ManualMovementType, RegisterMovementDto, StockMovement } from '../types';

interface MovementForm {
  type: ManualMovementType;
  quantity: number | null;
  reason: string;
}

const MOVEMENT_TYPES: ManualMovementType[] = ['Entry', 'Exit', 'Adjustment'];
const EMPTY_MOVEMENT: MovementForm = { type: 'Entry', quantity: null, reason: '' };
const INVALIDATE_KEYS = [inventoryKeys.all];

const deltaColor = (value: number) =>
  value > 0 ? 'var(--bn-success-strong)' : value < 0 ? 'var(--bn-danger-strong)' : undefined;

export function InventoryDetailsPage({ productId }: { productId: string }) {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();
  const [movementOpen, setMovementOpen] = useState(false);

  const query = useApiQuery({
    queryKey: inventoryKeys.detail(productId),
    fetcher: () => InventoryApi.getByProduct(productId),
  });
  const movements = useApiList<StockMovement>({
    queryKey: (params) => inventoryKeys.movements(productId, params),
    fetcher: (params) => InventoryApi.movements(productId, params),
    enabled: !!query.data,
  });
  const register = useApiMutation<RegisterMovementDto>({
    mutationFn: (dto) => InventoryApi.registerMovement(productId, dto),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('inventory.movementSaved'),
    onSuccess: () => setMovementOpen(false),
  });

  const schema = useMemo(
    () =>
      yup.object({
        type: yup.string().required(),
        quantity: yup
          .number()
          .nullable()
          .required(t('validation.required'))
          .when('type', {
            // ajuste informa o novo saldo (pode ser 0); entrada e saída exigem quantidade positiva
            is: 'Adjustment',
            then: (s) => s.min(0, t('validation.min', { min: 0 })),
            otherwise: (s) => s.moreThan(0, t('validation.min', { min: 1 })),
          }),
        reason: yup.string().max(300, t('validation.max', { max: 300 })),
      }),
    [t],
  );

  const columns = useMemo<ColumnsType<StockMovement>>(
    () => [
      { title: t('common.date'), dataIndex: 'createdAt', render: formatDateTime },
      {
        title: t('inventory.movementType'),
        dataIndex: 'type',
        render: (v: string) => <StatusTag value={v} namespace="movement" />,
      },
      {
        title: t('inventory.delta'),
        dataIndex: 'quantityDelta',
        render: (v: number) => <span style={{ color: deltaColor(v) }}>{v > 0 ? `+${v}` : v}</span>,
      },
      { title: t('inventory.balanceAfter'), dataIndex: 'balanceAfter' },
      { title: t('inventory.reason'), dataIndex: 'reason', render: formatText },
      { title: t('inventory.order'), dataIndex: 'orderId', render: (v: string | null) => (v ? shortId(v) : '-') },
      {
        title: t('common.user'),
        dataIndex: 'createdBy',
        render: (v: string | null) => v ?? t('inventory.system'),
      },
    ],
    [t],
  );

  if (query.isLoading) return <Skeleton active />;
  const item = query.data;
  if (!item) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;

  const stats = [
    { title: t('inventory.onHand'), value: item.quantityOnHand },
    { title: t('inventory.reserved'), value: item.quantityReserved },
    { title: t('inventory.available'), value: item.quantityAvailable, danger: item.isBelowMinimum, wide: isAdmin },
  ];

  const handleSubmit = (values: MovementForm, helpers: FormikHelpers<MovementForm>) =>
    register
      .mutateAsync({ type: values.type, quantity: values.quantity ?? 0, reason: emptyToNull(values.reason) })
      .then(() => helpers.resetForm())
      .catch((error: unknown) => applyApiErrorsToForm(error, helpers));

  return (
    <>
      <PageHeader
        backTo="/inventory"
        title={item.productName}
        subtitle={item.sku}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setMovementOpen(true)}>
            {t('inventory.newMovement')}
          </Button>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {stats.map((card) => (
          <Col key={card.title} xs={card.wide ? 24 : 12} md={6}>
            <Card>
              <Statistic
                title={card.title}
                value={card.value}
                styles={card.danger ? { content: { color: 'var(--bn-danger-strong)' } } : undefined}
              />
            </Card>
          </Col>
        ))}
        <Col xs={isAdmin ? 24 : 12} md={6}>
          <Card>
            {isAdmin ? (
              <MinimumForm productId={productId} minimum={item.minimumQuantity} />
            ) : (
              <Statistic title={t('inventory.minimum')} value={item.minimumQuantity} />
            )}
          </Card>
        </Col>
      </Row>

      <Card title={t('inventory.movements')} styles={{ body: { padding: 0 } }}>
        <Table<StockMovement>
          rowKey="id"
          columns={columns}
          dataSource={movements.items}
          loading={movements.isFetching}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: movements.params.pageIndex,
            pageSize: movements.params.pageSize,
            total: movements.totalCount,
            onChange: movements.onPageChange,
          }}
        />
      </Card>

      <Formik<MovementForm> initialValues={EMPTY_MOVEMENT} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, submitForm, isSubmitting, resetForm }) => (
          <Modal
            open={movementOpen}
            title={t('inventory.newMovement')}
            okText={t('actions.save')}
            cancelText={t('actions.cancel')}
            confirmLoading={isSubmitting}
            onOk={() => void submitForm()}
            onCancel={() => {
              resetForm();
              setMovementOpen(false);
            }}
          >
            <AntForm layout="vertical" component={false}>
              <Form>
                <RadioGroup<ManualMovementType>
                  name="type"
                  label={t('inventory.movementType')}
                  variant="button"
                  options={MOVEMENT_TYPES.map((m) => ({ value: m, label: t(`movement.${m}`) }))}
                />
                <NumberInput
                  name="quantity"
                  label={t(values.type === 'Adjustment' ? 'inventory.newBalance' : 'inventory.quantity')}
                  required
                  min={0}
                />
                <TextInput name="reason" label={t('inventory.reason')} maxLength={300} />
              </Form>
            </AntForm>
          </Modal>
        )}
      </Formik>
    </>
  );
}

function MinimumForm({ productId, minimum }: { productId: string; minimum: number }) {
  const { t } = useTranslation();
  const save = useApiMutation<number>({
    mutationFn: (value) => InventoryApi.setMinimum(productId, value),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('inventory.minimumSaved'),
    formHandlesValidation: false,
  });

  return (
    <>
      <Typography.Text type="secondary">{t('inventory.minimum')}</Typography.Text>
      <Formik<{ minimum: number | null }>
        initialValues={{ minimum }}
        enableReinitialize
        // o hook já mostrou o erro
        onSubmit={(values) => save.mutateAsync(values.minimum ?? 0).catch(() => undefined)}
      >
        {({ dirty, isSubmitting }) => (
          <AntForm layout="vertical" component={false}>
            <Form style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 8 }}>
              <NumberInput name="minimum" ariaLabel={t('inventory.minimum')} min={0} />
              <Button htmlType="submit" disabled={!dirty} loading={isSubmitting}>
                {t('actions.save')}
              </Button>
            </Form>
          </AntForm>
        )}
      </Formik>
    </>
  );
}
