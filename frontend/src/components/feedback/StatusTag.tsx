import { useTranslation } from 'react-i18next';

type Tone = 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'violet';

const STATUS_TONE: Record<string, Tone> = {
  Active: 'success',
  Inactive: 'neutral',
  Blocked: 'error',
  Pending: 'warning',
  Confirmed: 'success',
  Cancelled: 'error',
  Approved: 'success',
  Rejected: 'error',
  Entry: 'success',
  Exit: 'error',
  Adjustment: 'info',
  Reservation: 'warning',
  ReservationRelease: 'info',
  Sale: 'violet',
};

interface StatusTagProps {
  value: string;
  namespace?: string;
  /** Força a cor quando o valor não é um status conhecido. */
  tone?: Tone;
}

/** Selo com aparência de botão (ponto colorido + texto traduzido) para qualquer status/enum vindo da API. */
export function StatusTag({ value, namespace = 'status', tone: forcedTone }: StatusTagProps) {
  const { t } = useTranslation();
  const tone = forcedTone ?? STATUS_TONE[value] ?? 'neutral';
  return (
    <span className={`bn-status bn-status-${tone}`}>
      <span className="bn-status-dot" />
      {t(`${namespace}.${value}`, { defaultValue: value })}
    </span>
  );
}