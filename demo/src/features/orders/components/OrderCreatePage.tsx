'use client';

import { DeleteOutlined } from '@ant-design/icons';
import { Alert, Button, Col, Empty, Flex, Form as AntForm, InputNumber, Row, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { FieldArray, Form, Formik } from 'formik';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { InputWithSearch, RadioGroup, type SearchPage } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { inventoryKeys } from '@/features/inventory/api';
import { paymentKeys } from '@/features/payments/api';
import { CardPaymentField, type CardTokenizer } from '@/features/payments/components/CardPaymentField';
import { useStripeConfig } from '@/features/payments/useStripeConfig';
import { ProductsApi } from '@/features/products/api';
import type { ProductListItem } from '@/features/products/types';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { formatCurrency } from '@/lib/format';
import { createIdempotencyKeys } from '@/lib/idempotency';
import { useNavigate } from '@/lib/navigation';
import { orderKeys, OrdersApi } from '../api';
import { addProductToCart, calcCartTotal, MAX_QUANTITY, type CartHelpers, type CartLine, type OrderForm } from '../cart';
import type { PaymentMethod, PlaceOrderDto } from '../types';

const SEARCH_PAGE_SIZE = 10;
const INITIAL_ORDER: OrderForm = { paymentMethod: 'CreditCard', lines: [] };

async function searchProducts(term: string, pageIndex: number): Promise<SearchPage<ProductListItem>> {
  const page = await ProductsApi.list({
    pageIndex,
    pageSize: SEARCH_PAGE_SIZE,
    search: term || undefined,
    status: 'Active',
  });
  return {
    options: page.items.map((p) => ({
      value: p.id,
      label: `${p.sku} · ${p.name} · ${formatCurrency(p.price)}`,
      data: p,
    })),
    hasMore: page.hasNextPage,
  };
}

export function OrderCreatePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { config } = useStripeConfig();
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  // preenchido pelo CardPaymentField: transforma o cartão digitado em um "pm_..."
  const tokenizerRef = useRef<CardTokenizer | null>(null);
  // vive enquanto a tela estiver aberta: o mesmo conteúdo repete a chave
  const [idempotencyKeyFor] = useState(createIdempotencyKeys);

  const place = useApiMutation<{ dto: PlaceOrderDto; idempotencyKey: string }, { id: string }>({
    mutationFn: ({ dto, idempotencyKey }) => OrdersApi.place(dto, idempotencyKey),
    invalidateKeys: [orderKeys.all, paymentKeys.all, inventoryKeys.all],
    successMessage: t('orders.placed'),
    formHandlesValidation: false,
    onSuccess: (result) => setCreatedId(result.id),
  });

  useEffect(() => {
    if (createdId) navigate(`/orders/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  const schema = useMemo(
    () => yup.object({ paymentMethod: yup.string().required(), lines: yup.array().min(1, t('orders.emptyCart')) }),
    [t],
  );
  const pixEnabled = config?.pixEnabled ?? true;
  const paymentOptions: { value: PaymentMethod; label: string; disabled?: boolean }[] = [
    { value: 'CreditCard', label: t('paymentMethod.CreditCard') },
    { value: 'Pix', label: t('paymentMethod.Pix'), disabled: !pixEnabled },
  ];

  /** O número do cartão vai direto para o Stripe; a nossa API só recebe o "pm_...". */
  const tokenizeCard = async () => {
    try {
      if (!tokenizerRef.current) throw new Error(t('checkout.stripeLoading'));
      return await tokenizerRef.current();
    } catch (error) {
      setCardError((error as Error).message);
      return null;
    }
  };

  const handleSubmit = async ({ paymentMethod, lines }: OrderForm) => {
    setCardError(null);
    const paymentToken = paymentMethod === 'CreditCard' ? await tokenizeCard() : undefined;
    if (paymentToken === null) return;

    const order = { paymentMethod, items: lines.map(({ productId, quantity }) => ({ productId, quantity })) };
    // o token fica fora da chave: o Stripe gera um novo a cada tentativa. O hook já mostra o erro
    await place
      .mutateAsync({ dto: { ...order, paymentToken }, idempotencyKey: idempotencyKeyFor(order) })
      .catch(() => undefined);
  };

  const cartColumns = ({ replace, remove }: CartHelpers): ColumnsType<CartLine> => [
    { title: t('common.sku'), dataIndex: 'sku' },
    { title: t('inventory.product'), dataIndex: 'name' },
    { title: t('products.price'), dataIndex: 'price', align: 'right', render: formatCurrency },
    {
      title: t('inventory.quantity'),
      dataIndex: 'quantity',
      width: 120,
      render: (quantity: number, line, index) => (
        <InputNumber
          min={1}
          max={MAX_QUANTITY}
          precision={0}
          value={quantity}
          aria-label={t('orders.quantityOf', { sku: line.sku })}
          onChange={(value) => replace(index, { ...line, quantity: value ?? 1 })}
        />
      ),
    },
    {
      title: t('orders.subtotal'),
      align: 'right',
      render: (_, line) => formatCurrency(line.price * line.quantity),
    },
    {
      key: 'remove',
      width: 60,
      render: (_, __, index) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          aria-label={t('actions.remove')}
          onClick={() => remove(index)}
        />
      ),
    },
  ];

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
                            fetchOptions={searchProducts}
                            onSelectOption={({ data }) => addProductToCart(values.lines, data, helpers)}
                          />
                          <Table<CartLine>
                            style={{ marginTop: 16 }}
                            rowKey="productId"
                            dataSource={values.lines}
                            pagination={false}
                            scroll={{ x: 'max-content' }}
                            locale={{ emptyText: <Empty description={t('orders.emptyCart')} /> }}
                            columns={cartColumns(helpers)}
                          />
                          {submitCount > 0 && typeof errors.lines === 'string' && (
                            <Alert type="error" showIcon title={errors.lines} style={{ marginTop: 12 }} />
                          )}
                        </FormCard>
                      )}
                    </FieldArray>

                    <FormCard title={t('orders.payment')}>
                      <RadioGroup<PaymentMethod> name="paymentMethod" variant="button" options={paymentOptions} />
                      {!pixEnabled && (
                        <Typography.Paragraph type="secondary">{t('checkout.pixUnavailable')}</Typography.Paragraph>
                      )}
                      {values.paymentMethod === 'CreditCard' && (
                        <div style={{ maxWidth: 480, marginBottom: 16 }}>
                          <CardPaymentField amount={total} tokenizerRef={tokenizerRef} />
                          {cardError && <Alert type="error" showIcon title={cardError} style={{ marginTop: 12 }} />}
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
