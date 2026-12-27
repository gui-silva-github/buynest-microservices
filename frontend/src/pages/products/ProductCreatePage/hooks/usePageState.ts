import { useState } from 'react';

/** Estado local da tela de cadastro de produto. */
export function usePageState() {
  // id do produto recém-criado: desliga o guard de alterações e dispara o redirect
  const [createdId, setCreatedId] = useState<string | null>(null);

  return { createdId, setCreatedId };
}
