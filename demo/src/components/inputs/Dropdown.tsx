import { Select } from 'antd';
import { useField } from 'formik';
import { FieldWrapper, type BaseFieldProps } from './FieldWrapper';

export interface DropdownOption<T extends string | number = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface DropdownProps<T extends string | number> extends BaseFieldProps {
  options: DropdownOption<T>[];
  allowClear?: boolean;
}

export function Dropdown<T extends string | number = string>({
  name,
  label,
  required,
  disabled,
  tooltip,
  placeholder,
  options,
  allowClear,
}: DropdownProps<T>) {
  const [field, meta, helpers] = useField<T | null>(name);

  return (
    <FieldWrapper
      label={label}
      required={required}
      tooltip={tooltip}
      error={meta.error}
      touched={meta.touched}
    >
      <Select<T>
        id={name}
        aria-label={typeof label === 'string' ? label : name}
        value={field.value ?? undefined}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        allowClear={allowClear}
        onChange={(value) => helpers.setValue((value ?? null) as T | null)}
        onBlur={() => helpers.setTouched(true)}
      />
    </FieldWrapper>
  );
}