import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  ArrowUpDown,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  UserCheck,
  AlertTriangle,
  FileSpreadsheet,
  FolderOpen,
  Wallet,
  Scale,
} from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import {
  DanhSachHoSoRespSchema,
  DanhSachNguoiPhanCongSchema,
  type HoSoTomTat,
} from '@/lib/schemas';
import { FORMS_N8N, buildFormUrl } from '@/lib/forms-n8n';
import { fmtGio, fmtNgay, fmtVnd, homNay, khongDau, taiVe } from '@/lib/utils';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type FilterKey = 'tat' | 'toi' | 'do' | 'tre';

const moTaTacVu: Record<string, string> = {
  'WF-0': 'Đọc tài liệu mới và đối chiếu số liệu của hồ sơ.',
  'WF-U': 'Đọc tài liệu do chủ đầu tư nộp bổ sung.',
  'WF-B': 'Tính lại số liệu và xác định các mục cần xử lý.',
  'WF-R': 'Rà soát ý kiến chuyên viên bằng AI rồi đối chiếu lại.',
  'WF-E': 'Ghi nhận sự cố để quản trị viên xử lý.',
  'WF-E2': 'Cập nhật tiến độ xử lý hoặc đóng sự cố.',
  'WF-LT': 'Kiểm tra bản đã chốt và đưa hồ sơ vào lưu trữ.',
  'WF-X': 'Xóa dữ liệu của một hồ sơ hoặc một tài liệu đã chọn.',
};

const columnHelper = createColumnHelper<HoSoTomTat>();

function csvEscape(v: string | number | null | undefined): string {
  const t = String(v ?? '');
  if (/^[=+\-@\t]/.test(t) && Number.isNaN(Number(t))) {
    return `"'${t.replace(/"/g, '""')}"`;
  }
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function DashboardPage() {
  const { toi, thuongHieu } = useAuthBrand();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('tat');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [showFormsMenu, setShowFormsMenu] = useState(false);

  const [assignTarget, setAssignTarget] = useState<HoSoTomTat | null>(null);
  const [assignUser, setAssignUser] = useState('');
  const [assignDue, setAssignDue] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);

  const dossierQuery = useQuery({
    queryKey: ['ho-so'],
    queryFn: () => apiGet('ho-so', DanhSachHoSoRespSchema).then((r) => r.ho_so),
  });

  const usersQuery = useQuery({
    queryKey: ['ho-so-nguoi'],
    enabled: assignTarget !== null,
    queryFn: () => apiGet('ho-so/nguoi', DanhSachNguoiPhanCongSchema).then((r) => r.nguoi),
  });

  const handleRefresh = async () => {
    try {
      const data = await apiGet('ho-so?moi=1', DanhSachHoSoRespSchema);
      queryClient.setQueryData(['ho-so'], data.ho_so);
      notify('Đã cập nhật danh sách hồ sơ mới nhất.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Chưa tải lại được danh sách.');
    }
  };

  const today = homNay();
  const isViewer = toi?.vai === 'chi_xem';
  const isAdmin = toi?.vai === 'quan_tri';

  const isOverdue = (h: HoSoTomTat): boolean =>
    Boolean(h.phan_cong?.han && h.phan_cong.han < today && h.xong < h.tong);

  const rawList = dossierQuery.data ?? [];

  const filterPredicates: Record<FilterKey, { label: string; test: (h: HoSoTomTat) => boolean }> = {
    tat: { label: 'Tất cả', test: () => true },
    toi: { label: 'Của tôi', test: (h) => h.phan_cong?.ten === toi?.ten },
    do: { label: 'Còn phải quyết', test: (h) => h.xong < h.tong },
    tre: { label: 'Quá hạn', test: isOverdue },
  };

  const filteredData = useMemo(() => {
    const q = khongDau(search);
    return rawList
      .filter(filterPredicates[filter].test)
      .filter((h) => {
        if (!q) return true;
        return khongDau([h.ten, h.chu_dau_tu, h.dossier_id].join(' ')).includes(q);
      });
  }, [rawList, filter, search, toi?.ten, today]);

  const kpi = useMemo(() => {
    const totalPending = rawList.reduce((sum, h) => sum + (h.tong - h.xong), 0);
    const totalDone = rawList.reduce((sum, h) => sum + h.xong, 0);
    const totalHigh = rawList.reduce((sum, h) => sum + h.cao, 0);
    // Chỉ đối chiếu hồ sơ có cả hai số. Giá trị 0 vẫn là số liệu hợp lệ.
    let cdt = 0, verified = 0, compared = 0;
    for (const { so } of rawList) {
      if (so.cdt_total == null || so.verified_total == null) continue;
      cdt += so.cdt_total;
      verified += so.verified_total;
      compared++;
    }
    return { totalPending, totalDone, totalHigh, cdt, verified, compared, diff: verified - cdt };
  }, [rawList]);

  const barData = useMemo(
    () =>
      [...rawList]
        .sort((a, b) => (b.so.cdt_total ?? 0) - (a.so.cdt_total ?? 0))
        .slice(0, 8)
        .map((h) => ({
          name: h.dossier_id,
          tenDayDu: h.ten || h.dossier_id,
          deNghi: h.so.cdt_total == null ? null : Math.round(h.so.cdt_total / 1e6),
          thamTra: h.so.verified_total == null ? null : Math.round(h.so.verified_total / 1e6),
        })),
    [rawList]
  );

  const pieData = useMemo(
    () =>
      [
        { name: 'Đã quyết', value: kpi.totalDone, color: '#0b6b80' },
        { name: 'Chưa quyết', value: kpi.totalPending, color: '#e5a000' },
      ].filter((x) => x.value > 0),
    [kpi.totalDone, kpi.totalPending]
  );

  const openAssign = (h: HoSoTomTat) => {
    setAssignTarget(h);
    setAssignUser(h.phan_cong?.ten || (isAdmin ? '' : toi?.ten || ''));
    setAssignDue(h.phan_cong?.han || '');
    setAssignError('');
  };

  const submitAssign = async (traLai = false) => {
    if (!assignTarget || assignSaving || (!traLai && !assignUser)) return;
    if (traLai && !window.confirm('Trả hồ sơ về hàng chờ? Hồ sơ sẽ không còn người phụ trách. Hạn đã lưu và các quyết định được giữ nguyên.')) return;
    setAssignSaving(true);
    setAssignError('');
    try {
      await apiPost('ho-so/phan-cong', {
        id: assignTarget.dossier_id,
        ten: traLai ? '' : assignUser,
        han: traLai ? assignTarget.phan_cong?.han ?? '' : assignDue,
      });
      setAssignTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['ho-so'] });
      notify(traLai ? 'Đã trả hồ sơ về hàng chờ.' : 'Đã lưu phân công hồ sơ.');
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : 'Chưa lưu được phân công.');
    } finally {
      setAssignSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Mã hồ sơ',
      'Tên dự án',
      'Chủ đầu tư',
      'Nhóm',
      'Phụ trách',
      'Hạn',
      'Tổng phát hiện',
      'Đã quyết',
      'Mức cao chưa quyết',
      'Đề nghị quyết toán',
      'Sau thẩm tra',
      'Chênh lệch',
      'Xuất phụ lục',
    ];
    const rows = [header, ...rawList.map((h) => {
      const p = h.phan_cong;
      const a = h.so.cdt_total;
      const b = h.so.verified_total;
      return [
        h.dossier_id,
        h.ten,
        h.chu_dau_tu,
        h.nhom,
        p?.ho_ten ?? '',
        fmtNgay(p?.han),
        h.tong,
        h.xong,
        h.cao,
        a ?? '',
        b ?? '',
        a != null && b != null ? b - a : '',
        h.xuat?.trang_thai ?? '',
      ];
    })];
    const content = '\ufeff' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    taiVe(new Blob([content], { type: 'text/csv;charset=utf-8' }), `Tong_hop_ho_so_${today}.csv`);
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor((row) => row.ten || row.dossier_id, {
        id: 'du_an',
        header: 'Dự án / Hồ sơ',
        cell: (info) => {
          const h = info.row.original;
          const nhomText = h.nhom ? (/nhóm/i.test(h.nhom) ? h.nhom : `Nhóm ${h.nhom}`) : '';
          return (
            <div className="space-y-1">
              <a
                href={`#/ho-so/${encodeURIComponent(h.dossier_id)}`}
                className="font-semibold text-ink hover:text-[var(--xanh)] hover:underline underline-offset-4 block text-[15.5px]"
              >
                {h.ten || h.dossier_id}
              </a>
              <p className="mo text-[13px]">
                {[h.chu_dau_tu, nhomText, `mã ${h.dossier_id}`].filter(Boolean).join(', ')}
              </p>
              <p className="text-[13px] text-ink-muted">
                Đề nghị <span className="so font-medium text-ink">{fmtVnd(h.so.cdt_total) || '—'}</span>,
                sau thẩm tra{' '}
                <span className="so font-medium text-ink">{fmtVnd(h.so.verified_total) || '—'}</span> đồng
              </p>
              {h.cuoi ? (
                <p className="text-[12.5px] text-ink-muted">
                  {h.cuoi.ai} quyết lần cuối {fmtGio(h.cuoi.luc)}
                </p>
              ) : null}
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => (row.tong ? row.xong / row.tong : 0), {
        id: 'tien_do',
        header: 'Tiến độ phát hiện',
        cell: (info) => {
          const h = info.row.original;
          const remain = h.tong - h.xong;
          const pct = h.tong ? Math.round((h.xong / h.tong) * 100) : 0;
          const x = h.xuat?.trang_thai;
          return (
            <div className="min-w-[200px] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                <span>
                  {remain ? `Còn ${remain} trong ${h.tong} phát hiện` : `Đã quyết hết ${h.tong} phát hiện`}
                </span>
                <span className="so text-xs text-ink-muted">{pct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-[var(--xanh)] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {h.cao > 0 ? <Badge variant="danger">{h.cao} mức cao</Badge> : null}
                {h.cho_ghi > 0 ? (
                  <Badge variant="gold">{h.cho_ghi} dòng chờ ghi</Badge>
                ) : x === 'xong' ? (
                  <Badge variant="success">Đã xuất phụ lục</Badge>
                ) : x === 'dang_xuat' ? (
                  <Badge variant="default">Đang xuất phụ lục</Badge>
                ) : x === 'loi' ? (
                  <Badge variant="danger">Xuất phụ lục bị lỗi</Badge>
                ) : null}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.phan_cong?.han ?? '9999-12-31', {
        id: 'phan_cong',
        header: 'Phụ trách & Hạn',
        cell: (info) => {
          const h = info.row.original;
          const p = h.phan_cong;
          const tre = isOverdue(h);
          const canAssign =
            !isViewer && (isAdmin || !p?.ten || p.ten === toi?.ten);
          return (
            <div className="space-y-1 text-sm">
              <div>
                {p?.ho_ten ? (
                  <span>Phụ trách: {p.ho_ten}</span>
                ) : (
                  <span className="text-ink-muted">Chưa giao người phụ trách</span>
                )}
              </div>
              {p?.han ? (
                <div className={tre ? 'loi font-medium' : 'text-ink-muted'}>
                  hạn {fmtNgay(p.han)}
                  {tre ? ', đã quá hạn' : ''}
                </div>
              ) : null}
              {canAssign ? (
                <button
                  type="button"
                  className="link text-[13.5px]"
                  data-pc={h.dossier_id}
                  onClick={() => openAssign(h)}
                >
                  {isAdmin ? 'Phân công' : p?.ten ? 'Đổi hạn hoặc trả hồ sơ' : 'Nhận hồ sơ'}
                </button>
              ) : null}
            </div>
          );
        },
      }),
    ],
    [isAdmin, isViewer, today, toi?.ten]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const visibleForms = FORMS_N8N.filter((f) => !f.chiQuanTri || isAdmin);
  const hasN8n = Boolean(thuongHieu.n8n_url);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hồ sơ đang thẩm tra</h1>
          <p className="mo mt-1">
            Tổng quan số liệu quyết toán, tiến độ xử lý phát hiện và phân công chuyên viên.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="nut"
            onClick={() => setShowFormsMenu((v) => !v)}
          >
            <ExternalLink className="h-4 w-4" />
            Tác vụ hồ sơ
          </button>
          <button
            id="csv"
            type="button"
            className="nut"
            hidden={rawList.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" />
            Tải bảng tổng hợp
          </button>
          <button
            id="lai"
            type="button"
            className="nut"
            onClick={() => {
              void handleRefresh();
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Tải lại
          </button>
        </div>
      </div>

      {showFormsMenu ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Chọn tác vụ cần thực hiện</CardTitle>
            <CardDescription>
              {hasN8n
                ? 'Mỗi tác vụ mở một biểu mẫu trong thẻ mới.'
                : 'Hãy nhờ quản trị viên thiết lập kết nối trong mục Hệ thống để mở biểu mẫu.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleForms.map((f) => {
              const url = buildFormUrl(thuongHieu.n8n_url, f.webhookId);
              return hasN8n ? (
                <a
                  key={f.ma}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-2 rounded-lg border border-line bg-surface-subtle/50 p-3 text-sm transition-colors hover:border-[var(--xanh)] hover:bg-surface-subtle"
                >
                  <div>
                    <div className="font-semibold text-ink">
                      {f.ten}
                    </div>
                    <div className="text-xs text-ink-muted">{moTaTacVu[f.ma] ?? f.moTa}</div>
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
                  <div className="text-xs text-ink-muted">{moTaTacVu[f.ma] ?? f.moTa}</div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      {dossierQuery.isLoading ? (
        <Card className="p-10 text-center text-ink-muted">Đang lấy danh sách…</Card>
      ) : dossierQuery.isError ? (
        <Card className="p-8">
          <h2 className="text-lg font-semibold text-[var(--son)]">Chưa lấy được danh sách hồ sơ</h2>
          <p className="mo mt-1">
            {dossierQuery.error instanceof Error
              ? dossierQuery.error.message
              : 'Vui lòng thử tải lại.'}
          </p>
        </Card>
      ) : rawList.length === 0 ? (
        <Card className="p-8">
          <h2 className="text-lg font-semibold">Chưa có hồ sơ nào</h2>
          <p className="mo mt-1">
            Hồ sơ hiện ở đây sau khi hệ thống đọc tài liệu và đối chiếu số liệu.
          </p>
        </Card>
      ) : (
        <>
          {/* 4 thẻ KPI điều hành */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Hồ sơ</span>
                <FolderOpen className="h-4 w-4 text-brand" />
              </div>
              <div className="so mt-2 text-2xl font-bold">{rawList.length}</div>
              <div className="mt-0.5 text-xs text-ink-muted">
                {rawList.filter(isOverdue).length > 0
                  ? `${rawList.filter(isOverdue).length} hồ sơ quá hạn`
                  : 'Đúng tiến độ'}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Phát hiện chưa quyết</span>
                <AlertTriangle className="h-4 w-4 text-[var(--son)]" />
              </div>
              <div className="so mt-2 text-2xl font-bold">{kpi.totalPending}</div>
              <div className="mt-0.5 text-xs text-ink-muted">
                {kpi.totalHigh > 0 ? `${kpi.totalHigh} phát hiện mức cao` : 'Không có mức cao'}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Chủ đầu tư đề nghị</span>
                <Wallet className="h-4 w-4 text-brand" />
              </div>
              <div className="so mt-2 text-xl font-bold">{kpi.compared ? fmtVnd(kpi.cdt) : '—'}</div>
              <div className="mt-0.5 text-xs text-ink-muted">đồng · {kpi.compared}/{rawList.length} hồ sơ đủ hai số liệu</div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Sau thẩm tra</span>
                <Scale className="h-4 w-4 text-[var(--xanh)]" />
              </div>
              <div className="so mt-2 text-xl font-bold">{kpi.compared ? fmtVnd(kpi.verified) : '—'}</div>
              <div className="so mt-0.5 text-xs font-medium text-ink-muted">
                {!kpi.compared ? 'Chưa đủ số liệu để so sánh' : kpi.diff
                  ? `${kpi.diff > 0 ? 'tăng' : 'giảm'} ${fmtVnd(Math.abs(kpi.diff))} đồng`
                  : 'bằng đề nghị'}
              </div>
            </Card>
          </div>

          {/* Biểu đồ Recharts */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">So sánh đề nghị CĐT và sau thẩm tra</CardTitle>
                <CardDescription>Đơn vị: triệu đồng (tối đa 8 hồ sơ giá trị lớn nhất)</CardDescription>
              </CardHeader>
              <CardContent className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} width={56} />
                    <Tooltip
                      filterNull={false}
                      formatter={(value, name) => [value == null ? '—' : `${fmtVnd(Number(value))} triệu đồng`, name]}
                      labelFormatter={(label) => {
                        const hit = barData.find((x) => x.name === String(label));
                        return hit ? hit.tenDayDu : String(label);
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="deNghi" name="Đề nghị CĐT" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="thamTra"
                      name="Sau thẩm tra"
                      fill={thuongHieu.mau || '#0b4a58'}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Tỷ lệ xử lý phát hiện</CardTitle>
                <CardDescription>
                  Tổng {kpi.totalDone + kpi.totalPending} phát hiện
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[240px]">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [`${Number(v)} phát hiện`, '']} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                    Chưa có phát hiện.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Thanh tìm kiếm & lọc */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative flex-1 min-w-[230px]">
              <span className="an">Tìm hồ sơ</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="tim"
                type="search"
                className="flex min-h-[42px] w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[15px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xanh)]"
                placeholder="Tìm theo tên, chủ đầu tư, mã"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1" role="group" aria-label="Lọc hồ sơ">
              {(Object.keys(filterPredicates) as FilterKey[]).map((key) => {
                const count = rawList.filter(filterPredicates[key].test).length;
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    data-loc={key}
                    aria-pressed={active}
                    onClick={() => setFilter(key)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-brand text-white'
                        : 'text-ink hover:bg-surface-subtle'
                    }`}
                  >
                    {filterPredicates[key].label}{' '}
                    <b className={active ? 'text-white/90' : 'text-ink-muted'}>{count}</b>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bảng hồ sơ TanStack Table (giữ class .so-ho cho tương thích selector cũ) */}
          <Card className="overflow-hidden border-t-4 border-t-brand-hover">
            <div className="so-ho overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-line bg-surface-subtle/70 text-xs uppercase tracking-wide text-ink-muted">
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id}>
                      {hg.headers.map((header) => (
                        <th key={header.id} className="px-4 py-3 font-semibold">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 hover:text-ink"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowUpDown className="h-3.5 w-3.5" />
                          </button>
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td colSpan={columns.length} className="px-6 py-10 text-center text-ink-muted">
                        Không có hồ sơ nào khớp.
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-line last:border-b-0 hover:bg-surface-subtle/40 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-4 py-4 align-top">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Bấm vào tên dự án để mở bàn làm việc 3 cột kèm bản nháp phụ lục Excel.
          </p>
        </>
      )}

      {/* Modal phân công người phụ trách (#fpc) */}
      <Dialog
        open={assignTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-brand" />
              Người phụ trách
            </DialogTitle>
            <DialogDescription>
              {assignTarget?.ten || assignTarget?.dossier_id}
            </DialogDescription>
          </DialogHeader>
          <form
            id="fpc"
            onSubmit={(e) => {
              e.preventDefault();
              void submitAssign();
            }}
            className="grid gap-4"
          >
            <label className="o">
              Giao cho
              <select
                name="ten"
                disabled={!isAdmin || assignSaving}
                value={assignUser}
                onChange={(e) => setAssignUser(e.target.value)}
              >
                <option value="" disabled>Chọn người phụ trách</option>
                {assignUser && !usersQuery.data?.some(u => u.ten === assignUser) && (
                  <option value={assignUser}>{assignTarget?.phan_cong?.ho_ten || toi?.ho_ten || assignUser}</option>
                )}
                {(usersQuery.data ?? []).map((u) => (
                  <option key={u.ten} value={u.ten}>
                    {u.ho_ten}
                  </option>
                ))}
              </select>
            </label>
            <label className="o">
              Hạn xong (có thể để trống)
              <input
                type="date"
                name="han"
                value={assignDue}
                onChange={(e) => setAssignDue(e.target.value)}
              />
            </label>
            {assignError && <p className="loi" role="alert">{assignError}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              {assignTarget?.phan_cong?.ten && (
                <button type="button" className="nut mr-auto" disabled={assignSaving} onClick={() => void submitAssign(true)}>
                  Trả về hàng chờ
                </button>
              )}
              <button
                type="button"
                className="nut"
                data-dong=""
                onClick={() => setAssignTarget(null)}
              >
                Không đổi
              </button>
              <button type="submit" className="chinh" disabled={assignSaving || !assignUser}>
                {assignSaving ? 'Đang lưu…' : assignUser && assignUser === assignTarget?.phan_cong?.ten ? 'Lưu hạn' : 'Lưu phân công'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
