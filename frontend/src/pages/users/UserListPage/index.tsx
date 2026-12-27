import { PlusOutlined } from '@ant-design/icons';
import { Button, Form as AntForm, Modal, Typography } from 'antd';
import { Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import { RadioGroup, TextInput } from '@/components/inputs';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { Role } from '@/types/auth';
import type { CreateUserDto, User } from '@/types/users';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { EMPTY_USER, usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';

/** Usuários da empresa logada (somente administrador). */
export default function UserListPage() {
  const { t } = useTranslation();

  const states = usePageState();
  const api = usePageData(states);
  const { openCreate, cancelCreate, handleSubmit } = usePageActions(states, api);
  const { schema, columns, roleOptions } = usePageView();

  const { list } = api;

  return (
    <>
      <PageHeader
        title={t('menu.users')}
        subtitle={t('users.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            {t('users.new')}
          </Button>
        }
      />

      <DataTable<User>
        columns={columns}
        items={list.items}
        totalCount={list.totalCount}
        params={list.params}
        loading={list.isFetching}
        onPageChange={list.onPageChange}
        onSearch={list.setSearch}
        searchPlaceholder={t('users.searchPlaceholder')}
      />

      <Formik<CreateUserDto> initialValues={EMPTY_USER} validationSchema={schema} onSubmit={handleSubmit}>
        {({ submitForm, isSubmitting, resetForm }) => (
          <Modal
            open={states.createOpen}
            title={t('users.new')}
            okText={t('actions.save')}
            cancelText={t('actions.cancel')}
            confirmLoading={isSubmitting}
            onOk={() => void submitForm()}
            onCancel={() => cancelCreate(resetForm)}
          >
            <AntForm layout="vertical" component={false}>
              <Form>
                <TextInput name="name" label={t('users.name')} required maxLength={150} autoFocus />
                <TextInput name="email" label="E-mail" type="email" required />
                <TextInput
                  name="password"
                  label={t('login.password')}
                  type="password"
                  required
                  tooltip={t('register.passwordRule')}
                />
                <RadioGroup<Role> name="role" label={t('users.role')} variant="button" options={roleOptions} />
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
