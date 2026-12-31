import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripeElementLocale, StripeElementsOptions } from '@stripe/stripe-js';
import { Alert, Form, Select, Skeleton, theme, Typography } from 'antd';
import { useEffect, useMemo, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/contexts/ThemeContext';
import { useStripeConfig } from '@/features/payments/useStripeConfig';
import type { TestCard } from '@/features/payments/types';
import { toMinorUnits } from '@/lib/stripe-browser';

/** Tokeniza o cartão digitado e devolve o PaymentMethod ("pm_..."). Lança Error com mensagem amigável. */
export type CardTokenizer = () => Promise<string>;

interface CardPaymentFieldProps {
  /** Total do pedido em reais (o Stripe usa para validar/mostrar o valor; quem cobra é o servidor). */
  amount: number;
  /** O formulário pai chama tokenizerRef.current() no submit. */
  tokenizerRef: RefObject<CardTokenizer | null>;
}

/**
 * Campo de cartão com o Stripe Elements (fluxo "finalizar o pagamento no servidor"):
 *  1. o cliente digita o cartão em iframes do Stripe
 *  2. no submit, createPaymentMethod gera um "pm_..." (o cartão fica guardado no Stripe, não aqui)
 *  3. o "pm_..." vai junto com o pedido; o servidor cria e confirma o PaymentIntent
 * Sem chave do Stripe (modo Fake), a pessoa escolhe um dos cartões de teste: também são "pm_...".
 */
export function CardPaymentField({ amount, tokenizerRef }: CardPaymentFieldProps) {
  const { t, i18n } = useTranslation();
  const { token } = theme.useToken();
  const { isDark } = useThemeMode();
  const { config, stripePromise, isLoading, error } = useStripeConfig();
  const cents = toMinorUnits(amount);

  const options = useMemo<StripeElementsOptions>(
    () => ({
      mode: 'payment',
      amount: Math.max(cents, 1),
      currency: 'brl',
      paymentMethodCreation: 'manual', // nós criamos o PaymentMethod e o servidor confirma
      allowedPaymentMethodTypes: ['card'],
      locale: (i18n.resolvedLanguage === 'en-US' ? 'en' : 'pt-BR') as StripeElementLocale,
      appearance: {
        theme: isDark ? 'night' : 'stripe',
        variables: {
          colorPrimary: token.colorPrimary,
          colorText: token.colorTextBase, // o Stripe não aceita rgba(), o formato do colorText
          colorDanger: token.colorError,
          colorBackground: token.colorBgContainer,
          borderRadius: `${token.borderRadius}px`,
          fontFamily: 'system-ui, sans-serif', // o iframe do Stripe não enxerga as variáveis CSS da página,
        },
      },
    }),
    [cents, i18n.resolvedLanguage, token, isDark],
  );

  if (error)
    return (
      <Alert type="error" showIcon title={t('checkout.stripeUnavailable')} description={error.message} />
    );
  if (isLoading || !config) return <Skeleton active paragraph={{ rows: 2 }} />;
  if (!stripePromise)
    return config.testCards.length > 0 ? (
      <TestCardSelect cards={config.testCards} tokenizerRef={tokenizerRef} />
    ) : (
      <Alert type="error" showIcon title={t('checkout.stripeUnavailable')} description={t('checkout.missingKey')} />
    );
  if (cents <= 0) return <Typography.Text type="secondary">{t('checkout.addItemsFirst')}</Typography.Text>;

  return (
    <>
      <Elements stripe={stripePromise} options={options}>
        <CardForm tokenizerRef={tokenizerRef} />
      </Elements>
      {config.testMode && (
        <Alert style={{ marginTop: 12 }} type="info" showIcon title={t('checkout.testModeHint')} />
      )}
    </>
  );
}

function TestCardSelect({
  cards,
  tokenizerRef,
}: Pick<CardPaymentFieldProps, 'tokenizerRef'> & { cards: TestCard[] }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(cards[0].token);

  useEffect(() => {
    tokenizerRef.current = () => Promise.resolve(selected);
    return () => {
      tokenizerRef.current = null;
    };
  }, [selected, tokenizerRef]);

  return (
    <Form.Item label={t('checkout.testCard')} htmlFor="test-card" extra={t('checkout.testCardHint')}>
      <Select
        id="test-card"
        value={selected}
        onChange={setSelected}
        options={cards.map((card) => ({
          value: card.token,
          label: `${card.label} (${t(`checkout.testCardOutcome.${card.outcome}`)})`,
        }))}
      />
    </Form.Item>
  );
}

function CardForm({ tokenizerRef }: Pick<CardPaymentFieldProps, 'tokenizerRef'>) {
  const { t } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();

  useEffect(() => {
    tokenizerRef.current = async () => {
      if (!stripe || !elements) throw new Error(t('checkout.stripeLoading'));

      // valida os campos (cartão incompleto, data inválida...) e mostra os erros no próprio formulário
      const { error: submitError } = await elements.submit();
      if (submitError) throw new Error(submitError.message ?? t('checkout.cardInvalid'));

      const { error, paymentMethod } = await stripe.createPaymentMethod({ elements });
      if (error) throw new Error(error.message ?? t('checkout.cardInvalid'));
      return paymentMethod.id;
    };
    return () => {
      tokenizerRef.current = null;
    };
  }, [stripe, elements, tokenizerRef, t]);

  return <PaymentElement options={{ layout: 'tabs' }} />;
}