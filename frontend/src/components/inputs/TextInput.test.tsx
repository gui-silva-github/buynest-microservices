import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form as AntForm } from 'antd';
import { Form, Formik } from 'formik';
import * as yup from 'yup';
import { TextInput } from './TextInput';

const renderInForm = (onSubmit = vi.fn()) =>
  render(
    <Formik
      initialValues={{ sku: '' }}
      validationSchema={yup.object({ sku: yup.string().required('Obrigatório') })}
      onSubmit={onSubmit}
    >
      <AntForm layout="vertical" component={false}>
        <Form>
          <TextInput name="sku" label="SKU" uppercase />
          <button type="submit">enviar</button>
        </Form>
      </AntForm>
    </Formik>,
  );

describe('<TextInput />', () => {
  it('mostra o erro de validação após submit', async () => {
    renderInForm();
    await userEvent.click(screen.getByRole('button', { name: 'enviar' }));
    expect(await screen.findByText('Obrigatório')).toBeInTheDocument();
  });

  it('converte para maiúsculas quando uppercase', async () => {
    const onSubmit = vi.fn();
    renderInForm(onSubmit);
    await userEvent.type(screen.getByLabelText('SKU'), 'nb-01');
    await userEvent.click(screen.getByRole('button', { name: 'enviar' }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ sku: 'NB-01' });
  });
});

const renderField = (disabled: boolean, onSubmit = vi.fn()) => {
  render(
    <Formik initialValues={{ description: '' }} onSubmit={(values) => onSubmit(values)}>
      <Form>
        <TextInput name="description" label="Descrição" disabled={disabled} />
        <button type="submit">Enviar</button>
      </Form>
    </Formik>,
  );
  return onSubmit;
};

describe('<TextInput /> sem dado', () => {
  it('em modo leitura mostra "-", sem mudar o valor do formulário', async () => {
    const onSubmit = renderField(true);
    expect(screen.getByLabelText('Descrição')).toHaveValue('-');

    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onSubmit).toHaveBeenCalledWith({ description: '' });
  });

  it('em edição fica vazio para digitar', () => {
    renderField(false);
    expect(screen.getByLabelText('Descrição')).toHaveValue('');
  });
});
