import { useAuthBrand } from '@/context/AuthBrandContext';
import { FORMS_N8N, buildFormUrl } from '@/lib/forms-n8n';
import type { Finding, HoSoChiTiet } from '@/lib/schemas';
import { trimStr } from '@/lib/utils';

function tachPhienR09(id: string): string {
  const i = id.indexOf('|R09|bang-chi-phi|');
  if (i < 0) return '';
  const duoi = id.slice(i + '|R09|bang-chi-phi|'.length);
  const m = duoi.match(/^(v1-[a-z0-9-]+)\|.+$/i);
  return m ? m[1] : '';
}

function kiemChuaQuyetNguon(findings: Finding[]): boolean {
  const ds = findings.filter((f) => f.finding_id.includes('|R09|bang-chi-phi|'));
  if (!ds.length) return false;
  const phienSet = new Set(ds.map((f) => tachPhienR09(f.finding_id)).filter(Boolean));
  if (phienSet.size > 1) return true;
  if (phienSet.size === 1) {
    const p = [...phienSet][0];
    if (ds.some((f) => tachPhienR09(f.finding_id) !== p)) return true;
  }
  const cnCount = ds.filter((f) => trimStr(f.status) === 'Chấp nhận').length;
  return cnCount !== 1 || ds.some((f) => !['Chấp nhận', 'Bỏ qua'].includes(trimStr(f.status)));
}

export function ExportStatus({ hoSo, pending }: { hoSo?: HoSoChiTiet | null; pending: number }) {
  const { toi, thuongHieu } = useAuthBrand();
  const x = hoSo?.xuat;
  const state = trimStr(x?.trang_thai);
  const ghiChu = typeof x?.ghi_chu === 'string' ? trimStr(x.ghi_chu) : '';
  const rawFile = typeof x?.file === 'string' ? x.file : '';
  const file = rawFile.match(/^([^\[\]]+)\s*\[([\w-]{10,80})\]$/);
  const ai = ghiChu.match(/SW-KT[\s\S]*/)?.[0];
  const aiCanhBao = /chưa đạt|lỗi|cần xác nhận|XAC_NHAN_XUAT_LAI/i.test(ghiChu);
  const form = FORMS_N8N.find((f) => f.ma === 'WF-C1');

  const findings = hoSo?.findings ?? [];
  const chuaQuyet =
    findings.some((f) => {
      const st = trimStr(f.status);
      const y = trimStr(f.y_kien_cv);
      return !st || st === 'Mới' || (Boolean(y) && st !== 'Ý kiến riêng');
    }) || kiemChuaQuyetNguon(findings);

  const daGhiDu = !pending && !chuaQuyet;
  const coFileXong = state === 'xong' && Boolean(file);
  const dangXuat = state === 'dang_xuat' || state === 'dang_chay';
  const manual =
    daGhiDu &&
    form &&
    toi &&
    toi.vai !== 'chi_xem' &&
    !toi.mau &&
    /^https?:\/\//.test(thuongHieu.n8n_url) &&
    (state === 'loi' || state === 'xong');

  return (
    <section className="mt-3 space-y-2 text-sm" aria-label="Xuất phụ lục">
      <p role="status">
        {pending > 0
          ? 'Bản nháp có thay đổi chưa ghi vào hệ thống; trạng thái xuất bên dưới chưa tính cho bản nháp này.'
          : toi?.mau
            ? 'Hồ sơ mẫu chỉ dùng để xem thử.'
            : chuaQuyet
              ? 'Chưa đủ điều kiện tự xuất: còn phát hiện Mới, ý kiến chưa rà soát, hoặc chưa chọn đúng một nguồn bảng chi phí.'
              : dangXuat
                ? 'Đang xuất phụ lục…'
                : state === 'loi'
                  ? 'Xuất chưa thành công.'
                  : coFileXong
                    ? 'Đã xuất phụ lục chính thức theo quyết định đã ghi.'
                    : state === 'xong'
                      ? 'Hệ thống ghi nhận đã xuất xong nhưng chưa thấy đường dẫn file.'
                      : 'Đã ghi đủ điều kiện. Hệ thống sẽ tính lại và tự xuất phụ lục.'}
      </p>
      {file ? (
        <a
          className="block underline"
          href={`https://drive.google.com/file/d/${file[2]}/view`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {pending > 0 || chuaQuyet ? 'Mở bản xuất trước' : 'Mở phụ lục'} · {file[1]}
        </a>
      ) : null}
      {state === 'xong' ? (
        aiCanhBao ? (
          <p role="alert" className="loi">
            {ghiChu}
          </p>
        ) : (
          <p>{ai || 'Chưa có kết quả kiểm tra AI.'} Hãy kiểm tra nội dung trước khi sử dụng.</p>
        )
      ) : null}
      {state === 'loi' && ghiChu ? <p className="loi">{ghiChu}</p> : null}
      {manual ? (
        <a
          className="nut inline-block"
          href={buildFormUrl(thuongHieu.n8n_url, form.webhookId)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {state === 'loi' ? 'Thử lại' : 'Xuất lại'} qua biểu mẫu · {hoSo?.did}
        </a>
      ) : null}
    </section>
  );
}
