import { isEmpty } from './isEmpty';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const formatCurrency = (value: number | null | undefined) =>
  value == null ? '-' : currency.format(value);

export const formatDateTime = (value: string | null | undefined) =>
  value ? dateTime.format(new Date(value)) : '-';

/** Texto opcional: null, vazio ou só espaços aparecem como "-". */
export const formatText = (value: string | null | undefined) => (isEmpty(value) ? '-' : value);

export const shortId = (id: string) => id.slice(-6).toUpperCase();