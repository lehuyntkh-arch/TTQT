import { useMemo, useState, type KeyboardEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ApiError, apiGet, apiPost } from '@/lib/api';
import {
  DsDeXuatRespSchema,
  QuyetDeXuatRespSchema,
  type DeXuatItem,
} from '@/lib/schemas';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type FilterStatus = 'cho_duyet' | 'da_duyet' | 'da_tu_choi' | 'da_mo_pr' | 'tat_ca';

interface DraftState {
  mode: 'sua' | 'tu_choi';
  quyTacMoi: string;
  lyDo: string;
}

interface ParsedEvidence {
  nhomQuyTac: string;
  tomTat: string;
}

function parseEvidence(raw: string): ParsedEvidence {
  if (!raw) return { nhomQuyTac: '', tomTat: '' };
  try {
    const j = JSON.parse(raw) as { nhom_quy_tac?: unknown; tom_tat?: unknown };
    return {
      nhomQuyTac: typeof j.nhom_quy_tac === 'string' ? j.nhom_quy_tac : '',
      tomTat: typeof j.tom_tat === 'string' ? j.tom_tat : raw,
    };
  } catch {
    return { nhomQuyTac: '', tomTat: raw };
  }
}

const STATUS_META: Record<string, { label: string; variant: 'gold' | 'success' | 'danger' | 'default' | 'brand' }> = {
  cho_duyet: { label: 'Chờ duyệt', variant: 'gold' },
  da_duyet: { label: 'Đã duyệt', variant: 'success' },
  da_tu_choi: { label: 'Đã từ chối', variant: 'danger' },
  da_mo_pr: { label: 'Đã mở PR', variant: 'brand' },
  da_ap_dung: { label: 'Đã áp dụng', variant: 'success' },
};

export function DeXuatPanel() {
  const { toi } = useAuthBrand();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<FilterStatus>('cho_duyet');
  const [forceRefresh, setForceRefresh] = useState(false);
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [rowAlerts, setRowAlerts] = useState<Record<string, { type: 'conflict' | 'error'; text: string }>>({});

  const isAdmin = toi?.vai === 'quan_tri';

  const query = useQuery({
    queryKey: ['quan-tri-de-xuat', filter, forceRefresh],
    enabled: Boolean(isAdmin),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (filter !== 'tat_ca') qs.set('trang_thai', filter);
      if (forceRefresh) qs.set('moi', '1');
      const path = qs.toString() ? `quan-tri/de-xuat?${qs.toString()}` : 'quan-tri/de-xuat';
      const data = await apiGet(path, DsDeXuatRespSchema);
      if (forceRefresh) setForceRefresh(false);
      return data;
    },
  });

  const ds = query.data?.de_xuat ?? [];
  const dem = query.data?.dem ?? { cho_duyet: 0, da_duyet: 0, da_tu_choi: 0, da_mo_pr: 0, da_ap_dung: 0 };

  const { nhomQuyTac, nhomLoiThucThi } = useMemo(() => {
    const qt: DeXuatItem[] = [];
    const ltt: DeXuatItem[] = [];
    for (const item of ds) {
      if (item.nhom_de_xuat === 'loi_thuc_thi') ltt.push(item);
      else qt.push(item);
    }
    return { nhomQuyTac: qt, nhomLoiThucThi: ltt };
  }, [ds]);

  if (!isAdmin) return null;

  const openDraft = (item: DeXuatItem, mode: 'sua' | 'tu_choi') => {
    setRowAlerts((prev) => {
      if (!prev[item.de_xuat_id]) return prev;
      const next = { ...prev };
      delete next[item.de_xuat_id];
      return next;
    });
    setDrafts((prev) => {
      const existing = prev[item.de_xuat_id];
      if (existing && existing.mode === mode) return prev;
      return {
        ...prev,
        [item.de_xuat_id]: {
          mode,
          quyTacMoi: existing?.quyTacMoi ?? item.quy_tac_moi,
          lyDo: existing?.lyDo ?? '',
        },
      };
    });
  };

  const closeDraft = (id: string) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const submitDecision = async (
    item: DeXuatItem,
    quyetDinh: 'duyet' | 'tu_choi',
    opts?: { quyTacMoiSua?: string; lyDo?: string }
  ) => {
    const id = item.de_xuat_id;
    if (busyIds[id]) return;

    const quyTacSua = opts?.quyTacMoiSua?.trim();
    if (quyetDinh === 'duyet' && opts?.quyTacMoiSua !== undefined && !quyTacSua) {
      setRowAlerts((prev) => ({
        ...prev,
        [id]: { type: 'error', text: 'Nội dung quy tắc mới không được để trống.' },
      }));
      return;
    }

    setBusyIds((prev) => ({ ...prev, [id]: true }));
    setRowAlerts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      await apiPost(
        'quan-tri/de-xuat/quyet',
        {
          de_xuat_id: id,
          quyet_dinh: quyetDinh,
          ...(quyTacSua ? { quy_tac_moi_sua: quyTacSua } : {}),
          ...(opts?.lyDo?.trim() ? { ly_do: opts.lyDo.trim() } : {}),
        },
        QuyetDeXuatRespSchema
      );
      closeDraft(id);
      notify(
        quyetDinh === 'duyet'
          ? 'Đã duyệt đề xuất cải tiến.'
          : 'Đã từ chối đề xuất và lưu dấu nhận diện để không gợi ý lại.'
      );
      setForceRefresh(true);
      await queryClient.invalidateQueries({ queryKey: ['quan-tri-de-xuat'] });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setRowAlerts((prev) => ({
          ...prev,
          [id]: {
            type: 'conflict',
            text: err.message || 'Đề xuất này đã được quản trị khác quyết định trước đó. Danh sách vừa được tải lại.',
          },
        }));
        setForceRefresh(true);
        await queryClient.invalidateQueries({ queryKey: ['quan-tri-de-xuat'] });
      } else {
        setRowAlerts((prev) => ({
          ...prev,
          [id]: {
            type: 'error',
            text: err instanceof Error ? err.message : 'Chưa ghi được quyết định. Vui lòng thử lại.',
          },
        }));
      }
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleDraftKeyDown = (
    e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    item: DeXuatItem,
    draft: DraftState
  ) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDraft(item.de_xuat_id);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (draft.mode === 'sua') {
        void submitDecision(item, 'duyet', { quyTacMoiSua: draft.quyTacMoi, lyDo: draft.lyDo });
      } else {
        void submitDecision(item, 'tu_choi', { lyDo: draft.lyDo });
      }
    }
  };

  const renderTable = (items: DeXuatItem[], isBugGroup: boolean) => {
    if (!items.length) return null;
    const col1Title = isBugGroup ? 'Quy tắc hiện hành' : 'Quy tắc cũ';
    const col2Title = isBugGroup ? 'Khắc phục đề xuất' : 'Quy tắc mới';
    const col3Title = 'Đề xuất';

    return (
      <div className="overflow-x-auto rounded-xl border border-line bg-surface-card">
        <table className="w-full border-collapse text-left text-sm" role="table">
          <thead className="hidden bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-muted md:table-header-group">
            <tr className="border-b border-line">
              <th scope="col" className="w-[30%] px-4 py-3">{col1Title}</th>
              <th scope="col" className="w-[42%] px-4 py-3">{col2Title}</th>
              <th scope="col" className="w-[28%] px-4 py-3">{col3Title}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => {
              const id = item.de_xuat_id;
              const ev = parseEvidence(item.tom_tat_bang_chung);
              const isOpenEv = Boolean(expandedEvidence[id]);
              const draft = drafts[id];
              const isBusy = Boolean(busyIds[id]);
              const rowAlert = rowAlerts[id];
              const isPending = item.trang_thai === 'cho_duyet';
              const stMeta = STATUS_META[item.trang_thai] ?? { label: item.trang_thai, variant: 'default' as const };

              return (
                <tr
                  key={id}
                  data-de-xuat-id={id}
                  className="block align-top transition-colors hover:bg-surface-subtle/40 md:table-row"
                >
                  {/* Cột 1: Quy tắc cũ */}
                  <td className="block px-4 py-3.5 md:table-cell">
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted md:hidden">
                      {col1Title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {item.ma_quy_tac_cu ? (
                        <Badge variant="default">{item.ma_quy_tac_cu}</Badge>
                      ) : null}
                      {ev.nhomQuyTac ? (
                        <span className="text-xs font-medium text-ink-muted">{ev.nhomQuyTac}</span>
                      ) : null}
                    </div>
                    <p className="text-sm leading-relaxed text-ink-secondary break-words">
                      {item.quy_tac_cu || 'Chưa có quy tắc'}
                    </p>
                  </td>

                  {/* Cột 2: Quy tắc mới + Cảnh báo NT + Số hồ sơ + Bằng chứng thu gọn */}
                  <td className="block px-4 py-3.5 md:table-cell">
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted md:hidden">
                      {col2Title}
                    </div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {item.cham_nguyen_tac ? (
                        <span
                          role="alert"
                          className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700"
                        >
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Chạm nguyên tắc bất biến {item.cham_nguyen_tac}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center rounded-md bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted">
                        Gặp ở {item.so_ho_so} hồ sơ
                      </span>
                    </div>

                    <p className="text-sm font-medium leading-relaxed text-ink-primary break-words">
                      {item.quy_tac_moi}
                    </p>

                    {ev.tomTat ? (
                      <div className="mt-2">
                        <button
                          type="button"
                          aria-expanded={isOpenEv}
                          aria-controls={`ev-${id}`}
                          onClick={() =>
                            setExpandedEvidence((prev) => ({ ...prev, [id]: !prev[id] }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
                        >
                          {isOpenEv ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isOpenEv ? 'Ẩn bằng chứng' : 'Xem bằng chứng'}
                        </button>
                        {isOpenEv ? (
                          <div
                            id={`ev-${id}`}
                            className="mt-1.5 rounded-lg border border-line bg-surface-subtle/70 p-2.5 text-xs leading-relaxed text-ink-secondary break-words"
                          >
                            {ev.tomTat}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {rowAlert ? (
                      <div
                        role="alert"
                        className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                          rowAlert.type === 'conflict'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-red-300 bg-red-50 text-red-800'
                        }`}
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{rowAlert.text}</span>
                      </div>
                    ) : null}

                    {draft ? (
                      <div className="mt-3 space-y-2.5 rounded-lg border border-brand/30 bg-surface-subtle/60 p-3">
                        {draft.mode === 'sua' ? (
                          <div>
                            <label
                              htmlFor={`sua-${id}`}
                              className="mb-1 block text-xs font-semibold text-ink-primary"
                            >
                              Chỉnh nội dung quy tắc mới trước khi duyệt
                            </label>
                            <textarea
                              id={`sua-${id}`}
                              rows={3}
                              value={draft.quyTacMoi}
                              disabled={isBusy}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [id]: { ...draft, quyTacMoi: e.target.value },
                                }))
                              }
                              onKeyDown={(e) => handleDraftKeyDown(e, item, draft)}
                              className="w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                            />
                          </div>
                        ) : null}
                        <div>
                          <label
                            htmlFor={`lydo-${id}`}
                            className="mb-1 block text-xs font-semibold text-ink-primary"
                          >
                            {draft.mode === 'tu_choi' ? 'Lý do từ chối (tùy chọn)' : 'Ghi chú duyệt (tùy chọn)'}
                          </label>
                          <input
                            id={`lydo-${id}`}
                            type="text"
                            value={draft.lyDo}
                            disabled={isBusy}
                            placeholder={
                              draft.mode === 'tu_choi'
                                ? 'Ví dụ: Đặc thù một dự án, giữ nguyên quy tắc cũ'
                                : 'Ghi chú ngắn gọn nếu cần'
                            }
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [id]: { ...draft, lyDo: e.target.value },
                              }))
                            }
                            onKeyDown={(e) => handleDraftKeyDown(e, item, draft)}
                            className="w-full rounded-lg border border-line bg-surface-card px-3 py-1.5 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void submitDecision(
                                item,
                                draft.mode === 'sua' ? 'duyet' : 'tu_choi',
                                draft.mode === 'sua'
                                  ? { quyTacMoiSua: draft.quyTacMoi, lyDo: draft.lyDo }
                                  : { lyDo: draft.lyDo }
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50 ${
                              draft.mode === 'sua'
                                ? 'bg-brand hover:bg-brand/90'
                                : 'bg-red-600 hover:bg-red-700'
                            }`}
                          >
                            {isBusy
                              ? 'Đang ghi…'
                              : draft.mode === 'sua'
                              ? 'Xác nhận Sửa & Duyệt'
                              : 'Xác nhận Từ chối'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => closeDraft(id)}
                            className="inline-flex items-center rounded-lg border border-line bg-surface-card px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-subtle"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </td>

                  {/* Cột 3: Đề xuất & 3 nút thao tác */}
                  <td className="block px-4 py-3.5 md:table-cell">
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted md:hidden">
                      {col3Title}
                    </div>
                    <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant={isBugGroup ? 'default' : 'gold'}>
                        {item.loai_de_xuat || (isBugGroup ? 'Khắc phục đúng quy tắc cũ' : 'Cập nhật mới')}
                      </Badge>
                      {!isPending ? <Badge variant={stMeta.variant}>{stMeta.label}</Badge> : null}
                    </div>

                    {isPending ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void submitDecision(item, 'duyet')}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {isBusy ? 'Đang ghi…' : 'Duyệt'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openDraft(item, 'sua')}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-card px-2.5 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-subtle disabled:opacity-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Sửa &amp; Duyệt
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openDraft(item, 'tu_choi')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Từ chối
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1 text-xs text-ink-muted">
                        {item.nguoi_quyet ? (
                          <div>
                            Người quyết: <strong className="text-ink-secondary">{item.nguoi_quyet}</strong>
                          </div>
                        ) : null}
                        {item.ghi_chu_quyet ? (
                          <div className="break-words">Ghi chú: {item.ghi_chu_quyet}</div>
                        ) : null}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const tabs: Array<{ key: FilterStatus; label: string; count?: number }> = [
    { key: 'cho_duyet', label: 'Chờ duyệt', count: dem.cho_duyet },
    { key: 'da_duyet', label: 'Đã duyệt', count: dem.da_duyet },
    { key: 'da_tu_choi', label: 'Đã từ chối', count: dem.da_tu_choi },
    { key: 'da_mo_pr', label: 'Đã mở PR', count: dem.da_mo_pr },
    { key: 'tat_ca', label: 'Tất cả' },
  ];

  return (
    <Card className="mb-6" data-testid="hop-duyet-de-xuat">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
            Đề xuất cải tiến
          </CardTitle>
          <CardDescription>
            Đối chiếu bản hoàn chỉnh với Bộ nguyên tắc gốc. Chọn Duyệt, Sửa &amp; Duyệt hoặc Từ chối cho từng đề xuất.
          </CardDescription>
        </div>
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => {
            setForceRefresh(true);
            void queryClient.invalidateQueries({ queryKey: ['quan-tri-de-xuat'] });
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-line bg-surface-card px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-subtle disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          Làm mới
        </button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc trạng thái đề xuất">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-brand text-white'
                    : 'border border-line bg-surface-card text-ink-secondary hover:bg-surface-subtle'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active ? 'bg-white/20 text-white' : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {query.isLoading ? (
          <div className="rounded-xl border border-line bg-surface-subtle/40 px-4 py-8 text-center text-sm text-ink-muted">
            Đang tải danh sách đề xuất cải tiến…
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              {query.error instanceof Error ? query.error.message : 'Không tải được danh sách đề xuất.'}
            </div>
          </div>
        ) : ds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-muted">
            Chưa có đề xuất nào ở mục này.
          </div>
        ) : (
          <div className="space-y-6">
            {nhomQuyTac.length > 0 ? (
              <section aria-label="Đề xuất thay đổi hoặc bổ sung quy tắc">
                {renderTable(nhomQuyTac, false)}
              </section>
            ) : null}

            {nhomLoiThucThi.length > 0 ? (
              <section aria-label="Lỗi thực thi" className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                  <Wrench className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>Lỗi thực thi (không đổi quy tắc gốc)</span>
                  <Badge variant="default">{nhomLoiThucThi.length}</Badge>
                </div>
                {renderTable(nhomLoiThucThi, true)}
              </section>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
