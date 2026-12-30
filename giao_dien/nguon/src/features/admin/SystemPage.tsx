import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Link2,
  RefreshCw,
  ScrollText,
  Search,
} from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import {
  DanhSachHoSoRespSchema,
  KetNoiRespSchema,
  NhatKyRespSchema,
  TinhTrangRespSchema,
} from '@/lib/schemas';
import { FORMS_N8N, buildFormUrl } from '@/lib/forms-n8n';
import { fmtGio, fmtNgay, khongDau } from '@/lib/utils';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DeXuatPanel } from './DeXuatPanel';

function fmtGb(bytes: number): string {
  return `${(bytes / 1073741824).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} GB`;
}

export function SystemPage() {
  const { toi, thuongHieu, refreshThuongHieu } = useAuthBrand();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [n8nInput, setN8nInput] = useState('');
  const [n8nSaving, setN8nSaving] = useState(false);
  const [n8nError, setN8nError] = useState('');
  const [errSearch, setErrSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');

  const ketNoiQuery = useQuery({
    queryKey: ['quan-tri-ket-noi'],
    queryFn: () => apiGet('quan-tri/ket-noi', KetNoiRespSchema),
  });

  const statusQuery = useQuery({
    queryKey: ['quan-tri-tinh-trang'],
    queryFn: () => apiGet('quan-tri/tinh-trang', TinhTrangRespSchema),
  });

  const logsQuery = useQuery({
    queryKey: ['quan-tri-nhat-ky'],
    queryFn: () => apiGet('nhat-ky', NhatKyRespSchema).then((r) => r.dong),
  });

  useEffect(() => {
    if (ketNoiQuery.data) {
      setN8nInput(ketNoiQuery.data.n8n);
    }
  }, [ketNoiQuery.data]);

  const handleSaveConnection = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setN8nError('');
    setN8nSaving(true);
    try {
      const r = await apiPost('quan-tri/ket-noi', { n8n: n8nInput }, KetNoiRespSchema);
      setN8nInput(r.n8n);
      await refreshThuongHieu();
      if (!r.n8n) {
        notify('Đã quay về hồ sơ mẫu.');
        await queryClient.invalidateQueries({ queryKey: ['quan-tri-tinh-trang'] });
        return;
      }
      await apiPost('quan-tri/thu', {});
      await queryClient.invalidateQueries({ queryKey: ['quan-tri-tinh-trang'] });
      notify('Kết nối tốt. Mở mục Hồ sơ để bắt đầu.');
    } catch (err) {
      setN8nError(err instanceof Error ? err.message : 'Chưa kết nối được n8n.');
    } finally {
      setN8nSaving(false);
    }
  };

  const k = statusQuery.data;
  const vanHanh = k?.van_hanh ?? null;
  const diskLow = Boolean(k?.dia && k.dia.trong < 2147483648);
  const diskUsedPct =
    k?.dia && k.dia.tong > 0
      ? Math.round(((k.dia.tong - k.dia.trong) / k.dia.tong) * 100)
      : 0;

  const filteredErrors = useMemo(() => {
    const q = khongDau(errSearch);
    const list = vanHanh?.ds_loi ?? [];
    if (!q) return list;
    return list.filter((l) =>
      khongDau([tenTacVu(l.workflow), l.workflow, l.node, l.dossier_id, l.thong_diep].join(' ')).includes(q)
    );
  }, [vanHanh?.ds_loi, errSearch]);

  const filteredLogs = useMemo(() => {
    const q = khongDau(logSearch);
    const list = logsQuery.data ?? [];
    if (!q) return list.slice(0, 80);
    return list
      .filter((d) =>
        khongDau([d.viec, d.ai, d.did, d.tieu_de, d.sang, d.y].join(' ')).includes(q)
      )
      .slice(0, 80);
  }, [logsQuery.data, logSearch]);

  const effectiveN8nUrl = thuongHieu.n8n_url || (k?.n8n ?? '');
  const hasN8n = Boolean(effectiveN8nUrl && /^https?:\/\//.test(effectiveN8nUrl));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hệ thống</h1>
          <p className="mo mt-1">
            Theo dõi sự cố, quản lý hạn mức, thiết lập kết nối và xem nhật ký hệ thống.
          </p>
        </div>
        <button
          type="button"
          className="nut"
          onClick={() => {
            void queryClient.invalidateQueries({ queryKey: ['quan-tri-tinh-trang'] });
            void queryClient.invalidateQueries({ queryKey: ['quan-tri-nhat-ky'] });
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Kiểm tra lại
        </button>
      </div>

      <DeXuatPanel />
      <HanMucGemini />
      {/* Tình trạng (#tt và .tinhtrang giữ nguyên cho kiểm thử trình duyệt) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-brand" />
            Tình trạng
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div id="tt">
            {statusQuery.isLoading ? (
              <p className="mo">Đang kiểm…</p>
            ) : statusQuery.isError ? (
              <p className="loi" role="alert">
                {statusQuery.error instanceof Error && statusQuery.error.message
                  ? statusQuery.error.message
                  : 'Không đọc được tình trạng hệ thống.'}
              </p>
            ) : k ? (
              <div className="space-y-4">
                <dl className="tinhtrang">
                  <div>
                    <dt>Phiên bản</dt>
                    <dd>
                      {k.ban}
                      {k.ban_moi ? (
                        <>
                          , <b>có bản {k.ban_moi}</b>. Chạy lại lệnh cài để cập nhật
                        </>
                      ) : null}
                    </dd>
                  </div>
                  <div>
                    <dt>n8n</dt>
                    <dd className={k.loi_n8n ? 'loi' : ''}>
                      {!k.n8n
                        ? 'Chưa nối, đang dùng hồ sơ mẫu'
                        : k.loi_n8n
                          ? k.loi_n8n
                          : 'Đang nối tốt'}
                    </dd>
                  </div>
                  <div>
                    <dt>Lỗi vận hành đang mở</dt>
                    <dd className={vanHanh && vanHanh.so_loi_mo > 0 ? 'loi' : ''}>
                      {vanHanh ? String(vanHanh.so_loi_mo) : 'Chưa có dữ liệu'}
                    </dd>
                  </div>
                  <div>
                    <dt>Bản lưu hằng ngày</dt>
                    <dd className={k.chup ? '' : 'loi'}>
                      {k.chup ? `Mới nhất ${fmtNgay(k.chup)}` : 'Chưa có'}
                    </dd>
                  </div>
                  <div>
                    <dt>Ổ đĩa</dt>
                    <dd className={diskLow ? 'loi' : ''}>
                      {k.dia
                        ? `Còn trống ${fmtGb(k.dia.trong)} trong ${fmtGb(k.dia.tong)}`
                        : 'Không đọc được'}
                    </dd>
                    {k.dia ? (
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-line">
                        <div
                          className={`h-full rounded-full ${
                            diskLow ? 'bg-[var(--son)]' : 'bg-[var(--xanh)]'
                          }`}
                          style={{ width: `${diskUsedPct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <dt>Người dùng</dt>
                    <dd>{k.nguoi}</dd>
                  </div>
                </dl>

                {toi?.mau ? (
                  <p className="rounded-lg border border-line bg-surface-subtle p-3 text-xs text-ink-muted flex items-center gap-2">
                    <HardDrive className="h-4 w-4 shrink-0" />
                    Bạn đang xem hồ sơ mẫu. Thiết lập kết nối bên dưới để xem sự cố thực tế.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Bảng lỗi vận hành Loi_Van_Hanh */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-[var(--son)]" />
              Lỗi vận hành
            </CardTitle>
            <CardDescription>
              {vanHanh
                ? `Hiện có ${vanHanh.so_loi_mo} lỗi đang mở.`
                : 'Kết nối n8n để tải danh sách lỗi.'}
            </CardDescription>
          </div>
          {vanHanh && vanHanh.ds_loi.length > 0 ? (
            <label className="relative min-w-[220px]">
              <span className="an">Tìm lỗi vận hành</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                placeholder="Tìm tác vụ, bước xử lý, hồ sơ…"
                className="flex min-h-[38px] w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm"
                value={errSearch}
                onChange={(e) => setErrSearch(e.target.value)}
              />
            </label>
          ) : null}
        </CardHeader>
        <CardContent>
          {!vanHanh ? (
            <p className="mo">Chưa nhận được danh sách lỗi từ hệ thống.</p>
          ) : filteredErrors.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[var(--xanh-la)]">
              <CheckCircle2 className="h-4 w-4" />
              Không có lỗi vận hành đang mở khớp bộ lọc.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-surface-subtle text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5">Tác vụ</th>
                    <th className="px-3 py-2.5">Hồ sơ</th>
                    <th className="px-3 py-2.5">Lần gần nhất</th>
                    <th className="px-3 py-2.5">Số lần</th>
                    <th className="px-3 py-2.5">Thông điệp</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredErrors.map((l, idx) => (
                    <tr key={idx} className="border-t border-line align-top">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold">
                          {tenTacVu(l.workflow)}
                        </div>
                        {(l.workflow || l.node) && (
                          <details className="text-xs text-ink-muted">
                            <summary className="cursor-pointer">Chi tiết kỹ thuật</summary>
                            {[l.workflow, l.node].filter(Boolean).join(' · ')}
                          </details>
                        )}
                        {l.muc_do ? (
                          <Badge variant="danger" className="mt-1">
                            {l.muc_do}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {l.dossier_id && l.dossier_id !== 'CHUNG' ? (
                          <a className="link underline" href={`#/ho-so/${encodeURIComponent(l.dossier_id)}`}>
                            {l.dossier_id}
                          </a>
                        ) : 'Chung'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {Number.isFinite(Date.parse(l.lan_cuoi)) ? fmtGio(Date.parse(l.lan_cuoi)) : l.lan_cuoi || '—'}
                      </td>
                      <td className="px-3 py-2.5 so">{l.so_lan}</td>
                      <td className="px-3 py-2.5 text-xs text-ink-muted break-words max-w-[420px]">
                        {l.thong_diep}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Kết nối n8n & Tải WF-W */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Link2 className="h-5 w-5 text-brand" />
            Kết nối dữ liệu hồ sơ
          </CardTitle>
          <CardDescription>
            Giao diện đọc và ghi hồ sơ qua cổng kết nối. Thông tin đăng nhập Google vẫn nằm trong n8n.
          </CardDescription>
          <details className="text-sm text-ink-muted">
            <summary className="cursor-pointer">Chi tiết kỹ thuật cho quản trị viên</summary>
            Cổng kết nối WF-W_Giao_Dien đọc và ghi bảng TTQT_BoNho. Quy trình WF-E ghi sự cố vào Loi_Van_Hanh.
          </details>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            <li className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-line bg-surface-subtle/40 p-4">
              <div className="space-y-1">
                <div className="font-semibold">1. Tải tệp kết nối dành riêng cho máy chủ này</div>
                <p className="mo text-xs">
                  Mỗi máy chủ giao diện có khóa riêng, nên luôn dùng đúng file tải ở đây.
                </p>
              </div>
              <a
                className="nut no-underline text-ink"
                href="/api/quan-tri/wf-w"
                download="WF-W_Giao_Dien.json"
              >
                <Download className="h-4 w-4" />
                Tải tệp kết nối
              </a>
            </li>

            <li className="rounded-lg border border-line bg-surface-subtle/40 p-4">
              <div className="font-semibold">2. Nhập tệp vào n8n và kích hoạt</div>
              <p className="mo mt-1 text-xs">
                Trên n8n: tạo workflow trống → dấu ba chấm → Import from File. Kiểm các node Google
                đã chọn <b>GSheets_TTQT</b> và <b>GDrive_TTQT</b>, rồi bấm Publish.
              </p>
            </li>

            <li className="rounded-lg border border-line bg-surface-subtle/40 p-4">
              <div className="font-semibold mb-2">3. Ghi địa chỉ n8n</div>
              <form
                id="fn"
                onSubmit={(e) => {
                  void handleSaveConnection(e);
                }}
                className="space-y-2"
              >
                <div className="flex flex-wrap items-end gap-3">
                  <label className="o flex-1 min-w-[240px]">
                    Địa chỉ
                    <input
                      name="n8n"
                      type="url"
                      inputMode="url"
                      placeholder="https://n8n.tenmien.vn"
                      value={n8nInput}
                      onChange={(e) => setN8nInput(e.target.value)}
                    />
                  </label>
                  <button type="submit" className="chinh" disabled={n8nSaving}>
                    {n8nSaving ? 'Đang kiểm…' : 'Lưu và kiểm tra'}
                  </button>
                </div>
                {n8nError && <p className="loi" role="alert">{n8nError}</p>}
                <p className="mo text-xs">Để trống địa chỉ thì trang quay về hồ sơ mẫu.</p>
              </form>
            </li>
          </ol>
        </CardContent>
      </Card>

      {/* Liên kết nhanh toàn bộ Form n8n cho Quản trị */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Mở nhanh tác vụ</CardTitle>
          <CardDescription>
            {hasN8n
              ? `Đang dùng máy chủ n8n: ${effectiveN8nUrl}`
              : 'Nhập địa chỉ n8n phía trên để kích hoạt nút mở nhanh.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {FORMS_N8N.map((f) => {
            const url = buildFormUrl(effectiveN8nUrl, f.webhookId);
            return hasN8n ? (
              <a
                key={f.ma}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-2 rounded-lg border border-line bg-surface-subtle/50 p-3 text-sm transition-colors hover:border-[var(--xanh)] hover:bg-surface-subtle"
              >
                <div>
                  <div className="font-semibold">
                    {f.ten}
                  </div>
                  <div className="text-xs text-ink-muted">Mã quy trình · {f.ma}</div>
                </div>
                <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
              </a>
            ) : (
              <div
                key={f.ma}
                className="rounded-lg border border-dashed border-line p-3 text-sm opacity-60"
              >
                <div className="font-semibold">
                  {f.ten}
                </div>
                <div className="text-xs text-ink-muted">Mã quy trình · {f.ma}</div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Nhật ký hệ thống chung */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ScrollText className="h-5 w-5 text-brand" />
              Nhật ký hoạt động gần đây
            </CardTitle>
            <CardDescription>Hiển thị tối đa 80 trong 300 sự kiện mới nhất.</CardDescription>
          </div>
          <label className="relative min-w-[220px]">
            <span className="an">Lọc nhật ký</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              placeholder="Lọc người, hồ sơ, thao tác…"
              className="flex min-h-[38px] w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
            />
          </label>
        </CardHeader>
        <CardContent>
          {logsQuery.isLoading ? (
            <p className="mo">Đang tải nhật ký…</p>
          ) : filteredLogs.length === 0 ? (
            <p className="mo">Chưa có sự kiện nào khớp.</p>
          ) : (
            <div className="max-h-[380px] overflow-auto rounded-lg border border-line">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="sticky top-0 bg-surface-subtle text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">Thời gian</th>
                    <th className="px-3 py-2">Người thực hiện</th>
                    <th className="px-3 py-2">Nội dung</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((d, idx) => (
                    <tr key={idx} className="border-t border-line align-top">
                      <td className="px-3 py-2 whitespace-nowrap text-ink-muted">
                        {fmtGio(d.luc)}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium">{d.ai}</td>
                      <td className="px-3 py-2">
                        <span className="font-medium">{d.tieu_de || d.viec}</span>
                        {d.did ? <span className="ml-1.5 text-ink-muted">({d.did})</span> : null}
                        {d.sang ? <span className="ml-1.5">→ {d.sang}</span> : null}
                        {d.so !== undefined ? <span className="ml-1.5">({d.so} dòng)</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


function tenTacVu(workflow: string) {
  const ma = workflow.split(/[_\s]/)[0];
  if (ma === 'WF-W') return 'Kết nối dữ liệu hồ sơ';
  return FORMS_N8N.find(f => f.ma === ma)?.ten ?? 'Xử lý hồ sơ';
}

type Muc = { did: string; lan: number; tran: number; dung: number };

function HanMucGemini() {
  const dossiers = useQuery({
    queryKey: ['ho-so'],
    queryFn: () => apiGet('ho-so', DanhSachHoSoRespSchema).then(r => r.ho_so),
  });
  const [id, setId] = useState('');
  const [limit, setLimit] = useState('');
  const [cur, setCur] = useState<Muc | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const value = Number(limit);
  const invalid = !/^\d+$/.test(limit) || !Number.isSafeInteger(value)
    ? 'Nhập số lượt nguyên không âm.'
    : cur && value > 0 && value < cur.dung
      ? 'Trần phải ít nhất bằng số lượt đã cấp. Nhập 0 nếu muốn dừng cấp thêm.'
      : '';

  function clearFeedback() {
    setMsg('');
    setError('');
  }

  async function run(save: boolean) {
    if (busy || (save && (!cur || invalid))) return;
    setBusy(true);
    clearFeedback();
    try {
      const r = save && cur
        ? await apiPost<Muc>('quan-tri/han-muc', { did: cur.did, lan: cur.lan, tran: value })
        : await apiGet<Muc>('quan-tri/han-muc?id=' + encodeURIComponent(id.trim()));
      setCur(r);
      setLimit(String(r.tran));
      if (save) setMsg(`Đã lưu trần cho ${r.did}.`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Chưa cập nhật được hạn mức. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hạn mức Gemini trả phí</CardTitle>
        <CardDescription>
          Hệ thống ưu tiên lượt miễn phí. Trần là tổng số lượt trả phí cho lần xử lý hồ sơ hiện tại,
          gồm cả lượt đã cấp và lượt gọi bị lỗi. Khi chạm trần hoặc đặt trần bằng 0, hệ thống dừng cấp
          thêm lượt trả phí. Các lượt miễn phí vẫn dùng được nếu còn hạn mức.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="o">Mã hồ sơ
            <input list="goi-y-ho-so" placeholder="Chọn hoặc nhập mã" value={id} disabled={busy}
              onChange={e => { setId(e.target.value); setCur(null); clearFeedback(); }} />
          </label>
          <datalist id="goi-y-ho-so">
            {dossiers.data?.map(h => <option key={h.dossier_id} value={h.dossier_id}>{h.ten}</option>)}
          </datalist>
          <button className="nut" disabled={busy || !id.trim()} onClick={() => void run(false)}>
            Xem hạn mức
          </button>
        </div>
        {dossiers.isError && <p className="loi" role="alert">Chưa tải được danh sách. Bạn vẫn có thể nhập mã hồ sơ.</p>}
        {cur && (
          <>
            <p>Lần {cur.lan} · Đã cấp {cur.dung} lượt · Trần {cur.tran} · Còn {Math.max(0, cur.tran - cur.dung)} lượt trả phí</p>
            <div className="flex flex-wrap items-center gap-3">
              <label>Trần mới <input className="w-24 rounded border p-2" type="number" min="0" step="1"
                disabled={busy} value={limit} onChange={e => { setLimit(e.target.value); clearFeedback(); }} /></label>
              <button className="nut" disabled={busy || !!invalid || value === cur.tran} onClick={() => {
                const action = value ? `Đặt trần ${value} lượt trả phí` : 'Dừng cấp thêm lượt trả phí';
                if (window.confirm(`${action} cho ${cur.did}, lần xử lý ${cur.lan}?`)) void run(true);
              }}>Lưu trần</button>
            </div>
            {invalid && <p className="loi" role="alert">{invalid}</p>}
          </>
        )}
        {error && <p className="loi" role="alert">{error}</p>}
        {msg && <p role="status">{msg}</p>}
      </CardContent>
    </Card>
  );
}
