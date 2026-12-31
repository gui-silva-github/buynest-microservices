import { Form } from 'antd';
import type { ReactNode } from 'react';

export interface BaseFieldProps {
  name: string;
  label?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  tooltip?: string;
  placeholder?: string;
}

interface FieldWrapperProps {
  label?: ReactNode;
  required?: boolean;
  tooltip?: string;
  error?: string;
  touched?: boolean;
  children: ReactNode;
}

/** Label + mensagem de erro padronizados para todos os inputs (padrão Decorator). */
export function FieldWrapper({ label, required, tooltip, error, touched, children }: FieldWrapperProps) {
  const showError = !!error && !!touched;
  return (
    <Form.Item
      label={label}
      required={required}
      tooltip={tooltip}
      validateStatus={showError ? 'error' : undefined}
      help={showError ? error : undefined}
    >
      {children}
    </Form.Item>
  );
}