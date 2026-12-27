import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Col, Form as AntForm, Modal, Result, Row, Skeleton, Statistic, Table, Typography } from 'antd';
import { Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import { NumberInput, RadioGroup, TextInput } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import type { ManualMovementType, StockMovement } from '@/types/inventory';
import { usePageData } from './hooks/usePageData';
import { usePageActions, type MinimumForm, type MovementForm } from './hooks/usePageActions';
import { EMPTY_MOVEMENT, usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';

export default function InventoryDetailsPage() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const states = usePageState();
  const api = usePageData(states);
  const actions = usePageActions(states, api);
  const { movementSchema, columns, stats, minimumInitialValues, movementTypeOptions } = usePageView(api);

  const { data: item, isLoading, error } = api.item;
  const { movements } = api;

  if (isLoading) return <Skeleton active />;
  if (error || !item) return <Result status="warning" title={error?.message ?? t('errors.title')} />;

  return (
    <>
      <PageHeader
        backTo="/inventory"
        title={item.productName}
        subtitle={item.sku}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={actions.openMovement}>
            {t('inventory.newMovement')}
          </Button>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {stats.map((card) => (
          <Col key={card.title} xs={24} md={6}>
            <Card>
              <Statistic
                title={card.title}
                value={card.value}
                valueStyle={card.danger ? { color: 'var(--bn-danger-strong)' } : undefined}
              />
            </Card>
          </Col>
        ))}
        <Col xs={24} md={6}>
          <Card>
            {!isAdmin ? (
              // operador vê o mínimo, mas só o administrador altera
              <Statistic title={t('inventory.minimum')} value={item.minimumQuantity} />
            ) : (
              <>
                <Typography.Text type="secondary">{t('inventory.minimum')}</Typography.Text>
                <Formik<MinimumForm>
                  initialValues={minimumInitialValues}
                  enableReinitialize
                  onSubmit={actions.handleSubmitMinimum}
                >
                  {({ dirty, isSubmitting }) => (
                    <AntForm layout="vertical" component={false}>
                      <Form style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 8 }}>
                        <NumberInput name="minimum" min={0} />
                        <Button htmlType="submit" disabled={!dirty} loading={isSubmitting}>
                          {t('actions.save')}
                        </Button>
                      </Form>
                    </AntForm>
                  )}
                </Formik>
              </>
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

      <Formik<MovementForm>
        initialValues={EMPTY_MOVEMENT}
        validationSchema={movementSchema}
        onSubmit={actions.handleSubmitMovement}
      >
        {({ values, submitForm, isSubmitting, resetForm }) => (
          <Modal
            open={states.movementOpen}
            title={t('inventory.newMovement')}
            okText={t('actions.save')}
            cancelText={t('actions.cancel')}
            confirmLoading={isSubmitting}
            onOk={() => void submitForm()}
            onCancel={() => actions.cancelMovement(resetForm)}
          >
            <AntForm layout="vertical" component={false}>
              <Form>
                <RadioGroup<ManualMovementType>
                  name="type"
                  label={t('inventory.movementType')}
                  variant="button"
                  options={movementTypeOptions}
                />
                <NumberInput
                  name="quantity"
                  label={values.type === 'Adjustment' ? t('inventory.newBalance') : t('inventory.quantity')}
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
