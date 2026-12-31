'use client';

import { Button, Form as AntForm, Typography } from 'antd';
import { Form, Formik } from 'formik';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { TextInput } from '@/components/inputs';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { ApiError } from '@/lib/http/client';
import { EMAIL_REGEX } from '@/lib/regex';
import { signIn } from '../api';
import { AuthCard } from './AuthCard';

export function LoginPage({ from }: { from: string }) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [error, setError] = useState<string | null>(null);

  const schema = yup.object({
    email: yup.string().trim().required(t('validation.required')).matches(EMAIL_REGEX, t('validation.email')),
    password: yup.string().required(t('validation.required')),
  });

  return (
    <AuthCard
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      error={error}
      footer={
        <Typography.Text type="secondary">
          {t('login.noAccount')} <Link href="/register">{t('login.createAccount')}</Link>
        </Typography.Text>
      }
    >
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={schema}
        onSubmit={async (values) => {
          setError(null);
          try {
            await signIn(values);
            // navegação completa: o servidor já renderiza com a sessão nova
            window.location.replace(from);
          } catch (e) {
            setError(e instanceof ApiError && e.code === 'invalid_login' ? t('login.invalid') : errorMessage(e));
          }
        }}
      >
        {({ isSubmitting }) => (
          <AntForm layout="vertical" component={false}>
            <Form noValidate method="post">
              <TextInput name="email" label={t('login.email')} type="email" autoComplete="username" autoFocus />
              <TextInput
                name="password"
                label={t('login.password')}
                type="password"
                autoComplete="current-password"
              />
              <Button type="primary" htmlType="submit" size="large" block loading={isSubmitting}>
                {t('login.submit')}
              </Button>
            </Form>
          </AntForm>
        )}
      </Formik>
    </AuthCard>
  );
}
