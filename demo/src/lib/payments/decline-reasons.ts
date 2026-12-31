import 'server-only';

export const EXPIRED = 'Pagamento não concluído no prazo.';
export const PROVIDER_UNAVAILABLE = 'Provedor de pagamento indisponível. Tente novamente mais tarde.';
const GENERIC = 'Pagamento recusado.';
const DECLINED = 'Cartão recusado pelo emissor.';

const REASONS: Record<string, string> = {
  insufficient_funds: 'Saldo insuficiente.',
  expired_card: 'Cartão expirado.',
  incorrect_cvc: 'Código de segurança incorreto.',
  invalid_cvc: 'Código de segurança incorreto.',
  incorrect_number: 'Número do cartão inválido.',
  invalid_number: 'Número do cartão inválido.',
  processing_error: 'Erro ao processar o cartão. Tente novamente.',
  authentication_required: 'O banco exigiu autenticação e ela não foi concluída.',
  payment_intent_authentication_failure: 'O banco exigiu autenticação e ela não foi concluída.',
  amount_too_large: 'Valor acima do limite aprovado pelo emissor.',
  card_declined: DECLINED,
  generic_decline: DECLINED,
  do_not_honor: DECLINED,
  // sem expor o detalhe a quem está com o cartão na mão
  lost_card: DECLINED,
  stolen_card: DECLINED,
  fraudulent: DECLINED,
};

export const translateDecline = (code: string | null | undefined) => (code && REASONS[code]) || GENERIC;
