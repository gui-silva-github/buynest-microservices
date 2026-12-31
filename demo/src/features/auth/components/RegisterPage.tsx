'use client';

import { Button, Form as AntForm, Typography } from 'antd';
import { Form, Formik } from 'formik';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { TextInput } from '@/components/inputs';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { ApiError } from '@/lib/http/client';
import { EMAIL_REGEX, STRONG_PASSWORD_REGEX } from '@/lib/regex';
import { registerCompany } from '../api';
import { AuthCard } from './AuthCard';

/** Cadastro de uma nova empresa: quem se cadastra vira o administrador dela. */
export function RegisterPage() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [error, setError] = useState<string | null>(null);

  const text = () =>
    yup
      .string()
      .trim()
      .required(t('validation.required'))
      .max(150, t('validation.max', { max: 150 }));
  const schema = yup.object({
    companyName: text(),
    name: text(),
    email: yup.string().trim().required(t('validation.required')).matches(EMAIL_REGEX, t('validation.email')),
    password: yup
      .string()
      .required(t('validation.required'))
      .matches(STRONG_PASSWORD_REGEX, t('register.passwordRule')),
    confirmPassword: yup
      .string()
      .required(t('validation.required'))
      .oneOf([yup.ref('password')], t('register.passwordMismatch')),
  });

  return (
    <AuthCard
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      error={error}
      footer={
        <Typography.Text type="secondary">
          {t('register.hasAccount')} <Link href="/login">{t('register.signIn')}</Link>
        </Typography.Text>
      }
    >
      <Formik
        initialValues={{ companyName: '', name: '', email: '', password: '', confirmPassword: '' }}
        validationSchema={schema}
        onSubmit={async ({ confirmPassword: _confirm, ...values }, helpers) => {
          setError(null);
          try {
            await registerCompany(values);
            window.location.replace('/');
          } catch (e) {
            if (e instanceof ApiError && e.hasFieldErrors) applyApiErrorsToForm(e, helpers);
            else setError(errorMessage(e));
          }
        }}
      >
        {({ isSubmitting }) => (
          <AntForm layout="vertical" component={false}>
            <Form noValidate method="post">
              <TextInput
                name="companyName"
                label={t('register.companyName')}
                autoComplete="organization"
                maxLength={150}
                autoFocus
              />
              <TextInput name="name" label={t('register.name')} autoComplete="name" maxLength={150} />
              <TextInput name="email" label={t('login.email')} type="email" autoComplete="username" />
              <TextInput name="password" label={t('login.password')} type="password" autoComplete="new-password" />
              <TextInput
                name="confirmPassword"
                label={t('register.confirmPassword')}
                type="password"
                autoComplete="new-password"
              />
              <Button type="primary" htmlType="submit" size="large" block loading={isSubmitting}>
                {t('register.submit')}
              </Button>
            </Form>
          </AntForm>
        )}
      </Formik>
    </AuthCard>
  );
}
