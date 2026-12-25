import { ExportStatus } from './ExportStatus';
import { useCallback, useEffect, useRef, useState } from 'react';
import { apiGet, apiPost, ApiError } from '@/lib/api';
import {
  DangSoanSchema,
  GhiRespSchema,
  HoSoDocRespSchema,
  NhatKyRespSchema,
  type DangSoan,
  type GhiChuItem,
  type HoSoChiTiet,
  type KhoaGhi,
  type NhatKyDong,
  type NhapLieu,
  type QuyetDinh,
  type RawRow,
  type WorkerKetQua,
  type XungDotItem,
} from '@/lib/schemas';
import {
  dongLienQuan,
  docNguon,
  gocQuyet,
  gonDong,
  groupFindings,
  laNguon,
  lamMoiQuyet,
  luaChonCua,
  macDinhNhap,
  moTaNhom,
  soSanhNguon,
  NHOM,
  phuNhom,
  quyetNguon,
  sachMsg,
  taoQuyetDinh,
  tenTrangThaiQuyet,
  traiQuyet,
  type FindingGroup,
} from '@/lib/findings-logic';
import {
  catChuoi,
  dsDoi,
  laSheetSo,
  soBang,
  tinhTacDong,
  type SheetDiff,
  type TacDongSummary,
} from '@/lib/sheet-diff';
import {
  workerCompute,
  workerExportXlsx,
  workerLoadDossier,
} from '@/lib/worker-client';
import { fmtGio, fmtVnd, parseVndDigits, taiVe, trimStr, vietHoaDau } from '@/lib/utils';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SheetPreviewPane } from './SheetPreviewPane';
import { PhieuInOverlay } from './PhieuInOverlay';
import { ConflictModal } from './ConflictModal';

interface UndoEntry {
  sources?: Record<string, QuyetDinh | null>;
  g: string;
  q: QuyetDinh | null;
  tachJson: string;
  dong: string;
}

interface WorkspacePageProps {
  dossierId: string;
}

function TacDongBlock({ summary, id }: { summary: TacDongSummary | 'loading' | null; id: string }) {
  return (
    <div className="td" id={id}>
      {summary === 'loading' || summary === null ? (
        <div className="mo">Đang tính…</div>
      ) : (
        <>
          {summary.rows.map((r, idx) => (
            <div key={idx}>
              <span>{catChuoi(r.label)}</span>
              <span className={r.newVal.length < 20 ? 'so' : ''}>
                {r.oldVal && r.oldVal.length < 24 ? <del>{r.oldVal} </del> : null}
                <b>{catChuoi(r.newVal || '(trống)')}</b>
              </span>
            </div>
          ))}
          <div className="mo">{summary.note}</div>
          {summary.trichDan?.map((line, i) => <p key={i}>{line}</p>)}
        </>
      )}
    </div>
  );
}

export function WorkspacePage({ dossierId }: WorkspacePageProps) {
  const { toi } = useAuthBrand();
  const { notify } = useToast();
  const isViewer = toi?.vai === 'chi_xem';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [computing, setComputing] = useState(false);

  const [hoSo, setHoSo] = useState<HoSoChiTiet | null>(null);
  const [rawRows, setRawRows] = useState<RawRow[]>([]);
  const [soan, setSoan] = useState<DangSoan>({ so: 0, quyet: {}, tach: {}, ghi_chu: {} });
  const [quyet, setQuyet] = useState<Record<string, QuyetDinh>>({});
  const [tach, setTach] = useState<Record<string, number>>({});
  const [ds, setDs] = useState<FindingGroup[]>([]);
  const [mo, setMo] = useState(0);
  const [xemXong, setXemXong] = useState(false);
  const [mobilePane, setMobilePane] = useState<1 | 2 | 3>(2);
  const [tab, setTab] = useState(-1);
  const [vs, setVs] = useState<'0' | '1'>('1');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [flashSeq, setFlashSeq] = useState(0);

  const [kq0, setKq0] = useState<WorkerKetQua | null>(null);
  const [cur, setCur] = useState<WorkerKetQua | null>(null);
  const [nen, setNen] = useState<WorkerKetQua | null>(null);
  const [bang, setBang] = useState<SheetDiff[]>([]);
  const [sinhText, setSinhText] = useState('');
  const [impactMap, setImpactMap] = useState<Record<string, TacDongSummary | 'loading'>>({});

  const [nhapOpen, setNhapOpen] = useState(false);
  const [nhapState, setNhapState] = useState<NhapLieu>({
    dong: '0',
    loai: 'verified_settlement_vnd',
    so: '',
    y: '',
  });
  const [nhapStatus, setNhapStatus] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteSending, setNoteSending] = useState(false);
  const [vuaDong, setVuaDong] = useState(false);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [exporting, setExporting] = useState(false);

  const [showLogModal, setShowLogModal] = useState(false);
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState('');
  const [logRows, setLogRows] = useState<NhatKyDong[]>([]);

  const [showWriteModal, setShowWriteModal] = useState(false);
  const [writeBusy, setWriteBusy] = useState(false);
  const [writeError, setWriteError] = useState('');
  const [writeStaleCount, setWriteStaleCount] = useState(0);
  const [khoaGhi, setKhoaGhi] = useState<KhoaGhi | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const conLaiGhi = khoaGhi ? Math.max(0, Math.ceil((khoaGhi.cho_den - nowMs) / 1000)) : 0;
  const nhanDemNguoc = `${String(Math.floor(conLaiGhi / 60)).padStart(2, '0')}:${String(conLaiGhi % 60).padStart(2, '0')}`;
  useEffect(() => {
    if (!khoaGhi) return;
    if (khoaGhi.cho_den <= Date.now()) {
      setKhoaGhi(null);
      return;
    }
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (khoaGhi.cho_den <= now) {
        setKhoaGhi(null);
        setWriteError('');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [khoaGhi]);

  const [conflictItems, setConflictItems] = useState<XungDotItem[]>([]);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictBusy, setConflictBusy] = useState(false);

  const [showPhieu, setShowPhieu] = useState(false);
  const [phieuLogs, setPhieuLogs] = useState<NhatKyDong[]>([]);

  const [filterGroup, setFilterGroup] = useState('');
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const soanRef = useRef<DangSoan>(soan);
  const quyetRef = useRef<Record<string, QuyetDinh>>(quyet);
  const tachRef = useRef<Record<string, number>>(tach);
  const dsRef = useRef<FindingGroup[]>(ds);
  const moRef = useRef(mo);
  const hoSoRef = useRef<HoSoChiTiet | null>(hoSo);
  const kq0Ref = useRef<WorkerKetQua | null>(kq0);
  const curRef = useRef<WorkerKetQua | null>(cur);
  const vsRef = useRef<'0' | '1'>(vs);
  const xemXongRef = useRef(xemXong);
  const luotRef = useRef(0);
  const nhapTimerRef = useRef<number | null>(null);
  const nhapStateRef = useRef<NhapLieu>(nhapState);
  const rawRowsRef = useRef<RawRow[]>(rawRows);
  const loadDossierRef = useRef<(forceFresh?: boolean) => Promise<void>>(async () => undefined);
  const syncFromServerRef = useRef<(force?: boolean) => Promise<void>>(async () => undefined);
  const activeDidRef = useRef(dossierId);
  const nSoInputRef = useRef<HTMLInputElement | null>(null);
  const c2Ref = useRef<HTMLElement | null>(null);
  const c1Ref = useRef<HTMLElement | null>(null);

  soanRef.current = soan;
  quyetRef.current = quyet;
  tachRef.current = tach;
  dsRef.current = ds;
  moRef.current = mo;
  hoSoRef.current = hoSo;
  kq0Ref.current = kq0;
  curRef.current = cur;
  vsRef.current = vs;
  xemXongRef.current = xemXong;
  nhapStateRef.current = nhapState;
  rawRowsRef.current = rawRows;

  const getDecision = useCallback(
    (x: FindingGroup | undefined): QuyetDinh | null => {
      if (!x) return null;
      if (laNguon(x) && hoSoRef.current) return docNguon(x, hoSoRef.current, quyetRef.current);
      const q = quyetRef.current[x.g];
      if (q) return q.status === 'Mới' ? null : q;
      const h = hoSoRef.current;
      if (!h) return null;
      return gocQuyet(x, h, rawRows);
    },
    [rawRows]
  );

  const runCompute = useCallback(
    async (kind?: 'chon', overrideQuyet?: Record<string, QuyetDinh>, overrideMo?: number, overrideVs?: '0' | '1', overrideXemXong?: boolean) => {
      const luot = ++luotRef.current;
      const activeQ = overrideQuyet ?? quyetRef.current;
      const activeList = dsRef.current;
      const idx = overrideMo ?? moRef.current;
      const x = activeList[idx];
      const activeVs = overrideVs ?? vsRef.current;
      const activeXemXong = overrideXemXong ?? xemXongRef.current;
      const h = hoSoRef.current;
      const baseKq = kq0Ref.current;

      if (!h || !baseKq) return;

      setComputing(true);
      const isCurrent = () => luot === luotRef.current && activeDidRef.current === dossierId;

      try {
        const qAll = Object.values(activeQ);
        const withoutCurrent = qAll.filter((z) => !x || (laNguon(x) ? !x.ids.includes(z.g) : z.g !== x.g));
        const hasOrig = x && !laNguon(x) ? Boolean(gocQuyet(x, h, rawRowsRef.current)) : false;
        const qBaseForDiff =
          activeVs === '1' && x
            ? hasOrig
              ? [...withoutCurrent, lamMoiQuyet(x)]
              : withoutCurrent
            : [];

        const [a, n] = await Promise.all([workerCompute(qAll), workerCompute(qBaseForDiff)]);
        if (!isCurrent()) return;

        setCur(a);
        curRef.current = a;
        setNen(n);

        // Cập nhật phát hiện phát sinh hoặc biến mất
        const moiDs = groupFindings(a.findings, h.findings, tachRef.current);
        const gs = new Set(moiDs.map((z) => z.g));
        const cuSet = new Set(activeList.map((z) => z.g));
        const them = moiDs.filter((z) => !cuSet.has(z.g));
        const het = activeList.filter((z) => {
          if (laNguon(z)) return !docNguon(z, h, activeQ) && !gs.has(z.g);
          const qq = activeQ[z.g];
          const hasDec = qq ? qq.status !== 'Mới' : Boolean(gocQuyet(z, h, rawRowsRef.current));
          return !hasDec && !gs.has(z.g);
        });

        them.forEach((z) => {
          z.moiSinh = !baseKq.findings.some((f) => f.finding_id === z.ids[0]);
        });

        let updatedList = activeList;
        if (them.length || het.length) {
          updatedList = NHOM.flatMap(([nh]) => {
            const part = activeList.filter((z) => z.nh === nh && !het.includes(z));
            const insertAt = x ? part.indexOf(x) + 1 || part.length : part.length;
            part.splice(insertAt, 0, ...them.filter((z) => z.nh === nh));
            return part;
          });
          setDs(updatedList);
          dsRef.current = updatedList;
          if (x) {
            const newMo = Math.max(0, updatedList.findIndex((z) => z.g === x.g));
            setMo(newMo);
            moRef.current = newMo;
          }
        }

        if (kind === 'chon' && (them.length || het.length)) {
          const parts: string[] = [];
          if (them.length) {
            parts.push(
              `Lựa chọn này sinh thêm: ${[...new Set(them.map((z) => z.ten))].join(', ')} (${them.length}).`
            );
          }
          if (het.length) {
            parts.push(`Không còn: ${het.map((z) => z.ten).join(', ')}.`);
          }
          setSinhText(parts.join(' '));
        }

        const nextBang = soBang(n, a);
        setBang(nextBang);
        if (kind === 'chon') {
          setFlashSeq((s) => s + 1);
        }

        if (!activeXemXong && x) {
          const g0 = await workerCompute(
            hasOrig
              ? [...withoutCurrent, lamMoiQuyet(x)]
              : withoutCurrent
          );
          if (!isCurrent()) return;

          const opts = luaChonCua(x);
          const nextImpacts: Record<string, TacDongSummary | 'loading'> = {};
          for (const opt of opts) {
            if (opt.v === 'yk') continue;
            const k = await workerCompute([
              ...withoutCurrent,
              ...(laNguon(x)
                ? quyetNguon(x, opt.v, toi?.ho_ten ?? '')
                : [taoQuyetDinh(x, opt.v, toi?.ho_ten ?? '', rawRowsRef.current)]),
            ]);
            if (!isCurrent()) return;
            const impact = tinhTacDong(g0, k);
            if (laNguon(x) && !docNguon(x, h, activeQ) &&
                /Tạm tính|ĐANG DÙNG/.test(x.dong.find(f => f.finding_id === opt.v)?.message ?? '') &&
                impact.note === 'Phụ lục giữ nguyên.') {
              impact.note = 'Đang tạm dùng bảng này trong bản nháp (chọn để chốt chính thức)';
            }
            nextImpacts[opt.v] = impact;
          }
          const curQ = activeQ[x.g] ?? gocQuyet(x, h, rawRowsRef.current);
          if (curQ?.v === 'yk') {
            nextImpacts.yk = tinhTacDong(g0, a);
          }
          setImpactMap(nextImpacts);
        }
      } catch (e) {
        if (isCurrent()) {
          notify(`Chưa tính được bản nháp: ${e instanceof Error ? e.message : String(e)}`);
        }
      } finally {
        if (isCurrent()) setComputing(false);
      }
    },
    [dossierId, notify, toi?.ho_ten]
  );

  const syncFromServer = useCallback(
    async (force = false) => {
      if (
        !force &&
        (document.hidden ||
          Boolean(document.activeElement?.closest('#nhap, .gc')))
      ) {
        return;
      }
      try {
        const d = await apiGet(`ho-so/soan?id=${encodeURIComponent(dossierId)}`, DangSoanSchema);
        if (activeDidRef.current !== dossierId) return;
        if (!force && d.so === soanRef.current.so) return;

        const prevSoan = soanRef.current;
        const otherNames = Object.values(d.quyet)
          .filter(
            (z) =>
              z.ten !== toi?.ten &&
              (!prevSoan.quyet[z.g] || prevSoan.quyet[z.g].luc !== z.luc)
          )
          .map((z) => z.ai ?? 'Người khác');

        const prevQuyetJson = JSON.stringify(quyetRef.current);
        const nextQuyet = traiQuyet(d.quyet, dsRef.current);
        const nextTach = d.tach ?? {};
        const notesChanged = JSON.stringify(prevSoan.ghi_chu) !== JSON.stringify(d.ghi_chu);

        setSoan(d);
        soanRef.current = d;
        setQuyet(nextQuyet);
        quyetRef.current = nextQuyet;
        setTach(nextTach);
        tachRef.current = nextTach;

        if (JSON.stringify(nextQuyet) !== prevQuyetJson) {
          if (otherNames.length) {
            notify(`${[...new Set(otherNames)].join(', ')} vừa quyết ${otherNames.length} phát hiện.`);
          }
          const h = hoSoRef.current;
          const c = curRef.current;
          if (h && c) {
            const newDs = groupFindings(c.findings, h.findings, nextTach);
            setDs(newDs);
            dsRef.current = newDs;
            const nextMo = Math.min(moRef.current, Math.max(0, newDs.length - 1));
            setMo(nextMo);
            moRef.current = nextMo;
            const curX = newDs[nextMo];
            const curQ = curX ? nextQuyet[curX.g] ?? gocQuyet(curX, h, rawRowsRef.current) : null;
            if (curQ?.v === 'yk' && curX && curX.rule !== 'R15') {
              setNhapOpen(true);
              setNhapState(curQ.nhap ?? macDinhNhap(curX, rawRowsRef.current));
            } else {
              setNhapOpen(false);
            }
          }
          void runCompute(undefined, nextQuyet);
        } else if (notesChanged) {
          setSoan({ ...d });
        }
      } catch {
        // lần sau thử lại
      }
    },
    [dossierId, notify, rawRows, runCompute, toi?.ten]
  );

  const loadDossier = useCallback(
    async (forceFresh = false) => {
      setLoading(true);
      setLoadError('');
      luotRef.current++;
      activeDidRef.current = dossierId;

      try {
        const resp = await apiGet(
          `ho-so/doc?id=${encodeURIComponent(dossierId)}${forceFresh ? '&moi=1' : ''}`,
          HoSoDocRespSchema
        );
        if (activeDidRef.current !== dossierId) return;

        const h = resp.ho_so;
        const tenDuAn = String(h.ttda.find((x) => x.key === 'ten_du_an')?.value ?? dossierId);
        document.title = tenDuAn;

        const parsedRaw: RawRow[] = h.raw
          .filter((x) => x.code !== 'TONG' && !/^t[ổo]ng/i.test(trimStr(x.name)))
          .map((x) => ({
            row_number: x.row_number,
            code: x.code,
            parent_code: x.parent_code,
            name: x.name,
            ref_id: x.ref_id,
          }));

        setHoSo(h);
        hoSoRef.current = h;
        setNowMs(Date.now());
        setKhoaGhi(h.khoa_ghi ?? null);
        rawRowsRef.current = parsedRaw;
        setRawRows(parsedRaw);
        setUndoStack([]);
        setTab(-1);
        setSinhText('');
        setSoan(resp.soan);
        soanRef.current = resp.soan;
        const initTach = resp.soan.tach ?? {};
        setTach(initTach);
        tachRef.current = initTach;

        await workerLoadDossier(h);
        const base = await workerCompute([]);
        if (activeDidRef.current !== dossierId) return;
        setKq0(base);
        kq0Ref.current = base;

        const initialDs = groupFindings(base.findings, h.findings, initTach);
        const initialQuyet = traiQuyet(resp.soan.quyet, initialDs);
        const afterQ = await workerCompute(Object.values(initialQuyet));
        if (activeDidRef.current !== dossierId) return;

        const finalDs = groupFindings(afterQ.findings, h.findings, initTach);
        const finalQuyet = traiQuyet(resp.soan.quyet, finalDs);

        setDs(finalDs);
        dsRef.current = finalDs;
        setQuyet(finalQuyet);
        quyetRef.current = finalQuyet;
        setCur(afterQ);
        curRef.current = afterQ;
        setNen(afterQ);
        const initBang = soBang(afterQ, afterQ);
        setBang(initBang);
        const defTab = Math.max(0, initBang.findIndex((b) => /Thẩm tra chi tiết/.test(b.ten)));
        setTab(defTab);

        if (!finalDs.length) {
          setLoading(false);
          return;
        }

        const hasDec = (x: FindingGroup) => {
          if (laNguon(x)) return Boolean(docNguon(x, h, finalQuyet));
          const qq = finalQuyet[x.g];
          return qq ? qq.status !== 'Mới' : Boolean(gocQuyet(x, h, parsedRaw));
        };

        let startMo = finalDs.findIndex((x) => !hasDec(x));
        if (startMo < 0) {
          setMo(0);
          moRef.current = 0;
          setXemXong(true);
          xemXongRef.current = true;
          setLoading(false);
          void runCompute(undefined, finalQuyet, 0, '1', true);
          return;
        }

        const sourceIdx = finalDs.findIndex((x) => laNguon(x) && !hasDec(x));
        const r12Idx = finalDs.findIndex((x) => x.nh === 'so' && !hasDec(x) && x.rule === 'R12');
        if (sourceIdx >= 0) startMo = sourceIdx;
        else if (r12Idx >= 0 && Object.keys(finalQuyet).length === 0) {
          startMo = r12Idx;
        }

        setMo(startMo);
        moRef.current = startMo;
        setXemXong(false);
        xemXongRef.current = false;

        const startX = finalDs[startMo];
        const startQ = startX ? finalQuyet[startX.g] ?? gocQuyet(startX, h, parsedRaw) : null;
        if (startQ?.v === 'yk' && startX && startX.rule !== 'R15') {
          setNhapOpen(true);
          setNhapState(startQ.nhap ?? macDinhNhap(startX, parsedRaw));
          setNhapStatus('');
        } else {
          setNhapOpen(false);
        }

        setLoading(false);
        void runCompute(undefined, finalQuyet, startMo, '1', false);
      } catch (e) {
        if (activeDidRef.current === dossierId) {
          setLoadError(e instanceof Error ? e.message : 'Chưa mở được hồ sơ.');
          setLoading(false);
        }
      }
    },
    [dossierId, runCompute]
  );

  loadDossierRef.current = loadDossier;
  syncFromServerRef.current = syncFromServer;

  useEffect(() => {
    void loadDossierRef.current(false);
    const interval = window.setInterval(() => {
      void syncFromServerRef.current(false);
    }, 20000);
    const onVis = () => {
      if (!document.hidden) void syncFromServerRef.current(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
      if (nhapTimerRef.current !== null) window.clearTimeout(nhapTimerRef.current);
      luotRef.current++;
    };
  }, [dossierId]);

  const queueSave = useCallback(
    (g: string, q: QuyetDinh | null, nextTach?: Record<string, number>) => {
      const targetGroup = dsRef.current.find((z) => z.g === g);
      const tVal = nextTach ?? tachRef.current;
      saveQueueRef.current = saveQueueRef.current.then(async () => {
        try {
          const lucCu = soanRef.current.quyet[g]?.luc ?? 0;
          const d = await apiPost(
            'ho-so/quyet',
            {
              id: dossierId,
              g,
              quyet: q,
              tach: tVal,
              luc_cu: lucCu,
              tieu_de: targetGroup?.ten ?? '',
            },
            DangSoanSchema
          );
          setSoan(d);
          soanRef.current = d;
          if (d.quyet[g] && quyetRef.current[g] && q && quyetRef.current[g].y === q.y && quyetRef.current[g].v === q.v) {
            const merged = { ...quyetRef.current, [g]: d.quyet[g] };
            setQuyet(merged);
            quyetRef.current = merged;
          }
          setNhapStatus('Đã lưu nháp. Chưa ghi vào hệ thống.');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Chưa lưu được quyết định.';
          notify(msg, 8000);
          if (err instanceof ApiError && (err.status === 409 || err.status === 400)) {
            await syncFromServer(true);
          }
        }
      });
      return saveQueueRef.current;
    },
    [dossierId, notify, syncFromServer]
  );

  const pushUndo = (g: string) => {
    const active = dsRef.current[moRef.current];
    const entry: UndoEntry = {
      g,
      q: quyetRef.current[g] ?? null,
      sources: active && laNguon(active) ? Object.fromEntries(active.ids.map((id) => [id, quyetRef.current[id] ?? null])) : undefined,
      tachJson: JSON.stringify(tachRef.current),
      dong: active?.g ?? g,
    };
    setUndoStack((prev) => {
      const next = [...prev, entry];
      return next.length > 50 ? next.slice(next.length - 50) : next;
    });
  };

  const openFinding = useCallback(
    (idx: number) => {
      const safeIdx = Math.max(0, Math.min(dsRef.current.length - 1, idx));
      setMo(safeIdx);
      moRef.current = safeIdx;
      setXemXong(false);
      xemXongRef.current = false;
      setVs('1');
      vsRef.current = '1';
      setSinhText('');
      setMobilePane(2);
      setNoteText('');
      if (c2Ref.current) c2Ref.current.scrollTop = 0;

      const x = dsRef.current[safeIdx];
      const q = getDecision(x);
      if (q?.v === 'yk' && x && x.rule !== 'R15') {
        setNhapOpen(true);
        setNhapState(q.nhap ?? macDinhNhap(x, rawRows));
        setNhapStatus('');
      } else {
        setNhapOpen(false);
      }

      void runCompute(undefined, quyetRef.current, safeIdx, '1', false);
      setTimeout(() => {
        c1Ref.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
      }, 30);
    },
    [getDecision, rawRows, runCompute]
  );

  const chooseOption = useCallback(
    (v: string) => {
      if (isViewer) return;
      const x = dsRef.current[moRef.current];
      if (!x) return;
      const opts = luaChonCua(x);
      if (!opts.some((o) => o.v === v)) return;
      const currentQ = getDecision(x);
      if (currentQ?.v === v) {
        if (v !== 'yk') setNhapOpen(false);
        return;
      }
      if (nhapTimerRef.current !== null) {
        window.clearTimeout(nhapTimerRef.current);
        nhapTimerRef.current = null;
      }
      if (laNguon(x)) {
        const ref = v.split('|').pop() ?? '';
        if (!rawRows.some((r) => r.ref_id === ref)) {
          notify('Nguồn đã mất hoặc thiếu dữ liệu. Hãy đối chiếu lại bảng gốc.');
          return;
        }
        pushUndo(x.g);
        const next = { ...quyetRef.current };
        const decisions = quyetNguon(x, v, toi?.ho_ten ?? '');
        for (const q of decisions) {
          next[q.g] = q;
          void queueSave(q.g, q);
        }
        quyetRef.current = next;
        setQuyet(next);
        void runCompute('chon', next);
        return;
      }

      pushUndo(x.g);
      setVuaDong(v !== 'yk');

      if (v === 'yk' && x.rule !== 'R15') {
        setNhapOpen(true);
        const def = macDinhNhap(x, rawRows);
        setNhapState(def);
        setNhapStatus(def.dong ? 'Ghi số tiền hoặc căn cứ.' : 'Nêu căn cứ cho kết luận của bạn.');
        setTimeout(() => (nSoInputRef.current ?? document.getElementById('n-y'))?.focus(), 20);
        return;
      }

      setNhapOpen(false);
      const q = taoQuyetDinh(x, v, toi?.ho_ten ?? '', rawRows);
      const nextQuyet = { ...quyetRef.current, [x.g]: q };
      setQuyet(nextQuyet);
      quyetRef.current = nextQuyet;
      void queueSave(x.g, q);
      void runCompute('chon', nextQuyet);
    },
    [getDecision, isViewer, notify, queueSave, rawRows, runCompute, toi?.ho_ten]
  );

  const applyNhap = useCallback(
    (nextNhap: NhapLieu, x = dsRef.current[moRef.current]) => {
      if (!x) return;
      const q = taoQuyetDinh(x, 'yk', toi?.ho_ten ?? '', rawRows, nextNhap);
      if (!q.y) {
        setNhapStatus(nextNhap.dong ? 'Ghi số tiền hoặc căn cứ.' : 'Hãy nhập ý kiến.');
        return;
      }
      const nextQuyet = { ...quyetRef.current, [x.g]: q };
      setQuyet(nextQuyet);
      quyetRef.current = nextQuyet;
      void queueSave(x.g, q);
      void runCompute('chon', nextQuyet);
    },
    [queueSave, rawRows, runCompute, toi?.ho_ten]
  );

  const handleNhapChange = (patch: Partial<NhapLieu>, immediate = false) => {
    const nextNhap: NhapLieu = { ...nhapStateRef.current, ...patch };
    nhapStateRef.current = nextNhap;
    setNhapState(nextNhap);
    if (nhapTimerRef.current !== null) {
      window.clearTimeout(nhapTimerRef.current);
      nhapTimerRef.current = null;
    }
    if (immediate) {
      applyNhap(nextNhap);
    } else {
      const edited = dsRef.current[moRef.current];
      nhapTimerRef.current = window.setTimeout(() => {
        nhapTimerRef.current = null;
        applyNhap(nextNhap, edited);
      }, 600);
    }
  };

  const handleClearChoice = () => {
    const x = dsRef.current[moRef.current];
    if (!x || !hoSoRef.current) return;
    pushUndo(x.g);
    if (nhapTimerRef.current !== null) {
      window.clearTimeout(nhapTimerRef.current);
      nhapTimerRef.current = null;
    }
    const hasOrig = Boolean(gocQuyet(x, hoSoRef.current, rawRows));
    const nextQuyet = { ...quyetRef.current };
    if (hasOrig) {
      const fresh = lamMoiQuyet(x);
      nextQuyet[x.g] = fresh;
      void queueSave(x.g, fresh);
    } else {
      delete nextQuyet[x.g];
      void queueSave(x.g, null);
    }
    setQuyet(nextQuyet);
    quyetRef.current = nextQuyet;
    setNhapOpen(false);
    void runCompute(undefined, nextQuyet);
  };

  const handleSplitGroup = () => {
    const x = dsRef.current[moRef.current];
    if (!x || !hoSoRef.current) return;
    pushUndo(x.g);
    const nextTach = { ...tachRef.current, [x.ten]: 1 };
    setTach(nextTach);
    tachRef.current = nextTach;

    const oldQ = quyetRef.current[x.g];
    const nextQuyet = { ...quyetRef.current };
    delete nextQuyet[x.g];

    const splitItems = groupFindings(x.dong, hoSoRef.current.findings, nextTach);
    const nextDs = [...dsRef.current];
    nextDs.splice(moRef.current, 1, ...splitItems);
    setDs(nextDs);
    dsRef.current = nextDs;

    void queueSave(x.g, null, nextTach);
    if (oldQ) {
      splitItems.forEach((z) => {
        const cloned: QuyetDinh = {
          ...oldQ,
          g: z.g,
          ids: z.ids,
          dong: z.dong.map(gonDong),
        };
        nextQuyet[z.g] = cloned;
        void queueSave(z.g, cloned, nextTach);
      });
    }
    setQuyet(nextQuyet);
    quyetRef.current = nextQuyet;
    void runCompute(undefined, nextQuyet);
  };

  const handleUndo = () => {
    const entry = undoStack[undoStack.length - 1];
    if (!entry || !hoSoRef.current || !curRef.current) return;
    setUndoStack((prev) => prev.slice(0, -1));

    const prevTach = JSON.parse(entry.tachJson) as Record<string, number>;
    const tachChanged = JSON.stringify(prevTach) !== JSON.stringify(tachRef.current);
    setTach(prevTach);
    tachRef.current = prevTach;

    const nextQuyet = { ...quyetRef.current };
    if (tachChanged) {
      Object.keys(nextQuyet).forEach((g) => {
        if (nextQuyet[g].ids.length === 1 && !dsRef.current.some((z) => z.g === entry.g) && entry.g.startsWith('==')) {
          const item = dsRef.current.find((z) => z.g === g);
          if (item && `==${item.ten}` === entry.g) {
            delete nextQuyet[g];
            void queueSave(g, null, prevTach);
          }
        }
      });
    }
    if (entry.sources) {
      for (const [id, q] of Object.entries(entry.sources)) {
        if (q) nextQuyet[id] = q;
        else delete nextQuyet[id];
        void queueSave(id, q, prevTach);
      }
    } else if (entry.q) nextQuyet[entry.g] = entry.q;
    else delete nextQuyet[entry.g];

    setQuyet(nextQuyet);
    quyetRef.current = nextQuyet;
    if (!entry.sources) void queueSave(entry.g, entry.q, prevTach);

    const rebuiltDs = groupFindings(curRef.current.findings, hoSoRef.current.findings, prevTach);
    setDs(rebuiltDs);
    dsRef.current = rebuiltDs;
    const nextMo = Math.max(0, rebuiltDs.findIndex((z) => z.g === entry.dong));
    setMo(nextMo);
    moRef.current = nextMo;
    setXemXong(false);
    xemXongRef.current = false;
    setMobilePane(2);
    void runCompute(undefined, nextQuyet, nextMo, vsRef.current, false);
  };

  const handleNext = useCallback(() => {
    if (nhapTimerRef.current !== null) {
      window.clearTimeout(nhapTimerRef.current);
      nhapTimerRef.current = null;
      if (nhapOpen) applyNhap(nhapState);
    }
    const list = dsRef.current;
    let nextIdx = list.findIndex((z, idx) => idx > moRef.current && !getDecision(z));
    if (nextIdx < 0) nextIdx = list.findIndex((z) => !getDecision(z));
    if (nextIdx < 0) {
      setXemXong(true);
      xemXongRef.current = true;
      setVs('0');
      vsRef.current = '0';
      setMobilePane(2);
      void runCompute(undefined, quyetRef.current, moRef.current, '0', true);
      return;
    }
    if (nextIdx === moRef.current) nextIdx = (moRef.current + 1) % list.length;
    openFinding(nextIdx);
  }, [applyNhap, getDecision, nhapOpen, nhapState, openFinding, runCompute]);

  // Phím tắt 1/2/3, ArrowRight, ArrowLeft
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (xemXongRef.current || showLogModal || showWriteModal || showConflictModal || showPhieu) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        e.defaultPrevented ||
        document.querySelector('#c3[data-expanded="true"]') ||
        target?.closest('textarea,select,input,#c3,[contenteditable]')
      ) {
        return;
      }
      const x = dsRef.current[moRef.current];
      if (!x) return;

      if (/^[123]$/.test(e.key)) {
        const opt = luaChonCua(x)[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          chooseOption(opt.v);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && moRef.current > 0) {
        e.preventDefault();
        openFinding(moRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chooseOption, handleNext, openFinding, showConflictModal, showLogModal, showPhieu, showWriteModal]);

  const handleSendNote = async () => {
    const x = dsRef.current[moRef.current];
    const text = noteText.trim();
    if (!x || !text) return;
    setNoteSending(true);
    try {
      await saveQueueRef.current;
      const d = await apiPost(
        'ho-so/ghi-chu',
        { id: dossierId, phat_hien: x.ids[0], noi: text },
        DangSoanSchema
      );
      setSoan(d);
      soanRef.current = d;
      setNoteText('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Chưa gửi được ghi chú.');
    } finally {
      setNoteSending(false);
    }
  };

  const openLog = async () => {
    setShowLogModal(true);
    setLogLoading(true);
    setLogError('');
    try {
      const r = await apiGet(`nhat-ky?id=${encodeURIComponent(dossierId)}`, NhatKyRespSchema);
      setLogRows(r.dong);
    } catch (e) {
      setLogError(e instanceof Error ? e.message : 'Chưa đọc được nhật ký.');
    } finally {
      setLogLoading(false);
    }
  };

  const openPhieu = async () => {
    try {
      const r = await apiGet(`nhat-ky?id=${encodeURIComponent(dossierId)}`, NhatKyRespSchema);
      setPhieuLogs(r.dong);
    } catch {
      setPhieuLogs([]);
    }
    setShowPhieu(true);
  };

  const kiemTruocKhiGhi = () => {
    const byId = (map: Record<string, QuyetDinh>) => {
      const m = new Map<string, string>();
      Object.values(map).forEach((q) => {
        q.ids.forEach((id) => m.set(id, `${q.status}|${q.y ?? ''}|${q.luc ?? 0}`));
      });
      return m;
    };
    const latestFlat = traiQuyet(soanRef.current.quyet, dsRef.current);
    const a = byId(latestFlat);
    const b = byId(quyetRef.current);
    const synced = a.size === b.size && [...a.entries()].every(([k, v]) => b.get(k) === v);
    if (!synced) {
      throw new Error('Bản nháp chưa đồng bộ. Hãy kiểm tra các quyết định và tải lại trước khi ghi.');
    }
    if (dsRef.current.some((x) => laNguon(x) && x.ids.some((id) => latestFlat[id]) && !getDecision(x))) {
      throw new Error('Hãy chọn đúng một nguồn chi phí còn trong hồ sơ trước khi ghi.');
    }
  };

  const handleWriteSystem = async () => {
    setWriteBusy(true);
    setWriteError('');
    setWriteStaleCount(0);
    try {
      await saveQueueRef.current;
      kiemTruocKhiGhi();
      const r = await apiPost('ho-so/ghi', { id: dossierId }, GhiRespSchema);
      if (r.khoa_ghi) {
        setNowMs(Date.now());
        setKhoaGhi(r.khoa_ghi);
      }
      setShowWriteModal(false);

      if (r.xung_dot.length > 0) {
        setConflictItems(r.xung_dot);
        setShowConflictModal(true);
        notify(
          `Đã ghi ${r.da_ghi} dòng. Có ${r.xung_dot.length} dòng xung đột cần xử lý.`,
          9000
        );
      } else {
        notify(
          `Đã ghi ${r.da_ghi} dòng.${r.cho_sau ? ` ${r.cho_sau} dòng chờ hệ thống tính lại, nút Ghi tạm khóa ${Math.ceil((r.khoa_ghi?.con_lai_giay ?? 300) / 60)} phút.` : ''}`,
          9000
        );
        await loadDossier(true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.data && typeof err.data === 'object') {
        if ('khoa_ghi' in err.data) {
          const kg = (err.data as { khoa_ghi?: KhoaGhi | null }).khoa_ghi;
          if (kg && typeof kg.cho_den === 'number') {
            setNowMs(Date.now());
            setKhoaGhi(kg);
          }
        }
        if ('khong_khop' in err.data && Array.isArray((err.data as { khong_khop?: unknown }).khong_khop)) {
          setWriteStaleCount((err.data as { khong_khop: unknown[] }).khong_khop.length);
        }
      }
      setWriteError(err instanceof Error ? err.message : 'Chưa ghi được vào hệ thống.');
    } finally {
      setWriteBusy(false);
    }
  };

  const handleClearStaleDrafts = async () => {
    setWriteBusy(true);
    try {
      const r = await apiPost<{ da_xoa: number; con_lai: number }>('ho-so/don-nhap-cu', {
        id: dossierId,
      });
      setWriteStaleCount(0);
      setWriteError('');
      setShowWriteModal(false);
      notify(
        r.da_xoa > 0
          ? `Đã bỏ ${r.da_xoa} nháp cũ không khớp. Đang tải lại hồ sơ…`
          : 'Không còn nháp cũ không khớp. Đang tải lại hồ sơ…'
      );
      await loadDossier(true);
    } catch (err) {
      setWriteError(err instanceof Error ? err.message : 'Chưa dọn được nháp cũ.');
    } finally {
      setWriteBusy(false);
    }
  };

  const handleKeepSheetsOne = async (findingId: string) => {
    const groupEntry = Object.values(quyetRef.current).find((q) => q.ids.includes(findingId));
    if (groupEntry) {
      await queueSave(groupEntry.g, null);
    }
    const remaining = conflictItems.filter((x) => x.finding_id !== findingId);
    setConflictItems(remaining);
    if (remaining.length === 0) {
      setShowConflictModal(false);
      await loadDossier(true);
    }
  };

  const handleKeepAllSheets = async () => {
    setConflictBusy(true);
    try {
      const targetGroups = new Set<string>();
      conflictItems.forEach((item) => {
        const hit = Object.values(quyetRef.current).find((q) => q.ids.includes(item.finding_id));
        if (hit) targetGroups.add(hit.g);
      });
      for (const g of targetGroups) {
        await queueSave(g, null);
      }
      setConflictItems([]);
      setShowConflictModal(false);
      notify('Đã giữ bản mới trên Google Sheets và bỏ nháp xung đột.');
      await loadDossier(true);
    } finally {
      setConflictBusy(false);
    }
  };

  const handleOverwriteAll = async () => {
    setConflictBusy(true);
    try {
      await saveQueueRef.current;
      // Tải lại hồ sơ moi=1 để cập nhật cu_status/cu_y mới nhất rồi ghi đè
      await apiGet(`ho-so/doc?id=${encodeURIComponent(dossierId)}&moi=1`, HoSoDocRespSchema);
      kiemTruocKhiGhi();
      const r = await apiPost('ho-so/ghi', { id: dossierId }, GhiRespSchema);
      setConflictItems([]);
      setShowConflictModal(false);
      notify(`Đã ghi đè ${r.da_ghi} dòng vào Google Sheets.`);
      await loadDossier(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Chưa ghi đè được.');
    } finally {
      setConflictBusy(false);
    }
  };

  const handleExportXlsx = async () => {
    setExporting(true);
    try {
      const k = await workerExportXlsx(Object.values(quyetRef.current));
      if (!k.file) throw new Error(k.loi || 'Chưa dựng được file.');
      const copy = new Uint8Array(k.file.byteLength);
      copy.set(k.file);
      taiVe(
        new Blob([copy], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        `NHAP_PhuLuc_${dossierId.replace(/[^\w.-]+/g, '_')}.xlsx`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Chưa xuất được bản nháp Excel.');
    } finally {
      setExporting(false);
    }
  };

  const activeGroup = ds[mo];
  const activeDecision = getDecision(activeGroup);
  const relatedRows = activeGroup ? dongLienQuan(activeGroup, rawRows) : [];
  const remainCount = ds.filter((x) => !getDecision(x)).length;
  const pendingWriteCount = Object.keys(quyet).length;
  const totalSheetDiffCount = bang
    .filter((b) => laSheetSo(b.ten))
    .reduce((sum, b) => sum + b.n, 0);

  const tenDuAn = String(
    hoSo?.ttda.find((x) => x.key === 'ten_du_an')?.value ?? dossierId
  );

  const notesForActive: GhiChuItem[] = activeGroup
    ? activeGroup.ids
        .flatMap((id) => soan.ghi_chu?.[id] ?? [])
        .sort((a, b) => a.luc - b.luc)
    : [];

  const choices = activeGroup ? luaChonCua(activeGroup, hoSo) : [];
  if (
    activeGroup?.rule !== 'R12' && activeDecision?.v === 'yk' &&
    !choices.some((o) => o.v === 'yk')
  ) {
    choices.push({ v: 'yk', ten: 'Ý kiến riêng', mo: activeDecision.y ?? '' });
  }

  const renderDoneSummary = () => {
    const ttct = bang.find((b) => /Thẩm tra chi tiết/.test(b.ten));
    const lines = ttct ? dsDoi(ttct).filter((z) => z.colName !== 'Chênh lệch') : [];
    return (
      <div>
        <h2 tabIndex={-1} id="h2">
          {pendingWriteCount
            ? `Đã chọn cách xử lý · ${pendingWriteCount} thay đổi chờ ghi`
            : `Đã quyết hết ${ds.length} phát hiện`}
        </h2>
        <p className="text-sm text-ink-muted">
          So với số đang có trong hệ thống, sheet Thẩm tra chi tiết đổi {lines.length} số.
        </p>
        <ul className="doi mt-4">
          {lines.length ? (
            lines.map((z, idx) => (
              <li key={idx}>
                <span>{catChuoi(z.label)}</span>
                <span className={z.newVal.length < 20 ? 'so' : ''}>
                  {z.oldVal && z.oldVal.length < 24 ? <del>{z.oldVal} </del> : null}
                  <b>{catChuoi(z.newVal || '(trống)')}</b>
                </span>
              </li>
            ))
          ) : (
            <li className="mo">Không số nào đổi.</li>
          )}
        </ul>
        <ExportStatus hoSo={hoSo} pending={pendingWriteCount} />
        <div className="di">
          <button type="button" className="nut" id="xemlai" onClick={() => openFinding(0)}>
            Xem lại từ đầu
          </button>
          <button type="button" className="nut" id="inp2" onClick={() => void openPhieu()}>
            Phiếu để in
          </button>
          {!isViewer ? (
            <button
              type="button"
              className="chinh nghi"
              disabled={!pendingWriteCount || conLaiGhi > 0}
              onClick={() => setShowWriteModal(true)}
            >
              {conLaiGhi > 0
                ? `Đang tính lại (${nhanDemNguoc})`
                : pendingWriteCount
                  ? `Ghi vào hệ thống (${pendingWriteCount})`
                  : 'Đã ghi hết'}
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div id="ban" className={computing ? 'cu' : ''}>
      <header id="dau">
        <a
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xl text-white hover:bg-white/10"
          href="#/ho-so"
          aria-label="Về danh sách hồ sơ"
        >
          ‹
        </a>
        <div className="ten">
          <b id="duan" title={tenDuAn}>
            {tenDuAn}
          </b>
          <small id="ai">{toi?.ho_ten}</small>
        </div>
        <button
          type="button"
          id="bds"
          onClick={() => setMobilePane((p) => (p === 1 ? 2 : 1))}
        >
          Danh sách
        </button>
        <button
          type="button"
          id="hoan"
          disabled={!undoStack.length}
          onClick={handleUndo}
        >
          Hoàn tác
        </button>
        {!isViewer ? (
          <button
            type="button"
            className="ghi nghi"
            disabled={!pendingWriteCount || conLaiGhi > 0}
            onClick={() => {
              setWriteError('');
              setShowWriteModal(true);
            }}
          >
            {conLaiGhi > 0
              ? `Đang tính lại (${nhanDemNguoc})`
              : pendingWriteCount
                ? `Ghi vào hệ thống (${pendingWriteCount})`
                : 'Đã ghi hết'}
          </button>
        ) : null}
      </header>

      {toi?.mau ? (
        <div className="mau">
          <span>Hồ sơ mẫu đã đổi tên, không ghi vào hệ thống thật.</span>
        </div>
      ) : (
        <div />
      )}

      <main id="cot">
        {/* Cột 1: Danh sách phát hiện */}
        <nav
          ref={c1Ref}
          className={`cot ${mobilePane === 1 ? 'mo1' : ''}`}
          id="c1"
          aria-label="Danh sách phát hiện"
        >
          <div className="tien">
            <b>
              {remainCount
                ? `Còn ${remainCount} phát hiện`
                : pendingWriteCount
                  ? 'Đã chọn hết trên bản nháp'
                  : 'Đã quyết hết'}
            </b>
            {pendingWriteCount > 0 ? <p role="status">{pendingWriteCount} thay đổi chờ ghi</p> : null}
            <select
              aria-label="Lọc nhóm phát hiện"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="mt-2 w-full rounded bg-surface p-2 text-sm text-ink"
            >
              <option value="">Tất cả nhóm</option>
              {NHOM.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <div
              className="thanh mt-2"
              role="progressbar"
              aria-label="Đã quyết"
              aria-valuemin={0}
              aria-valuemax={ds.length}
              aria-valuenow={ds.length - remainCount}
            >
              <i
                style={{
                  width: `${ds.length ? ((ds.length - remainCount) / ds.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {NHOM.map(([nhKey, nhLabel]) => {
            if (filterGroup && filterGroup !== nhKey) return null;
            const list = ds.filter((x) => x.nh === nhKey);
            if (!list.length) return null;
            return (
              <section key={nhKey} className="nhom">
                <h3>
                  <span>{nhLabel}</span>
                  <span>
                    {list.filter((x) => Boolean(getDecision(x))).length}/{list.length}
                  </span>
                </h3>
                <ol>
                  {list.map((x) => {
                    const idx = ds.indexOf(x);
                    const q = getDecision(x);
                    return (
                      <li key={x.g}>
                        <button
                          type="button"
                          data-i={idx}
                          aria-current={idx === mo && !xemXong ? 'true' : undefined}
                          onClick={() => openFinding(idx)}
                        >
                          <span className={`dau0 ${q ? 'x' : ''}`} />
                          <span>
                            {x.ten}
                            <small>
                              {q
                                ? `${tenTrangThaiQuyet(x, q)}, `
                                : x.moiSinh
                                  ? 'Mới phát sinh, '
                                  : ''}
                              {phuNhom(x)}
                            </small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}

          <div className="cuoi">
            {!isViewer ? (
              <button
                type="button"
                className="nghi chinhs"
                disabled={!pendingWriteCount || conLaiGhi > 0}
                onClick={() => {
                  setWriteError('');
                  setShowWriteModal(true);
                }}
              >
                {conLaiGhi > 0
                  ? `Đang tính lại (${nhanDemNguoc})`
                  : pendingWriteCount
                    ? `Ghi vào hệ thống (${pendingWriteCount})`
                    : 'Đã ghi hết'}
              </button>
            ) : null}
            <button type="button" id="nk2" onClick={() => void openLog()}>
              Nhật ký quyết định
            </button>
            <button type="button" id="inp" onClick={() => void openPhieu()}>
              Phiếu tổng hợp để in
            </button>
            <button type="button" id="lai2" onClick={() => void loadDossier(true)}>
              Tải lại hồ sơ
            </button>
          </div>
        </nav>

        {/* Cột 2: Thẻ quyết định & ghi chú */}
        <section
          ref={c2Ref}
          className={`cot ${mobilePane === 2 ? 'mo1' : ''}`}
          id="c2"
          aria-label="Quyết định"
        >
          <div id="the">
            {loading ? (
              <>
                <h2>Đang dựng bản nháp phụ lục…</h2>
                <p className="mo">Lấy dữ liệu hồ sơ và file mẫu.</p>
              </>
            ) : loadError ? (
              <>
                <h2>Chưa mở được hồ sơ</h2>
                <p className="loi mt-2">{loadError}</p>
                <div className="di">
                  <button
                    type="button"
                    className="chinh"
                    id="mlai"
                    onClick={() => void loadDossier(true)}
                  >
                    Thử lại
                  </button>
                </div>
              </>
            ) : !ds.length ? (
              <h2>Hồ sơ không có phát hiện cần quyết</h2>
            ) : xemXong ? (
              renderDoneSummary()
            ) : activeGroup ? (
              <>
                <p className="mo" id="vt">
                  {NHOM.find((n) => n[0] === activeGroup.nh)?.[1]}, {mo + 1} trong {ds.length}
                  {activeGroup.muc === 'Cao' ? (
                    <>
                      , <b style={{ color: 'var(--son)' }}>mức cao</b>
                    </>
                  ) : null}
                </p>
                <h2 tabIndex={-1} id="h2">
                  {activeGroup.ten}
                </h2>
                {(() => {
                  const desc = moTaNhom(activeGroup);
                  const ds = hoSo && laNguon(activeGroup) ? soSanhNguon(activeGroup, hoSo) : [];
                  const goc = ds[0]?.tien;
                  const canhBao = activeGroup.dong[0]?.message.match(/Mâu thuẫn số đề nghị quyết toán ở \d+ khoản mục|Khác nhau ở \d+ khoản mục có dòng 0 đồng ghi thêm/g);
                  return (
                    <>
                      <p className="text-[15px] whitespace-pre-line">{desc.c}</p>
                      {activeGroup.rule === 'R12' && <p>Gói gộp xây dựng–thiết bị phải quyết cả nhóm để bảo toàn tổng tiền.</p>}
                      {ds.length > 0 && (
                        <table className="so-sanh-nguon">
                          <caption>Lý do · {ds.length} bảng chi phí.{canhBao?.length ? ` ${canhBao.join('. ')}.` : ''} Chênh lệch so với bảng đầu (đồng).</caption>
                          <thead><tr><th>Tài liệu và loại</th><th>Dòng</th><th>Đề nghị QT</th><th>Chênh</th></tr></thead>
                          <tbody>{ds.map((r, i) => (
                            <tr key={r.id}>
                              <th scope="row">{r.ten}<small className="block">{r.loai}</small></th>
                              <td>{r.dong}</td><td>{r.tien == null ? 'Chưa rõ' : fmtVnd(r.tien)}</td>
                              <td>{!i || goc == null || r.tien == null ? '—' : fmtVnd(r.tien - goc)}</td>
                            </tr>
                          ))}</tbody>
                        </table>
                      )}
                      {desc.p ? (
                        <div className="tinh">
                          {desc.p.map((row, idx) => (
                            <div key={idx} className="contents">
                              <span className={idx === 2 ? 'kq' : ''}>{row.label}</span>
                              <span className={`so ${idx === 2 ? 'kq' : ''}`}>
                                {idx === 1
                                  ? `− ${fmtVnd(-row.value)}`
                                  : fmtVnd(idx === 2 ? Math.abs(row.value) : row.value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {!laNguon(activeGroup) && activeGroup.dong.length > 1 && activeGroup.rule !== 'R12' ? (
                        <>
                          <ul className="mt-2.5 divide-y divide-line border-t border-line">
                            {activeGroup.dong.map((f) => {
                              const clean = sachMsg(f.message);
                              return (
                                <li key={f.finding_id} className="py-2 text-sm">
                                  {vietHoaDau(
                                    activeGroup.ruleDef.rutGonFn
                                      ? activeGroup.ruleDef.rutGonFn(clean)
                                      : clean
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                          {!isViewer ? (
                            <button
                              type="button"
                              className="link"
                              id="tachra"
                              onClick={handleSplitGroup}
                            >
                              Tách ra quyết riêng từng mục
                            </button>
                          ) : null}
                        </>
                      ) : null}
                    </>
                  );
                })()}

                <fieldset className="lc" id="lc" disabled={isViewer}>
                  <legend>
                    {isViewer ? 'Các cách xử lý (bạn chỉ có quyền xem)' : 'Xử lý thế nào?'}
                  </legend>
                  {choices.map((opt) => (
                    <label key={opt.v}>
                      <input
                        type="radio"
                        name="lc"
                        value={opt.v}
                        id={`lc-${opt.v}`}
                        checked={
                          opt.v === 'yk'
                            ? activeDecision?.v === 'yk' || nhapOpen
                            : activeDecision?.v === opt.v
                        }
                        onChange={() => chooseOption(opt.v)}
                      />
                      <span>
                        <strong>{opt.v === 'yk' && !relatedRows.length ? 'Ý kiến riêng' : opt.ten}</strong>
                        {opt.mo && <p>{opt.mo}</p>}
                        {opt.v !== 'yk' ? (
                          <TacDongBlock id={`td-${opt.v}`} summary={impactMap[opt.v] ?? 'loading'} />
                        ) : null}
                      </span>
                    </label>
                  ))}
                </fieldset>

                {nhapOpen && activeGroup.rule !== 'R15' ? (
                  <div id="nhapv">
                    <fieldset id="nhap" disabled={isViewer}>
                      {relatedRows.length > 0 ? (
                        <>
                          <label className="o r">
                            Khoản mục
                            <select
                              id="n-dong"
                              value={nhapState.dong}
                              onChange={(e) => handleNhapChange({ dong: e.target.value }, true)}
                            >
                              {relatedRows.map((r) => (
                                <option key={r.row_number} value={String(r.row_number)}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="o">
                            Loại số
                            <select
                              id="n-loai"
                              value={nhapState.loai}
                              onChange={(e) =>
                                handleNhapChange(
                                  {
                                    loai: e.target.value as 'verified_settlement_vnd' | 'paid_amount_vnd',
                                  },
                                  true
                                )
                              }
                            >
                              <option value="verified_settlement_vnd">Giá trị thẩm tra</option>
                              <option value="paid_amount_vnd">Đã thanh toán</option>
                            </select>
                          </label>
                          <label className="o">
                            Số tiền (đồng)
                            <input
                              ref={nSoInputRef}
                              id="n-so"
                              inputMode="numeric"
                              autoComplete="off"
                              placeholder="Để trống nếu chỉ ghi ý kiến"
                              value={
                                nhapState.so === '' || nhapState.so === null || nhapState.so === undefined
                                  ? ''
                                  : fmtVnd(parseVndDigits(String(nhapState.so).replace(/\D/g, '')))
                              }
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 15);
                                handleNhapChange({ so: digits });
                              }}
                            />
                          </label>
                        </>
                      ) : null}
                      <label className="o r">
                        {relatedRows.length ? 'Căn cứ, đưa vào báo cáo' : 'Ý kiến và căn cứ, đưa vào báo cáo'}
                        <textarea
                          id="n-y"
                          rows={2}
                          placeholder="Ví dụ: Theo giấy rút vốn ngày 12/3/2026"
                          value={nhapState.y}
                          onChange={(e) => handleNhapChange({ y: e.target.value })}
                        />
                      </label>
                      <p className="mo r" id="n-tt">
                        {nhapStatus}
                      </p>
                      <div className="td r" id="td-yk" style={{ border: 0, padding: 0, margin: 0 }}>
                        {activeDecision?.v === 'yk' && impactMap.yk && impactMap.yk !== 'loading' ? (
                          <>
                            {impactMap.yk.rows.map((r, idx) => (
                              <div key={idx}>
                                <span>{catChuoi(r.label)}</span>
                                <span className={r.newVal.length < 20 ? 'so' : ''}>
                                  {r.oldVal && r.oldVal.length < 24 ? <del>{r.oldVal} </del> : null}
                                  <b>{catChuoi(r.newVal || '(trống)')}</b>
                                </span>
                              </div>
                            ))}
                            <div className="mo">{impactMap.yk.note}</div>
                          </>
                        ) : null}
                      </div>
                    </fieldset>
                  </div>
                ) : null}

                {!laNguon(activeGroup) && !moTaNhom(activeGroup).nguyen ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer py-1.5 text-sm text-[var(--xanh)]">
                      Xem chi tiết đối chiếu
                    </summary>
                    <p className="mo whitespace-pre-line">
                      {activeGroup.dong.map((f) => sachMsg(f.message)).join('\n\n')}
                    </p>
                  </details>
                ) : null}

                <div id="dauv">
                  {activeDecision ? (
                    activeDecision.cu ? (
                      <div className="dauson">
                        <b>{tenTrangThaiQuyet(activeGroup, activeDecision)}</b>
                        đã có trong Findings
                      </div>
                    ) : (
                      <div className={`dauson ${vuaDong ? 'moi' : ''}`}>
                        <b>{tenTrangThaiQuyet(activeGroup, activeDecision)}</b>
                        {activeDecision.ai ?? ''}
                        <br />
                        {fmtGio(activeDecision.luc ?? Date.now())}
                      </div>
                    )
                  ) : null}
                </div>

                <div id="sinh">
                  {sinhText ? (
                    <p className="mt-3 rounded-lg bg-surface-subtle p-3 text-sm border border-line">
                      {sinhText}
                    </p>
                  ) : null}
                </div>

                {!isViewer || notesForActive.length > 0 ? (
                  <div id="gc">
                    <details className="gc" open={notesForActive.length > 0 || undefined}>
                      <summary>
                        {notesForActive.length
                          ? `Trao đổi (${notesForActive.length})`
                          : 'Thêm ghi chú cho đồng nghiệp'}
                      </summary>
                      <ul>
                        {notesForActive.map((g, idx) => (
                          <li key={idx}>
                            <b>{g.ai}</b> <span className="mo text-xs">{fmtGio(g.luc)}</span>
                            <p>{g.noi}</p>
                          </li>
                        ))}
                      </ul>
                      {!isViewer ? (
                        <>
                          <label className="o mt-2">
                            <span className="an">Ghi chú</span>
                            <textarea
                              id="gcn"
                              rows={2}
                              maxLength={1000}
                              placeholder="Chỉ người trong hệ thống thấy, không vào báo cáo"
                              value={noteText}
                              onChange={(e) => setNoteText(e.target.value)}
                            />
                          </label>
                          <button
                            type="button"
                            className="nut"
                            id="gcg"
                            disabled={noteSending || !noteText.trim()}
                            onClick={() => void handleSendNote()}
                          >
                            {noteSending ? 'Đang gửi…' : 'Gửi ghi chú'}
                          </button>
                        </>
                      ) : null}
                    </details>
                  </div>
                ) : null}

                <p className="phim">
                  <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> chọn, <kbd>→</kbd> tiếp theo,{' '}
                  <kbd>←</kbd> trước
                </p>

                <div className="di">
                  <button
                    type="button"
                    className="nut"
                    id="lui"
                    disabled={mo === 0}
                    onClick={() => openFinding(mo - 1)}
                  >
                    Trước
                  </button>
                  {activeDecision && !isViewer && !laNguon(activeGroup) ? (
                    <button type="button" className="nut" id="boc" onClick={handleClearChoice}>
                      Bỏ chọn
                    </button>
                  ) : null}
                  <button type="button" className="chinh" id="tiep" onClick={handleNext}>
                    {remainCount - (activeDecision ? 0 : 1) > 0 || !activeDecision
                      ? 'Tiếp theo'
                      : 'Xem kết quả'}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </section>

        {/* Cột 3: Phụ lục đa sheet */}
        {cur && nen ? (
          <SheetPreviewPane
            key={dossierId}
            nen={nen}
            cur={cur}
            bang={bang}
            tab={tab}
            setTab={setTab}
            vs={vs}
            setVs={(v) => {
              setVs(v);
              vsRef.current = v;
              void runCompute(undefined, quyetRef.current, moRef.current, v, xemXongRef.current);
            }}
            onlyChanged={onlyChanged}
            setOnlyChanged={setOnlyChanged}
            remainingCount={remainCount}
            activeHasDecision={Boolean(activeDecision)}
            flashSeq={flashSeq}
            ds={ds}
            hasDecision={(x) => Boolean(getDecision(x))}
            onJumpFinding={(idx) => openFinding(idx)}
            onExportXlsx={() => void handleExportXlsx()}
            exporting={exporting}
            mobileActive={mobilePane === 3}
          />
        ) : (
          <section className={mobilePane === 3 ? 'cot mo1 p-6 text-sm text-ink-muted' : 'cot p-6 text-sm text-ink-muted'} id="c3">
            Đang nạp bản nháp phụ lục…
          </section>
        )}
      </main>

      {/* Thanh chuyển 3 phần trên mobile */}
      <nav id="day" aria-label="Chuyển phần">
        <button
          type="button"
          data-c="1"
          aria-pressed={mobilePane === 1}
          onClick={() => setMobilePane(1)}
        >
          Danh sách
        </button>
        <button
          type="button"
          data-c="2"
          aria-pressed={mobilePane === 2}
          onClick={() => setMobilePane(2)}
        >
          Quyết định
        </button>
        <button
          type="button"
          data-c="3"
          aria-pressed={mobilePane === 3}
          onClick={() => setMobilePane(3)}
        >
          Phụ lục
          <i id="dem3" hidden={totalSheetDiffCount === 0}>
            {totalSheetDiffCount}
          </i>
        </button>
      </nav>

      {/* Modal Nhật ký quyết định */}
      <Dialog open={showLogModal} onOpenChange={setShowLogModal}>
        <DialogContent className="max-w-[760px]">
          <DialogHeader>
            <DialogTitle>Nhật ký quyết định</DialogTitle>
            <DialogDescription>Lịch sử quyết định và lần ghi vào hệ thống của hồ sơ này.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-auto">
            {logLoading ? (
              <p className="mo">Đang lấy…</p>
            ) : logError ? (
              <p className="loi" role="alert">{logError}</p>
            ) : logRows.length === 0 ? (
              <p className="mo">Chưa có quyết định nào.</p>
            ) : (
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase text-ink-muted">
                    <th className="py-2 pr-3">Việc</th>
                    <th className="py-2">Người, giờ</th>
                  </tr>
                </thead>
                <tbody>
                  {logRows.map((o, i) => (
                    <tr key={i} className="border-b border-line align-top">
                      <td className="py-2.5 pr-3">
                        {o.viec === 'ghi' ? (
                          <>
                            <b>Ghi {o.so ?? 0} dòng vào hệ thống</b>
                            {o.xung_dot ? `, ${o.xung_dot} dòng bị trùng người sửa` : ''}
                          </>
                        ) : (
                          <>
                            {o.tieu_de || (o.viec === 'truoc_doi_nguon' ? 'Đổi nguồn bảng chi phí' : o.g)}
                            {o.sang ? (
                              <>
                                : <b>{o.sang}</b>
                              </>
                            ) : null}
                            {o.y ? (
                              <>
                                <br />
                                <span className="mo text-xs">{o.y}</span>
                              </>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        {o.ai}
                        <br />
                        <span className="mo text-xs">{fmtGio(o.luc)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="mt-4 flex justify-end">
            <button type="button" className="chinh" onClick={() => setShowLogModal(false)}>
              Đóng
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Xác nhận ghi vào hệ thống (#gdy) */}
      <Dialog
        open={showWriteModal}
        onOpenChange={(v) => {
          if (!v && !writeBusy) setShowWriteModal(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ghi {pendingWriteCount} quyết định vào hệ thống?</DialogTitle>
            <DialogDescription>
              Các quyết định sẽ được chép sang bảng Findings rồi n8n tự tính lại.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            {remainCount > 0
              ? `Còn ${remainCount} phát hiện chưa quyết nên phụ lục chính thức chưa xuất.`
              : 'Sau khi ghi, hệ thống tính lại và kiểm tra điều kiện xuất phụ lục.'}
          </p>
          {conLaiGhi > 0 ? (
            <p className="loi mt-2" role="alert" id="gl">
              Hệ thống đang tính lại phát hiện. Đã tạm khóa nút Ghi trong <strong>{nhanDemNguoc}</strong> để tránh gửi lặp
              {khoaGhi?.da_do_giay
                ? ` (lần đo trước xử lý xong trong khoảng ${khoaGhi.da_do_giay >= 60 ? `${Math.ceil(khoaGhi.da_do_giay / 60)} phút` : `${khoaGhi.da_do_giay} giây`}).`
                : '.'}
            </p>
          ) : writeError ? (
            <p className="loi mt-2" role="alert" id="gl">{writeError}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="nut"
              data-dong=""
              disabled={writeBusy}
              onClick={() => setShowWriteModal(false)}
            >
              Chưa ghi
            </button>
            {writeStaleCount > 0 && conLaiGhi === 0 ? (
              <>
                <button
                  type="button"
                  className="nut"
                  disabled={writeBusy}
                  onClick={() => {
                    setWriteStaleCount(0);
                    setWriteError('');
                    setShowWriteModal(false);
                    void loadDossier(true);
                  }}
                >
                  Tải lại hồ sơ
                </button>
                <button
                  type="button"
                  className="nut"
                  disabled={writeBusy}
                  onClick={() => void handleClearStaleDrafts()}
                >
                  {writeBusy ? 'Đang dọn…' : `Bỏ ${writeStaleCount} nháp cũ không khớp`}
                </button>
              </>
            ) : null}
            <button
              type="button"
              className="chinh"
              id="gdy"
              disabled={writeBusy || conLaiGhi > 0}
              onClick={() => void handleWriteSystem()}
            >
              {writeBusy
                ? 'Đang ghi…'
                : conLaiGhi > 0
                  ? `Tạm khóa (${nhanDemNguoc})`
                  : 'Ghi vào hệ thống'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Giải quyết Xung đột */}
      <ConflictModal
        open={showConflictModal}
        items={conflictItems}
        drafts={quyet}
        busy={conflictBusy}
        onKeepSheetsOne={(id) => void handleKeepSheetsOne(id)}
        onKeepAllSheets={() => void handleKeepAllSheets()}
        onOverwriteAll={() => void handleOverwriteAll()}
        onJumpFinding={(findingId) => {
          setShowConflictModal(false);
          const idx = dsRef.current.findIndex((x) => x.ids.includes(findingId));
          if (idx >= 0) openFinding(idx);
        }}
        onClose={() => setShowConflictModal(false)}
      />

      {/* Phiếu in A4 (#phieu) */}
      {showPhieu && cur ? (
        <PhieuInOverlay
          did={dossierId}
          tenDuAn={tenDuAn}
          lock={cur.lock}
          ds={ds}
          nhatKy={phieuLogs}
          remainingCount={remainCount}
          getDecision={getDecision}
          onClose={() => setShowPhieu(false)}
        />
      ) : null}
    </div>
  );
}
