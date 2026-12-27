import { Checkbox as AntCheckbox } from 'antd';
import { useField } from 'formik';
import type { ReactNode } from 'react';
import { FieldWrapper } from './FieldWrapper';

interface CheckboxProps {
  name: string;
  children: ReactNode;
  disabled?: boolean;
}

export function Checkbox({ name, children, disabled }: CheckboxProps) {
  const [field, meta, helpers] = useField<boolean>({ name, type: 'checkbox' });

  return (
    <FieldWrapper error={meta.error} touched={meta.touched}>
      <AntCheckbox
        id={name}
        checked={!!field.checked}
        disabled={disabled}
        onChange={(e) => helpers.setValue(e.target.checked)}
      >
        {children}
      </AntCheckbox>
    </FieldWrapper>
  );
}