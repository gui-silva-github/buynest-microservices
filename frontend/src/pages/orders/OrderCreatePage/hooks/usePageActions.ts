import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { OrderForm } from '../types';
import type { usePageData } from './usePageData';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;
type Api = ReturnType<typeof usePageData>;

/** Handlers do novo pedido: tokenização do cartão, submit e redirect pós-criação. */
export function usePageActions({ createdId, setCardError, tokenizerRef, idempotencyKeyFor }: States, { place }: Api) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { mutateAsync: placeOrder } = place;

  useEffect(() => {
    if (createdId) navigate(`/orders/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  /** Cartão: o número vai direto para o Stripe; o backend só recebe o token ("pm_..."). */
  const tokenizeCard = useCallback(async (): Promise<string | null> => {
    try {
      if (!tokenizerRef.current) throw new Error(t('checkout.stripeLoading'));
      return await tokenizerRef.current();
    } catch (error) {
      setCardError((error as Error).message);
      return null;
    }
  }, [t, tokenizerRef, setCardError]);

  const handleSubmit = useCallback(
    async (values: OrderForm) => {
      setCardError(null);
      let paymentToken: string | undefined;

      if (values.paymentMethod === 'CreditCard') {
        const token = await tokenizeCard();
        if (!token) return;
        paymentToken = token;
      }

      const order = {
        paymentMethod: values.paymentMethod,
        items: values.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      };

      // o token do cartão fica fora da chave: o Stripe gera um novo a cada tentativa
      // erro já exibido pelo hook de mutação (modal) → só evita a promise rejeitada
      await placeOrder({ dto: { ...order, paymentToken }, idempotencyKey: idempotencyKeyFor(order) }).catch(
        () => undefined,
      );
    },
    [placeOrder, tokenizeCard, setCardError, idempotencyKeyFor],
  );

  return { handleSubmit };
}
