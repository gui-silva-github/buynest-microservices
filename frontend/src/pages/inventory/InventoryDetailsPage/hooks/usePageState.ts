import { useState } from 'react';
import { useParams } from 'react-router-dom';

/** Estado local dos detalhes do estoque: modal de nova movimentação. */
export function usePageState() {
  const { productId = '' } = useParams();
  const [movementOpen, setMovementOpen] = useState(false);

  return { productId, movementOpen, setMovementOpen };
}
