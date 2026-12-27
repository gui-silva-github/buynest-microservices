import { Alert, Button, Col, Empty, Flex, Form as AntForm, Row, Table, Typography } from 'antd';
import { FieldArray, Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { InputWithSearch, RadioGroup } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { CardPaymentField } from '@/components/payments/CardPaymentField';
import type { ProductListItem } from '@/types/catalog';
import type { PaymentMethod } from '@/types/orders';
import { formatCurrency } from '@/utils/format';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { INITIAL_ORDER, usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';
import type { CartLine, OrderForm } from './types';
import { addProductToCart, calcCartTotal } from './utils';

export default function OrderCreatePage() {
  const { t } = useTranslation();

  const states = usePageState();
  const api = usePageData(states);
  const { handleSubmit } = usePageActions(states, api);
  const { schema, paymentOptions, buildCartColumns } = usePageView();

  const { createdId, cardError, tokenizerRef } = states;

  return (
    <>
      <PageHeader title={t('orders.new')} backTo="/orders" />
      <Formik<OrderForm> initialValues={INITIAL_ORDER} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, submitCount, isSubmitting, dirty }) => {
          const total = calcCartTotal(values.lines);

          return (
            <AntForm layout="vertical" component={false}>
              <Form noValidate>
                <UnsavedChangesGuard when={dirty && !createdId} />

                <Row gutter={16}>
                  <Col xs={24} xl={16}>
                    <FieldArray name="lines">
                      {(helpers) => (
                        <FormCard title={t('orders.items')}>
                          <InputWithSearch<ProductListItem>
                            placeholder={t('orders.searchProduct')}
                            fetchOptions={api.searchProducts}
                            onSelectOption={({ data }) => addProductToCart(values.lines, data, helpers)}
                          />
                          <Table<CartLine>
                            style={{ marginTop: 16 }}
                            rowKey="productId"
                            dataSource={values.lines}
                            pagination={false}
                            locale={{ emptyText: <Empty description={t('orders.emptyCart')} /> }}
                            columns={buildCartColumns(helpers)}
                          />
                          {submitCount > 0 && typeof errors.lines === 'string' && (
                            <Alert type="error" showIcon message={errors.lines} style={{ marginTop: 12 }} />
                          )}
                        </FormCard>
                      )}
                    </FieldArray>

                    <FormCard title={t('orders.payment')}>
                      <RadioGroup<PaymentMethod> name="paymentMethod" variant="button" options={paymentOptions} />
                      {values.paymentMethod === 'CreditCard' && (
                        <div style={{ maxWidth: 480, marginBottom: 16 }}>
                          <CardPaymentField amount={total} tokenizerRef={tokenizerRef} />
                          {cardError && <Alert type="error" showIcon message={cardError} style={{ marginTop: 12 }} />}
                        </div>
                      )}
                      <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        {t('orders.paymentHint')}
                      </Typography.Paragraph>
                    </FormCard>
                  </Col>
                  <Col xs={24} xl={8}>
                    <div className="bn-summary">
                      <FormCard title={t('orders.summary')}>
                        <Flex justify="space-between">
                          <Typography.Text type="secondary">{t('orders.units')}</Typography.Text>
                          <span>{values.lines.reduce((sum, line) => sum + line.quantity, 0)}</span>
                        </Flex>
                        <Flex justify="space-between" align="baseline" className="bn-summary-total">
                          <span>{t('orders.total')}</span>
                          <strong>{formatCurrency(total)}</strong>
                        </Flex>
                        <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
                          {t('orders.place')}
                        </Button>
                      </FormCard>
                    </div>
                  </Col>
                </Row>
              </Form>
            </AntForm>
          );
        }}
      </Formik>
    </>
  );
}
