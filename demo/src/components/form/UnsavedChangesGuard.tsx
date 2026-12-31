import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';

/** Componente "sem UI" para usar o guard dentro do render-prop do Formik. */
export function UnsavedChangesGuard({ when }: { when: boolean }) {
  useUnsavedChangesGuard(when);
  return null;
}