import { InputNumber } from 'antd';
import { useField } from 'formik';
import { FieldWrapper, type BaseFieldProps } from './FieldWrapper';

interface NumberInputProps extends BaseFieldProps {
  min?: number;
  max?: number;
  precision?: number;
  currency?: boolean;
  /** Quando o rótulo visível fica fora do campo. */
  ariaLabel?: string;
}

export function NumberInput({
  name,
  label,
  required,
  disabled,
  tooltip,
  placeholder,
  min,
  max,
  precision = 0,
  currency,
  ariaLabel,
}: NumberInputProps) {
  const [field, meta, helpers] = useField<number | null>(name);

  return (
    <FieldWrapper
      label={label}
      required={required}
      tooltip={tooltip}
      error={meta.error}
      touched={meta.touched}
    >
      <InputNumber<number>
        id={name}
        aria-label={ariaLabel ?? (typeof label === 'string' ? label : name)}
        style={{ width: '100%' }}
        value={field.value}
        min={min}
        max={max}
        precision={currency ? 2 : precision}
        decimalSeparator=","
        prefix={currency ? 'R$' : undefined}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(value) => helpers.setValue(value ?? null)}
        onBlur={() => helpers.setTouched(true)}
      />
    </FieldWrapper>
  );
}