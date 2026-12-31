import { Tabs } from 'antd';
import { useFormikContext } from 'formik';
import type { ReactNode } from 'react';

export interface FormTab {
  key: string;
  label: string;
  /** Campos do formulário desta aba: se algum tiver erro, a aba ganha um indicador vermelho. */
  fields?: string[];
  children: ReactNode;
}

/** Abas horizontais para formulários grandes (HorizontalTab (Form)). Deve ficar dentro de <Formik>. */
export function HorizontalTabs({ tabs }: { tabs: FormTab[] }) {
  const { errors, submitCount } = useFormikContext<Record<string, unknown>>();

  return (
    <Tabs
      items={tabs.map((tab) => {
        const hasError = submitCount > 0 && (tab.fields ?? []).some((field) => field in errors);
        return {
          key: tab.key,
          label: hasError ? <span className="bn-tab-error">{tab.label}</span> : tab.label,
          children: tab.children,
          forceRender: true, // mantém os campos montados para o Formik validar todas as abas
        };
      })}
    />
  );
}