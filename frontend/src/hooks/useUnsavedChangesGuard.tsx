import { App } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router-dom';

/**
 * Equivalente ao CanDeactivate do Angular: impede sair da tela com alterações não salvas.
 *  - navegação interna (React Router) → modal de confirmação
 *  - fechar aba / F5 → evento nativo "beforeunload"
 */
export function useUnsavedChangesGuard(when: boolean) {
  const { modal } = App.useApp();
  const { t } = useTranslation();

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    modal.confirm({
      title: t('guard.title'),
      content: t('guard.content'),
      okText: t('guard.leave'),
      cancelText: t('guard.stay'),
      okButtonProps: { danger: true },
      onOk: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    });
  }, [blocker, modal, t]);

  useEffect(() => {
    if (!when) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler); // remove o listener (sem memory leak)
  }, [when]);
}