import { useAuthBrand } from '@/context/AuthBrandContext';
import { FORMS_N8N, buildFormUrl } from '@/lib/forms-n8n';
import type { Finding, HoSoChiTiet } from '@/lib/schemas';
import { groupFindings, laNguon } from '@/lib/findings-logic';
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

// Workspace chỉ truyền hồ sơ đã ghi. Dùng nút điều hướng hiện có để giữ
// đúng thao tác mở mục, kể cả khi danh sách đang lọc hoặc ở chế độ di động.
function moMuc(index: number, title: string) {
  const filter = document.querySelector<HTMLSelectElement>('#c1 select[aria-label="Lọc nhóm phát hiện"]');
  if (filter?.value) {
    filter.value = '';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
  }
  requestAnimationFrame(() => {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('#c1 .nhom button[data-i]'));
    const target = buttons.find(b => b.querySelector('.dau0:not(.x)'))
      ?? buttons.find(b => Number(b.dataset.i) === index && b.textContent?.startsWith(title))
      ?? buttons.find(b => b.textContent?.startsWith(title));
    if (target) target.click();
    else document.getElementById('xemlai')?.click();
  });
}

export function ExportStatus({ hoSo, pending }: { hoSo?: HoSoChiTiet | null; pending: number }) {
  const { toi, thuongHieu } = useAuthBrand();
  const x = hoSo?.xuat;
  const state = trimStr(x?.trang_thai);
  const ghiChu = typeof x?.ghi_chu === 'string' ? trimStr(x.ghi_chu) : '';
  const rawFile = typeof x?.file === 'string' ? x.file : '';
  const file = rawFile.match(/^([^\[\]]+)\s*\[([\w-]{10,80})\]$/);
  const canXacNhan = /cần xác nhận|XAC_NHAN_XUAT_LAI/i.test(ghiChu);
  const aiCanhBao = /chưa đạt|lỗi|không đạt/i.test(ghiChu);
  const daKiem = /SW-KT[^\n]*\bOK\b|SW-KT.*đạt/i.test(ghiChu);
  const form = FORMS_N8N.find((f) => f.ma === 'WF-C1');

  const findings = hoSo?.findings ?? [];
  const groups = groupFindings(findings, findings, {});
  const blocked = groups.filter(group =>
    (laNguon(group) && kiemChuaQuyetNguon(group.dong)) ||
    group.dong.some(f => {
      const status = trimStr(f.status);
      return !status || status === 'Mới' || (Boolean(trimStr(f.y_kien_cv)) && status !== 'Ý kiến riêng');
    })
  );
  const first = blocked[0];
  const chuaQuyet = blocked.length > 0;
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
      {toi?.mau && <p>Hồ sơ mẫu chỉ dùng để xem thử.</p>}
      {pending > 0 && <p>Hãy ghi {pending} thay đổi đang chờ để cập nhật điều kiện xuất.</p>}
      {first ? (
        <div className="space-y-2">
          <p role="status">
            Chưa thể xuất phụ lục. Bản đã lưu còn {blocked.length} mục chưa quyết hoặc cần rà soát.
            {blocked.some(laNguon) && ' Hãy chọn đúng một bảng chi phí chính.'}
          </p>
          <button type="button" className="nut" onClick={() => moMuc(groups.indexOf(first), first.ten)}>
            Đến mục chưa quyết đầu tiên
          </button>
        </div>
      ) : !pending && !toi?.mau && hoSo ? (
        <p role="status">
          {dangXuat ? 'Đang xuất phụ lục…'
            : state === 'loi' ? 'Xuất phụ lục chưa thành công.'
            : coFileXong ? 'Đã xuất phụ lục chính thức theo quyết định đã ghi.'
            : state === 'xong' ? 'Đã xuất xong nhưng chưa có đường dẫn đến tệp.'
            : 'Đã ghi đủ quyết định. Hệ thống sẽ tính lại và tự xuất phụ lục.'}
        </p>
      ) : null}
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
      {canXacNhan ? (
        <p className="loi" role="alert">Đã có bản xuất trước. Kiểm tra bản đó và xác nhận trong biểu mẫu nếu cần xuất lại.</p>
      ) : state === 'loi' || (state === 'xong' && aiCanhBao) ? (
        <p className="loi" role="alert">
          {state === 'loi' ? 'Kiểm tra lại hồ sơ trước khi thử lại. Nếu lỗi lặp lại, hãy báo quản trị viên.'
            : 'Chưa xác nhận được chất lượng phụ lục. Hãy đối chiếu số liệu và nội dung trước khi sử dụng.'}
        </p>
      ) : state === 'xong' ? (
        <p>{daKiem ? 'Đã kiểm tra tự động.' : 'Chưa có kết luận kiểm tra tự động.'} Hãy đọc lại phụ lục trước khi sử dụng.</p>
      ) : null}
      {manual ? (
        <div>
          <p>Xuất lại sẽ tạo phiên bản mới trong thư mục kết quả.</p>
          <a
            className="nut inline-block"
            href={buildFormUrl(thuongHieu.n8n_url, form.webhookId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {state === 'loi' ? 'Thử lại' : 'Xuất lại'} qua biểu mẫu · {hoSo?.did}
          </a>
        </div>
      ) : null}
    </section>
  );
}
