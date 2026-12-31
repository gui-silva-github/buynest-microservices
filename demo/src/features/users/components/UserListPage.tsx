'use client';

import { PlusOutlined } from '@ant-design/icons';
import { Avatar, Button, Form as AntForm, Modal, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Form, Formik, type FormikHelpers } from 'formik';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { StatusTag } from '@/components/feedback/StatusTag';
import { RadioGroup, TextInput } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { Role } from '@/features/auth/types';
import { useApiList } from '@/hooks/api/useApiList';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { formatDateTime } from '@/lib/format';
import { EMAIL_REGEX, STRONG_PASSWORD_REGEX } from '@/lib/regex';
import { userKeys, UsersApi } from '../api';
import type { CreateUserDto, User } from '../types';

const ROLES: Role[] = ['Operator', 'Admin'];
const EMPTY_USER: CreateUserDto = { name: '', email: '', password: '', role: 'Operator' };

/** Usuários da empresa logada (somente administrador). */
export function UserListPage() {
  const { t } = useTranslation();
  const [createOpen, setCreateOpen] = useState(false);

  const list = useApiList<User>({ queryKey: userKeys.list, fetcher: UsersApi.list });
  const create = useApiMutation<CreateUserDto, { id: string }>({
    mutationFn: UsersApi.create,
    invalidateKeys: [userKeys.all],
    successMessage: t('users.created'),
    onSuccess: () => setCreateOpen(false),
  });

  const schema = useMemo(
    () =>
      yup.object({
        name: yup
          .string()
          .trim()
          .required(t('validation.required'))
          .max(150, t('validation.max', { max: 150 })),
        email: yup.string().trim().required(t('validation.required')).matches(EMAIL_REGEX, t('validation.email')),
        password: yup
          .string()
          .required(t('validation.required'))
          .matches(STRONG_PASSWORD_REGEX, t('register.passwordRule')),
        role: yup.string().required(),
      }),
    [t],
  );

  const columns = useMemo<ColumnsType<User>>(
    () => [
      {
        title: t('users.name'),
        dataIndex: 'name',
        render: (name: string) => (
          <span className="bn-cell">
            <Avatar className="bn-avatar" aria-hidden>
              {name.charAt(0).toUpperCase()}
            </Avatar>
            <strong>{name}</strong>
          </span>
        ),
      },
      { title: t('common.email'), dataIndex: 'email' },
      { title: t('users.role'), dataIndex: 'role', render: (role: Role) => t(`roles.${role}`) },
      {
        title: t('common.status'),
        dataIndex: 'isActive',
        render: (active: boolean) => <StatusTag value={active ? 'Active' : 'Inactive'} />,
      },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  const handleSubmit = (values: CreateUserDto, helpers: FormikHelpers<CreateUserDto>) =>
    create
      .mutateAsync(values)
      .then(() => helpers.resetForm())
      .catch((error: unknown) => applyApiErrorsToForm(error, helpers));

  return (
    <>
      <PageHeader
        title={t('menu.users')}
        subtitle={t('users.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            {t('users.new')}
          </Button>
        }
      />

      <DataTable<User> columns={columns} list={list} searchPlaceholder={t('users.searchPlaceholder')} />

      <Formik<CreateUserDto> initialValues={EMPTY_USER} validationSchema={schema} onSubmit={handleSubmit}>
        {({ submitForm, isSubmitting, resetForm }) => (
          <Modal
            open={createOpen}
            title={t('users.new')}
            okText={t('actions.save')}
            cancelText={t('actions.cancel')}
            confirmLoading={isSubmitting}
            onOk={() => void submitForm()}
            onCancel={() => {
              resetForm();
              setCreateOpen(false);
            }}
          >
            <AntForm layout="vertical" component={false}>
              <Form>
                <TextInput name="name" label={t('users.name')} required maxLength={150} autoFocus />
                <TextInput name="email" label={t('common.email')} type="email" required autoComplete="off" />
                <TextInput
                  name="password"
                  label={t('login.password')}
                  type="password"
                  autoComplete="new-password"
                  required
                  tooltip={t('register.passwordRule')}
                />
                <RadioGroup<Role>
                  name="role"
                  label={t('users.role')}
                  variant="button"
                  options={ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) }))}
                />
                <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                  {t('users.roleHint')}
                </Typography.Paragraph>
              </Form>
            </AntForm>
          </Modal>
        )}
      </Formik>
    </>
  );
}
