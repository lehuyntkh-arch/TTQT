import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import type { FindingGroup } from '@/lib/findings-logic';
import { moTaNhom, sachMsg, tenTrangThaiQuyet } from '@/lib/findings-logic';
import type { NhatKyDong, QuyetDinh } from '@/lib/schemas';
import { fmtGio, fmtVnd, vietHoaDau } from '@/lib/utils';
import { useAuthBrand } from '@/context/AuthBrandContext';

interface PhieuInOverlayProps {
  did: string;
  tenDuAn: string;
  lock: Record<string, number | undefined>;
  ds: FindingGroup[];
  nhatKy: NhatKyDong[];
  remainingCount: number;
  getDecision: (x: FindingGroup) => QuyetDinh | null;
  onClose: () => void;
}

const SUMMARY_FIELDS: ReadonlyArray<[string, string]> = [
  ['cdt_total', 'Chủ đầu tư đề nghị'],
  ['verified_total', 'Sau thẩm tra'],
  ['no_phai_tra_total', 'Còn phải trả'],
  ['no_phai_thu_total', 'Phải thu hồi'],
];

// Số hạng trừ mang dấu âm. Với kết quả tăng/giảm, thể hiện chiều
// bằng chữ và chỉ in độ lớn để tránh cách đọc “giảm âm”.
function formatCalculation({ label, value }: { label: string; value: number }) {
  if (label === 'Tăng' || label === 'Giảm') {
    const direction = value === 0 ? 'Không đổi' : value > 0 ? 'Tăng' : 'Giảm';
    return `${direction} ${fmtVnd(Math.abs(value))}`;
  }
  if (value < 0 && label !== 'Lệch') {
    return `Trừ ${label.charAt(0).toLowerCase() + label.slice(1)} ${fmtVnd(Math.abs(value))}`;
  }
  return `${label} ${fmtVnd(value)}`;
}

export function PhieuInOverlay({
  did,
  tenDuAn,
  lock,
  ds,
  nhatKy,
  remainingCount,
  getDecision,
  onClose,
}: PhieuInOverlayProps) {
  const { thuongHieu } = useAuthBrand();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const lastDecisionByGroup: Record<string, NhatKyDong> = {};
  nhatKy
    .slice()
    .reverse()
    .forEach((entry) => {
      if (entry.viec === 'quyet' && entry.g) {
        lastDecisionByGroup[entry.g] = entry;
      }
    });

  // Khi in, CSS ẩn toàn bộ #root. Đặt phiếu bên ngoài để in được cả cảnh báo nháp.
  return createPortal(
    <section id="phieu" aria-label="Phiếu tổng hợp xử lý phát hiện">
      <div className="khongin">
        <button type="button" className="nut" data-p="dong" onClick={onClose}>
          <X className="h-4 w-4" />
          Đóng
        </button>
        <button
          type="button"
          className="chinh"
          data-p="in"
          autoFocus
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          In hoặc lưu PDF
        </button>
      </div>

      <article>
        {remainingCount > 0 && (
          <p className="mb-3 break-after-avoid border-2 border-current p-2 text-center font-bold" role="status">
            Phiếu nháp — còn {remainingCount} phát hiện chưa quyết
          </p>
        )}
        {thuongHieu.ten_so || thuongHieu.ten_phong ? (
          <div className="mb-3 text-center text-[13.5px]">
            {thuongHieu.ten_so ? <div className="font-bold uppercase">{thuongHieu.ten_so}</div> : null}
            {thuongHieu.ten_phong ? <div>{thuongHieu.ten_phong}</div> : null}
          </div>
        ) : null}

        <h1>Phiếu tổng hợp xử lý phát hiện</h1>
        <p>
          <strong>Dự án:</strong> {tenDuAn}
        </p>
        <p>
          Mã hồ sơ: {did}. Lập {fmtGio(Date.now())}. Tài liệu làm việc nội bộ, không thay báo cáo
          thẩm tra.
        </p>

        <table className="s">
          <tbody>
            <tr>
              {SUMMARY_FIELDS.map(([key, label]) => (
                <td key={key}>
                  {label}
                  <br />
                  <b>{fmtVnd(lock[key] ?? 0)}</b>
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <table className="d">
          <colgroup>
            <col style={{ width: '38px' }} />
            <col />
            <col style={{ width: '128px' }} />
            <col style={{ width: '132px' }} />
          </colgroup>
          <thead>
            <tr>
              <th>TT</th>
              <th>Phát hiện</th>
              <th>Cách xử lý</th>
              <th>Người, giờ</th>
            </tr>
          </thead>
          <tbody>
            {ds.map((x, idx) => {
              const q = getDecision(x);
              const m = moTaNhom(x);
              const who = q && !q.cu ? q : lastDecisionByGroup[x.g] ?? null;
              return (
                <tr key={x.g}>
                  <td>{idx + 1}</td>
                  <td>
                    {x.ten}
                    <p>{m.c}</p>
                    {m.p ? (
                      <p>
                        {m.p
                          .map(formatCalculation)
                          .join('; ')}
                      </p>
                    ) : null}
                    {x.dong.length > 1 && x.rule !== 'R12' ? (
                      <p>
                        {x.dong
                          .map((f) => {
                            const clean = sachMsg(f.message);
                            return vietHoaDau(x.ruleDef.rutGonFn ? x.ruleDef.rutGonFn(clean) : clean);
                          })
                          .join('; ')}
                      </p>
                    ) : null}
                  </td>
                  <td>
                    {q ? tenTrangThaiQuyet(x, q) : 'Chưa quyết'}
                    {q && q.v === 'yk' && q.y ? <p>{q.y}</p> : null}
                  </td>
                  <td>
                    {who ? (
                      <>
                        {who.ai}
                        <p>{fmtGio(who.luc ?? Date.now())}</p>
                      </>
                    ) : q ? (
                      'Đã ghi nhận quyết định trên hệ thống'
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="ky">
          <p>Chuyên viên thẩm tra</p>
          <p>Người kiểm tra</p>
        </div>
      </article>
    </section>,
    document.body
  );
}
