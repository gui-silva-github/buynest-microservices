import { useRef, useState } from 'react';
import type { CardTokenizer } from '@/components/payments/CardPaymentField';
import { createIdempotencyKeys } from '@/utils/idempotency';

/** Estado local do novo pedido. */
export function usePageState() {
  // id do pedido criado: desliga o guard de alterações e dispara o redirect
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  // preenchido pelo CardPaymentField: transforma o cartão digitado em um "pm_..." do Stripe
  const tokenizerRef = useRef<CardTokenizer | null>(null);
  // vive enquanto a tela estiver aberta: um carrinho = uma chave
  const [idempotencyKeyFor] = useState(createIdempotencyKeys);

  return { createdId, setCreatedId, cardError, setCardError, tokenizerRef, idempotencyKeyFor };
}
