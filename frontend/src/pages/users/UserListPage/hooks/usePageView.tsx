import { Avatar } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { StatusTag } from '@/components/feedback/StatusTag';
import type { Role } from '@/types/auth';
import type { CreateUserDto, User } from '@/types/users';
import { formatDateTime } from '@/utils/format';
import { EMAIL_REGEX, STRONG_PASSWORD_REGEX } from '@/utils/regex';

const ROLES: Role[] = ['Operator', 'Admin'];

export const EMPTY_USER: CreateUserDto = { name: '', email: '', password: '', role: 'Operator' };

/** Valores memorizados: schema, colunas e opções de perfil. */
export function usePageView() {
  const { t } = useTranslation();

  const schema = useMemo(
    () =>
      yup.object({
        name: yup.string().trim().required(t('validation.required')).max(150),
        email: yup.string().required(t('validation.required')).matches(EMAIL_REGEX, t('validation.email')),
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
      { title: 'E-mail', dataIndex: 'email' },
      { title: t('users.role'), dataIndex: 'role', render: (role: Role) => t(`roles.${role}`) },
      {
        title: 'Status',
        dataIndex: 'isActive',
        render: (active: boolean) => <StatusTag value={active ? 'Active' : 'Inactive'} />,
      },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  const roleOptions = useMemo(() => ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) })), [t]);

  return { schema, columns, roleOptions };
}
