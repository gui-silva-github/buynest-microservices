import { Button, Form as AntForm, Space } from 'antd';
import { Form, Formik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FormCard } from '@/components/form/FormCard';
import { UnsavedChangesGuard } from '@/components/form/UnsavedChangesGuard';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProductFormFields } from '../components/ProductFormFields';
import { emptyProduct, type ProductFormValues } from '../utils/productForm';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';

export default function ProductCreatePage() {
  const { t } = useTranslation();

  const states = usePageState();
  const api = usePageData(states);
  const { handleSubmit, handleCancel } = usePageActions(states, api);
  const { schema } = usePageView();

  return (
    <>
      <PageHeader title={t('products.new')} backTo="/products" />
      <Formik<ProductFormValues> initialValues={emptyProduct} validationSchema={schema} onSubmit={handleSubmit}>
        {({ dirty, isSubmitting }) => (
          <AntForm layout="vertical" component={false}>
            <Form noValidate>
              <UnsavedChangesGuard when={dirty && !states.createdId} />
              <FormCard>
                <ProductFormFields />
              </FormCard>
              <Space>
                <Button onClick={handleCancel}>{t('actions.cancel')}</Button>
                <Button type="primary" htmlType="submit" loading={isSubmitting}>
                  {t('actions.save')}
                </Button>
              </Space>
            </Form>
          </AntForm>
        )}
      </Formik>
    </>
  );
}
