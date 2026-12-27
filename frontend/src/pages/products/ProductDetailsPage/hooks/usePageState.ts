import { useState } from 'react';
import { useParams } from 'react-router-dom';

/** Estado local dos detalhes do produto: modo edição e modais abertos. */
export function usePageState() {
  const { id = '' } = useParams();

  const [editing, setEditing] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  return { id, editing, setEditing, statusOpen, setStatusOpen, historyOpen, setHistoryOpen };
}
