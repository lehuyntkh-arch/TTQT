import { AlertTriangle, Check, ArrowRight, RotateCcw } from 'lucide-react';
import { LOAI } from '@/lib/findings-logic';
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
      <DialogContent className="max-h-[90dvh] max-w-[820px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[var(--son)]">
            <AlertTriangle className="h-5 w-5" />
            {items.length} mục đã thay đổi trong lúc bạn soạn
          </DialogTitle>
          <DialogDescription>
            So sánh hai bản trước khi chọn. Giữ bản đã lưu sẽ bỏ thay đổi của bạn ở cả nhóm liên quan.
            Ghi đè sẽ lưu toàn bộ bản nháp và thay thế quyết định mới của người khác ở các mục này.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[52vh] overflow-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs uppercase text-ink-muted">
              <tr>
                <th className="px-3 py-2.5">Phát hiện</th>
                <th className="px-3 py-2.5">Bản đã lưu trên hệ thống</th>
                <th className="px-3 py-2.5">Lựa chọn bạn vừa chỉnh</th>
                <th className="px-3 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const draft = findDraftByFindingId(item.finding_id);
                const ten = item.finding_id.includes('|R09|bang-chi-phi|')
                  ? 'Chọn bảng chi phí chính'
                  : LOAI.find(rule => rule.re.test(item.finding_id))?.ten;
                return (
                  <tr key={item.finding_id} className="border-t border-line align-top">
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-ink">
                        {index + 1}. {ten || 'Nội dung cần đối chiếu'}
                      </div>
                      <button
                        type="button"
                        className="link text-xs" disabled={busy}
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
                        {draft && draft.ids.length > 1 ? 'Bỏ nháp cả nhóm' : 'Bỏ nháp mục này'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2 [&>button]:whitespace-normal">
          <button type="button" className="nut" disabled={busy} onClick={onClose}>
            Đóng để xem lại
          </button>
          <button type="button" className="nut" disabled={busy} onClick={onKeepAllSheets}>
            Bỏ nháp xung đột, giữ số liệu đã lưu cho phụ lục
          </button>
          <button type="button" className="chinh" disabled={busy} onClick={onOverwriteAll}>
            <Check className="h-4 w-4" />
            {busy ? 'Đang ghi đè…' : 'Ghi đè và tính lại phụ lục theo bản nháp'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
