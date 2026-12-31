import { Col, Row } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { HorizontalTabs, type FormTab } from '@/components/form/HorizontalTabs';
import { Checkbox, Dropdown, NumberInput, TextInput } from '@/components/inputs';
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/features/products/types';

interface ProductFormFieldsProps {
  /** Modo visualização: todos os campos desabilitados. */
  disabled?: boolean;
  /** Edição: o SKU (identificador) não pode mudar. */
  isEdit?: boolean;
}

/** Campos do produto organizados em abas (HorizontalTab). */
export function ProductFormFields({ disabled, isEdit }: ProductFormFieldsProps) {
  const { t } = useTranslation();

  const categoryOptions = useMemo(
    () => PRODUCT_CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) })),
    [t],
  );

  const tabs = useMemo<FormTab[]>(
    () => [
      {
        key: 'general',
        label: t('products.tabs.general'),
        fields: ['sku', 'name', 'category', 'isFeatured'],
        children: (
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <TextInput
                name="sku"
                label={t('common.sku')}
                required
                uppercase
                disabled={disabled || isEdit}
                maxLength={30}
              />
            </Col>
            <Col xs={24} md={16}>
              <TextInput name="name" label={t('products.name')} required disabled={disabled} maxLength={150} />
            </Col>
            <Col xs={24} md={8}>
              <Dropdown<ProductCategory>
                name="category"
                label={t('products.category')}
                required
                disabled={disabled}
                options={categoryOptions}
              />
            </Col>
            <Col xs={24} md={16} className="bn-checkbox-col">
              <Checkbox name="isFeatured" disabled={disabled}>
                {t('products.featured')}
              </Checkbox>
            </Col>
          </Row>
        ),
      },
      {
        key: 'pricing',
        label: t('products.tabs.pricing'),
        fields: ['price', 'description'],
        children: (
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <NumberInput name="price" label={t('products.price')} required currency min={0} disabled={disabled} />
            </Col>
            <Col xs={24}>
              <TextInput
                name="description"
                label={t('products.description')}
                multiline
                rows={4}
                maxLength={1000}
                disabled={disabled}
              />
            </Col>
          </Row>
        ),
      },
    ],
    [t, disabled, isEdit, categoryOptions],
  );

  return <HorizontalTabs tabs={tabs} />;
}
