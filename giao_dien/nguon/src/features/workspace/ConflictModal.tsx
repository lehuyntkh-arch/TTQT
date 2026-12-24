import { AlertTriangle, Check, ArrowRight, RotateCcw } from 'lucide-react';
import type { QuyetDinh, XungDotItem } from '@/lib/schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

interface ConflictModalProps {
  open: boolean;
  items: XungDotItem[];
  drafts: Record<string, QuyetDinh>;
  busy: boolean;
  onKeepSheetsOne: (findingId: string) => void;
  onKeepAllSheets: () => void;
  onOverwriteAll: () => void;
  onJumpFinding: (findingId: string) => void;
  onClose: () => void;
}

export function ConflictModal({
  open,
  items,
  drafts,
  busy,
  onKeepSheetsOne,
  onKeepAllSheets,
  onOverwriteAll,
  onJumpFinding,
  onClose,
}: ConflictModalProps) {
  const findDraftByFindingId = (findingId: string): QuyetDinh | undefined =>
    Object.values(drafts).find((q) => q.ids.includes(findingId));

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent className="max-w-[780px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[var(--son)]">
            <AlertTriangle className="h-5 w-5" />
            Phát hiện {items.length} dòng bị xung đột với Google Sheets
          </DialogTitle>
          <DialogDescription>
            Trong lúc bạn đang soạn, các dòng dưới đây đã được người khác cập nhật thẳng trên
            Findings. Chọn giữ bản mới trên Sheets hoặc ghi đè bằng quyết định của bạn.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[52vh] overflow-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs uppercase text-ink-muted">
              <tr>
                <th className="px-3 py-2.5">Phát hiện</th>
                <th className="px-3 py-2.5">Trên Sheets (mới nhất)</th>
                <th className="px-3 py-2.5">Đang soạn của bạn</th>
                <th className="px-3 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const draft = findDraftByFindingId(item.finding_id);
                return (
                  <tr key={item.finding_id} className="border-t border-line align-top">
                    <td className="px-3 py-2.5">
                      <div className="font-mono text-xs break-all text-ink-muted">
                        {item.finding_id}
                      </div>
                      <button
                        type="button"
                        className="link text-xs"
                        onClick={() => onJumpFinding(item.finding_id)}
                      >
                        Xem phát hiện <ArrowRight className="inline h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="default">{item.status || 'Mới'}</Badge>
                      {item.y ? <p className="mt-1 text-xs text-ink-muted">{item.y}</p> : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="gold">{draft?.status ?? 'Không có nháp'}</Badge>
                      {draft?.y ? <p className="mt-1 text-xs text-ink-muted">{draft.y}</p> : null}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        className="nut min-h-[34px] px-2.5 py-1 text-xs"
                        disabled={busy}
                        onClick={() => onKeepSheetsOne(item.finding_id)}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Giữ bản Sheets
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className="nut" disabled={busy} onClick={onClose}>
            Đóng xem lại
          </button>
          <button type="button" className="nut" disabled={busy} onClick={onKeepAllSheets}>
            Giữ tất cả bản Sheets
          </button>
          <button type="button" className="chinh" disabled={busy} onClick={onOverwriteAll}>
            <Check className="h-4 w-4" />
            {busy ? 'Đang ghi đè…' : 'Ghi đè bằng quyết định của tôi'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
