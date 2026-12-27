import { useState } from 'react';

/** Estado local da tela de usuários: modal de novo usuário. */
export function usePageState() {
  const [createOpen, setCreateOpen] = useState(false);

  return { createOpen, setCreateOpen };
}
