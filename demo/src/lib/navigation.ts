'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

/** Pergunta antes de sair; chama "proceed" se a pessoa confirmar. */
type LeaveGuard = (proceed: () => void) => void;

// um por aba do navegador: só uma tela com formulário fica aberta por vez
let activeGuard: LeaveGuard | null = null;

export function setLeaveGuard(guard: LeaveGuard) {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) activeGuard = null;
  };
}

/** Executa agora ou, com alterações não salvas na tela, só depois da confirmação. */
export const leaveWith = (action: () => void) => (activeGuard ? activeGuard(action) : action());

/** router.push/replace que respeita o aviso de alterações não salvas (o App Router não tem useBlocker). */
export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string, { replace = false }: { replace?: boolean } = {}) =>
      leaveWith(() => (replace ? router.replace(to) : router.push(to))),
    [router],
  );
}
