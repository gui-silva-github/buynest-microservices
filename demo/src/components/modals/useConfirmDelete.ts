import { App } from 'antd';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/** Confirmação padrão antes de excluir (usada na Listagem e nos Detalhes). Referência estável. */
export function useConfirmDelete() {
  const { modal } = App.useApp();
  const { t } = useTranslation();

  return useCallback(
    (itemName: string, onConfirm: () => Promise<unknown> | void) =>
      modal.confirm({
        title: t('deleteModal.title'),
        content: t('deleteModal.content', { name: itemName }),
        okText: t('actions.delete'),
        okButtonProps: { danger: true },
        cancelText: t('actions.cancel'),
        onOk: onConfirm,
      }),
    [modal, t],
  );
}
