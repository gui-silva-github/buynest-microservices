import { Alert, Form as AntForm, Modal } from 'antd';
import { Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { RadioGroup, TextInput } from '@/components/inputs';
import { PRODUCT_STATUSES, type ChangeStatusDto, type ProductStatus } from '@/features/products/types';
import { emptyToNull } from '@/lib/isEmpty';

interface StatusChangeModalProps {
  open: boolean;
  currentStatus: ProductStatus;
  loading?: boolean;
  onCancel: () => void;
  onSubmit: (dto: ChangeStatusDto) => void;
}

interface FormValues {
  status: ProductStatus | null;
  reason: string;
}

/**
 * Modal de Bloqueio / Alteração de Status. Bloquear EXIGE motivo (a mesma regra existe no banco).
 */
export function StatusChangeModal({
  open,
  currentStatus,
  loading,
  onCancel,
  onSubmit,
}: StatusChangeModalProps) {
  const { t } = useTranslation();

  const schema = yup.object({
    status: yup.mixed<ProductStatus>().oneOf(PRODUCT_STATUSES).required(t('validation.required')),
    reason: yup.string().when('status', {
      is: 'Blocked',
      then: (s) => s.trim().required(t('statusModal.reasonRequired')),
      otherwise: (s) => s.optional(),
    }),
  });

  return (
    <Formik<FormValues>
      initialValues={{ status: null, reason: '' }}
      validationSchema={schema}
      enableReinitialize
      onSubmit={(values) => onSubmit({ status: values.status!, reason: emptyToNull(values.reason) })}
    >
      {({ values, submitForm, resetForm }) => (
        <Modal
          open={open}
          title={t('statusModal.title')}
          okText={t('actions.confirm')}
          cancelText={t('actions.cancel')}
          confirmLoading={loading}
          okButtonProps={{ danger: values.status === 'Blocked' }}
          onOk={() => void submitForm()}
          onCancel={() => {
            resetForm();
            onCancel();
          }}
          afterClose={() => resetForm()}
          destroyOnHidden
        >
          <AntForm layout="vertical" component={false}>
            <Form>
              <RadioGroup<ProductStatus>
                name="status"
                label={t('statusModal.newStatus')}
                variant="button"
                required
                options={PRODUCT_STATUSES.map((s) => ({
                  value: s,
                  label: t(`status.${s}`),
                  disabled: s === currentStatus,
                }))}
              />
              {values.status === 'Blocked' && (
                <Alert
                  type="warning"
                  showIcon
                  style={{ marginBottom: 16 }}
                  title={t('statusModal.blockWarning')}
                />
              )}
              <TextInput
                name="reason"
                label={t('statusModal.reason')}
                required={values.status === 'Blocked'}
                multiline
                maxLength={500}
              />
            </Form>
          </AntForm>
        </Modal>
      )}
    </Formik>
  );
}