import type { SheetCell, SheetData, SheetRow, WorkerKetQua } from './schemas';
import { fmtVnd } from './utils';

export interface DiffRow {
  h: SheetRow;
  d?: Record<number, SheetCell> | null;
  moi?: boolean;
  bo?: boolean;
}

export interface SheetDiff {
  ten: string;
  s: SheetData;
  r: DiffRow[];
  n: number;
}

export interface DongDoiItem {
  label: string;
  oldVal: string;
  newVal: string;
  colName: string;
}

export const NOIBO_RE = /nội bộ/;
export const laSheetSo = (ten: string): boolean => ten !== 'Thong_Tin_Chung' && !NOIBO_RE.test(ten);

export function formatCell(e: SheetCell | undefined): string {
  if (!e) return '';
  if (e.n !== null && e.n !== undefined) {
    return e.n === 0 ? '0' : fmtVnd(e.n);
  }
  return e.t;
}

export function formatCellTable(e: SheetCell): string {
  return e.n === 0 ? '-' : formatCell(e);
}

export function tenTab(t: string): string {
  if (t === 'Thong_Tin_Chung') return 'Đoạn văn báo cáo';
  if (NOIBO_RE.test(t)) return 'Phát hiện (nội bộ)';
  return t
    .replace(/^BC-/, '')
    .replace('Phân bổ TS', 'Phân bổ tài sản')
    .replace('CPCT', 'Chi phí công trình')
    .replace(/^QĐ-(.*)$/, (_, b: string) => `${b} (kèm quyết định)`);
}

function khoaHang(h: SheetRow): string {
  const txt = h.o
    .filter((e) => e.t && e.c > 1)
    .map((e) => e.t)
    .join('|');
  if (txt) return txt;
  return h.o.map((e) => `${e.t}${e.n ?? ''}`).join('|');
}

export function soSheet(a: SheetData, b: SheetData): DiffRow[] {
  const A = a.hang;
  const B = b.hang;
  const n = A.length;
  const m = B.length;
  const ka = A.map(khoaHang);
  const kb = B.map(khoaHang);
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = ka[i] === kb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }

  const out: DiffRow[] = [];
  let i = 0;
  let j = 0;
  const x: SheetRow[] = [];
  const y: SheetRow[] = [];

  const cap = (p: SheetRow, q: SheetRow): DiffRow => {
    const d: Record<number, SheetCell> = {};
    q.o.forEach((e) => {
      const f: SheetCell =
        p.o.find((z) => z.c === e.c) ?? {
          c: e.c,
          t: '',
          n: null,
          b: 0,
          i: 0,
          h: '',
          k: 0,
          g: null,
        };
      if (f.t !== e.t || f.n !== e.n) d[e.c] = f;
    });
    // Một ô bị xóa hẳn cũng là thay đổi nội dung.
    p.o.forEach(e => {
      if (!q.o.some(z => z.c === e.c) && formatCell(e)) d[e.c] = e;
    });
    return { h: q, d: Object.keys(d).length ? d : null };
  };

  const xa = () => {
    while (x.length && y.length) {
      const p = x.shift();
      const q = y.shift();
      if (p && q) out.push(cap(p, q));
    }
    x.forEach((h) => out.push({ h, bo: true }));
    y.forEach((h) => out.push({ h, moi: true }));
    x.length = 0;
    y.length = 0;
  };

  while (i < n || j < m) {
    if (i < n && j < m && ka[i] === kb[j]) {
      xa();
      out.push(cap(A[i++], B[j++]));
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) {
      y.push(B[j++]);
    } else {
      x.push(A[i++]);
    }
  }
  xa();
  return out;
}

export function soBang(a: WorkerKetQua, b: WorkerKetQua): SheetDiff[] {
  return b.sheets.map((s) => {
    const p = a.sheets.find((z) => z.ten === s.ten);
    const r: DiffRow[] = p ? soSheet(p, s) : s.hang.map((h) => ({ h }));
    const n = r.reduce(
      (t, x) => t + (x.d ? Object.keys(x.d).length : x.moi || x.bo ? 1 : 0),
      0
    );
    return { ten: s.ten, s, r, n };
  });
}

export function timTieuDe(s: SheetData): SheetRow | undefined {
  return s.hang.find((h) => h.o.some((e) => /^(STT|TT)$/i.test(e.t.trim())));
}

function tenCot(t: string): string {
  if (/^(Gtrị sau Ttra|Giá trị thẩm tra)/.test(t)) return 'Giá trị thẩm tra';
  if (/^(CLTT|Chênh lệch)/.test(t)) return 'Chênh lệch';
  if (/^(Đã )?thanh toán/i.test(t)) return 'Đã thanh toán';
  if (/^(Gtrị QTCĐT|Giá trị quyết toán của CĐT)/.test(t)) return 'Chủ đầu tư đề nghị';
  if (/^Còn phải thanh toán/.test(t)) return 'Còn phải trả';
  return t;
}

export function dsDoi(b: SheetDiff): DongDoiItem[] {
  const hd = timTieuDe(b.s);
  const nhan = (r: DiffRow): string => {
    const e =
      r.h.o.find((z) => z.t && z.c > 1 && !/^[\d.,\s-]+$/.test(z.t)) ??
      r.h.o.find((z) => z.t);
    return e ? e.t : '';
  };
  const ct = (c: number): string => tenCot(hd?.o.find((e) => e.c === c)?.t ?? '');
  const out: DongDoiItem[] = [];

  b.r.forEach((r) => {
    if (r.d) {
      Object.keys(r.d).forEach((colKey) => {
        const colNum = Number(colKey);
        const l = nhan(r);
        const colName = ct(colNum);
        out.push({
          label: l + (colName && l !== colName ? `: ${colName.toLowerCase()}` : ''),
          oldVal: formatCell(r.d?.[colNum]),
          newVal: formatCell(r.h.o.find((e) => e.c === colNum)),
          colName,
        });
      });
    } else if (r.moi || r.bo) {
      out.push({
        label: r.moi ? 'Thêm đoạn' : 'Bỏ đoạn',
        oldVal: '',
        newVal: nhan(r),
        colName: '',
      });
    }
  });
  return out;
}

export function catChuoi(t: string, max = 140): string {
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export interface TacDongSummary {
  rows: DongDoiItem[];
  note: string;
  trichDan?: string[];
}

export function tinhTacDong(a: WorkerKetQua, b: WorkerKetQua): TacDongSummary {
  const diffTotal = (b.lock.verified_total ?? 0) - (a.lock.verified_total ?? 0);
  const tong = `Tổng thẩm tra ${
    diffTotal ? `${diffTotal > 0 ? 'tăng' : 'giảm'} ${fmtVnd(Math.abs(diffTotal))}` : 'giữ nguyên'
  }.`;

  if (a.loi || b.loi) {
    return {
      rows: [],
      note: `${b.loi && !a.loi ? 'Chọn cách này thì bản nháp phụ lục chưa dựng được. ' : ''}${tong}`,
    };
  }

  const B = soBang(a, b);
  const trichDan = !diffTotal ? trichCauChu(B) : [];
  const sheetsChanged = B.filter((x) => laSheetSo(x.ten) && x.n > 0);
  if (sheetsChanged.length) {
    const target =
      sheetsChanged.find((x) => /Thẩm tra chi tiết/.test(x.ten)) ?? sheetsChanged[0];
    const lines = dsDoi(target)
      .filter((d) => d.colName !== 'Chênh lệch')
      .slice(0, 2);
    const totalCells = sheetsChanged.reduce((t, x) => t + x.n, 0);
    return {
      rows: lines, trichDan,
      note: `${totalCells} ô đổi trong ${sheetsChanged.length} bảng. ${tong}`,
    };
  }

  return {
    rows: [], trichDan,
    note: trichDan.length ? 'Số tiền giữ nguyên.' : 'Phụ lục giữ nguyên.',
  };
}

function trichCauChu(B: SheetDiff[]): string[] {
  const ttc = B.find((x) => x.ten === 'Thong_Tin_Chung');
  const trichDan: string[] = [];
  for (const { h, d, moi, bo } of ttc?.r ?? []) {
    const text = (v: string) => v.replace(/\s+/g, ' ').trim();
    if (moi || bo) {
      const dong = text(h.o.map(formatCell).join(' '));
      if (dong) trichDan.push((moi ? 'Thêm: ' : 'Bỏ: ') + catChuoi(dong, 120));
    } else if (d) {
      for (const [col, old] of Object.entries(d)) {
        const a = text(formatCell(old));
        const b = text(formatCell(h.o.find(e => e.c === Number(col))));
        if (a === b) continue;
        let i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        const start = Math.max(0, i - 24);
        const gon = (v: string) => (start ? '…' : '') + catChuoi(v.slice(start), 64);
        trichDan.push(!a ? 'Thêm: ' + gon(b) : !b ? 'Bỏ: ' + gon(a) : 'Đổi: ' + gon(a) + ' → ' + gon(b));
        if (trichDan.length === 3) break;
      }
    }
    if (trichDan.length === 3) break;
  }
  return trichDan;
}
