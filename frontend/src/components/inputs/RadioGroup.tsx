import { Radio } from 'antd';
import { useField } from 'formik';
import { FieldWrapper, type BaseFieldProps } from './FieldWrapper';
import type { DropdownOption } from './Dropdown';

interface RadioGroupProps<T extends string> extends BaseFieldProps {
  options: DropdownOption<T>[];
  /** "button" = RadioButton (visual de botões segmentados) */
  variant?: 'radio' | 'button';
}

export function RadioGroup<T extends string = string>({
  name,
  label,
  required,
  disabled,
  tooltip,
  options,
  variant = 'radio',
}: RadioGroupProps<T>) {
  const [field, meta, helpers] = useField<T | null>(name);

  return (
    <FieldWrapper
      label={label}
      required={required}
      tooltip={tooltip}
      error={meta.error}
      touched={meta.touched}
    >
      <Radio.Group
        aria-label={typeof label === 'string' ? label : name}
        value={field.value}
        disabled={disabled}
        buttonStyle="solid"
        optionType={variant === 'button' ? 'button' : 'default'}
        options={options.map((o) => ({ value: o.value, label: o.label, disabled: o.disabled }))}
        onChange={(e) => {
          helpers.setValue(e.target.value as T);
          helpers.setTouched(true, false);
        }}
      />
    </FieldWrapper>
  );
}