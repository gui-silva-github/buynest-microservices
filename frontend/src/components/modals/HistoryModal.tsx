import { Empty, Modal, Spin, Timeline, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { ProductsApi, productKeys } from '@/api/endpoints/products';
import { StatusTag } from '@/components/feedback/StatusTag';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { formatDateTime, formatText } from '@/utils/format';

/** Modal de Histórico: só busca na API quando abre (enabled: open). */
export function HistoryModal({
  productId,
  open,
  onClose,
}: {
  productId: string;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { data, isLoading } = useApiQuery({
    queryKey: productKeys.history(productId),
    fetcher: () => ProductsApi.history(productId),
    enabled: open,
  });

  return (
    <Modal open={open} title={t('historyModal.title')} footer={null} onCancel={onClose} width={560}>
      {isLoading ? (
        <Spin />
      ) : !data?.length ? (
        <Empty />
      ) : (
        <Timeline
          style={{ marginTop: 16 }}
          items={data.map((entry) => ({
            color: entry.toStatus === 'Blocked' ? 'red' : entry.toStatus === 'Active' ? 'green' : 'gray',
            children: (
              <>
                <div>
                  {entry.fromStatus ? <StatusTag value={entry.fromStatus} /> : null}
                  {entry.fromStatus ? '→ ' : ''}
                  <StatusTag value={entry.toStatus} />
                </div>
                {entry.reason && <div style={{ marginTop: 4 }}>{entry.reason}</div>}
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {formatDateTime(entry.changedAt)} · {formatText(entry.changedBy)}
                </Typography.Text>
              </>
            ),
          }))}
        />
      )}
    </Modal>
  );
}