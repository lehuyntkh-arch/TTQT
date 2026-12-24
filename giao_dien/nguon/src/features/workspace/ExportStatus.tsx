import { useAuthBrand } from '@/context/AuthBrandContext';
import { FORMS_N8N, buildFormUrl } from '@/lib/forms-n8n';
import type { HoSoChiTiet } from '@/lib/schemas';

export function ExportStatus({ hoSo, pending }: { hoSo?: HoSoChiTiet | null; pending: number }) {
  const { toi, thuongHieu } = useAuthBrand();
  const x = hoSo?.xuat;
  const state = x?.trang_thai;
  const file = x?.file?.match(/^([^\[\]]+)\s*\[([\w-]{10,80})\]$/);
  const ai = String(x?.ghi_chu || '').match(/SW-KT[\s\S]*/)?.[0];
  const form = FORMS_N8N.find(f => f.ma === 'WF-C1');
  const blocked = hoSo?.findings.some(f =>
    !f.status || f.status === 'Mới' ||
    (f.status === 'Ý kiến riêng' && (!f.y_kien_cv ||
      (f.rule_id === 'R15' ? !/193|254/.test(f.y_kien_cv) : f.y_kien_cv !== f.ai_da_ra))));
  const saved = !pending && !blocked;
  const current = saved && state === 'xong' && x?.dung_dau === true;
  const manual = saved && form && toi && toi.vai !== 'chi_xem' && !toi.mau &&
    /^https?:\/\//.test(thuongHieu.n8n_url) && (state === 'loi' || state === 'xong');
  return (
    <section className="mt-3 space-y-2 text-sm" aria-label="Xuất phụ lục">
      <p role="status">
        {pending ? 'Bản nháp chưa ghi. Ghi vào hệ thống để tính lại và tự xuất.'
          : toi?.mau ? 'Hồ sơ mẫu chỉ dùng để xem thử.'
          : blocked ? 'Đang chờ xử lý phát hiện hoặc rà soát ý kiến.'
          : state === 'dang_xuat' ? 'Đang xuất phụ lục…'
          : state === 'loi' ? 'Xuất chưa thành công.'
          : current ? 'Đã xuất theo quyết định đã ghi.'
          : state === 'xong' ? 'Đã có file. Chưa xác nhận khớp quyết định hiện tại.'
          : 'Đã ghi. Chờ hệ thống tính lại và tự xuất.'}
      </p>
      {file && <a className="block underline" href={`https://drive.google.com/file/d/${file[2]}/view`}
        target="_blank" rel="noopener noreferrer">{current ? 'Mở phụ lục' : 'Mở bản trước'} · {file[1]}</a>}
      {state === 'xong' && <p>{ai || 'Chưa có kết quả kiểm tra AI.'} Hãy kiểm tra nội dung trước khi sử dụng.</p>}
      {state === 'loi' && <p>{String(x?.ghi_chu || '')}</p>}
      {manual && <a className="nut inline-block" href={buildFormUrl(thuongHieu.n8n_url, form.webhookId)}
        target="_blank" rel="noopener noreferrer">{state === 'loi' ? 'Thử lại' : 'Xuất lại'} qua biểu mẫu · {hoSo?.did}</a>}
    </section>
  );
}
