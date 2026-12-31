import { Input } from 'antd';
import { useField } from 'formik';
import { formatText } from '@/lib/format';
import { isEmpty } from '@/lib/isEmpty';
import { FieldWrapper, type BaseFieldProps } from './FieldWrapper';

interface TextInputProps extends BaseFieldProps {
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  type?: 'text' | 'email' | 'password';
  uppercase?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
}

/** Input de texto ligado ao Formik pelo "name" (Property Binding + Event Binding num só lugar). */
export function TextInput({
  name,
  label,
  required,
  disabled,
  tooltip,
  placeholder,
  multiline,
  rows = 3,
  maxLength,
  type = 'text',
  uppercase,
  autoFocus,
  autoComplete,
}: TextInputProps) {
  const [field, meta, helpers] = useField<string | null>(name);
  // só na exibição: o valor do formulário continua vazio e o "-" nunca vai para a API
  const showDash = !!disabled && type !== 'password' && isEmpty(field.value);
  const common = {
    id: name,
    name,
    value: showDash ? formatText(field.value) : (field.value ?? ''),
    disabled,
    placeholder,
    maxLength,
    autoFocus,
    autoComplete,
    onBlur: () => helpers.setTouched(true),
    'aria-label': typeof label === 'string' ? label : name,
  };
  const onChange = (value: string) => helpers.setValue(uppercase ? value.toUpperCase() : value);

  return (
    <FieldWrapper
      label={label}
      required={required}
      tooltip={tooltip}
      error={meta.error}
      touched={meta.touched}
    >
      {multiline ? (
        <Input.TextArea
          {...common}
          rows={rows}
          showCount={!!maxLength && !showDash}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : type === 'password' ? (
        <Input.Password {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input {...common} type={type} onChange={(e) => onChange(e.target.value)} />
      )}
    </FieldWrapper>
  );
}