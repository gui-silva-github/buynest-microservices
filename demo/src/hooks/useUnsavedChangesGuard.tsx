import { App } from 'antd';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { leaveWith, setLeaveGuard } from '@/lib/navigation';

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Avisa antes de perder alterações: links e botões da aplicação abrem uma confirmação; fechar a aba ou recarregar usa o
 * aviso do navegador. O botão "voltar" do navegador não é coberto: o App Router não permite barrá-lo.
 */
export function useUnsavedChangesGuard(when: boolean) {
  const { modal } = App.useApp();
  const { t } = useTranslation();
  const router = useRouter();

  useEffect(() => {
    if (!when) return;

    const release = setLeaveGuard((proceed) =>
      modal.confirm({
        title: t('guard.title'),
        content: t('guard.content'),
        okText: t('guard.leave'),
        cancelText: t('guard.stay'),
        okButtonProps: { danger: true },
        onOk: () => {
          release();
          proceed();
        },
      }),
    );

    // na captura: chega antes do <Link>, que navegaria sem perguntar
    const interceptLinks = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || !isPlainClick(event)) return;
      if (link.target === '_blank' || link.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      leaveWith(() => router.push(link.pathname + link.search));
    };
    const warnUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    document.addEventListener('click', interceptLinks, true);
    window.addEventListener('beforeunload', warnUnload);
    return () => {
      release();
      document.removeEventListener('click', interceptLinks, true);
      window.removeEventListener('beforeunload', warnUnload);
    };
  }, [when, modal, t, router]);
}
