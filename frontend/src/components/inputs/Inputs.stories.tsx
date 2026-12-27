import type { Meta, StoryObj } from '@storybook/react';
import { Form as AntForm } from 'antd';
import { Form, Formik } from 'formik';
import { Checkbox } from './Checkbox';
import { Dropdown } from './Dropdown';
import { NumberInput } from './NumberInput';
import { RadioGroup } from './RadioGroup';
import { TextInput } from './TextInput';

/** Catálogo visual dos inputs (Storybook). Todos ligados ao Formik pelo "name". */
const meta: Meta = {
  title: 'Inputs/Form fields',
  decorators: [
    (Story) => (
      <Formik
        initialValues={{ name: '', price: 199.9, category: 'Books', featured: true, method: 'Pix' }}
        onSubmit={() => undefined}
      >
        <AntForm layout="vertical" component={false}>
          <Form>
            <Story />
          </Form>
        </AntForm>
      </Formik>
    ),
  ],
};
export default meta;

type Story = StoryObj;

export const Text: Story = {
  render: () => <TextInput name="name" label="Nome" required placeholder="Digite..." />,
};
export const TextDisabled: Story = { render: () => <TextInput name="name" label="Nome" disabled /> };
export const Currency: Story = { render: () => <NumberInput name="price" label="Preço" currency /> };
export const Select: Story = {
  render: () => (
    <Dropdown
      name="category"
      label="Categoria"
      options={[
        { value: 'Books', label: 'Livros' },
        { value: 'Home', label: 'Casa' },
      ]}
    />
  ),
};
export const CheckboxField: Story = {
  render: () => <Checkbox name="featured">Produto em destaque</Checkbox>,
};
export const RadioButtons: Story = {
  render: () => (
    <RadioGroup
      name="method"
      label="Pagamento"
      variant="button"
      options={[
        { value: 'CreditCard', label: 'Cartão' },
        { value: 'Pix', label: 'Pix' },
      ]}
    />
  ),
};