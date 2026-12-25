import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FindingGroup } from '@/lib/findings-logic';
import {
  catChuoi,
  dsDoi,
  formatCellTable,
  laSheetSo,
  NOIBO_RE,
  tenTab,
  timTieuDe,
  type SheetDiff,
} from '@/lib/sheet-diff';
import type { WorkerKetQua } from '@/lib/schemas';
import { fmtVnd } from '@/lib/utils';

interface SheetPreviewPaneProps {
  nen: WorkerKetQua;
  cur: WorkerKetQua;
  bang: SheetDiff[];
  tab: number;
  setTab: (i: number) => void;
  vs: '0' | '1';
  setVs: (v: '0' | '1') => void;
  onlyChanged: boolean;
  setOnlyChanged: (v: boolean) => void;
  remainingCount: number;
  activeHasDecision: boolean;
  flashSeq: number;
  ds: FindingGroup[];
  hasDecision: (x: FindingGroup) => boolean;
  onJumpFinding: (idx: number) => void;
  onExportXlsx: () => void;
  exporting: boolean;
  mobileActive: boolean;
}

const TOTAL_CARDS: ReadonlyArray<[string, string]> = [
  ['cdt_total', 'Chủ đầu tư đề nghị'],
  ['verified_total', 'Sau thẩm tra'],
  ['no_phai_tra_total', 'Còn phải trả'],
  ['no_phai_thu_total', 'Phải thu hồi'],
];

export function SheetPreviewPane({
  nen,
  cur,
  bang,
  tab,
  setTab,
  vs,
  setVs,
  onlyChanged,
  setOnlyChanged,
  remainingCount,
  activeHasDecision,
  flashSeq,
  ds,
  hasDecision,
  onJumpFinding,
  onExportXlsx,
  exporting,
  mobileActive,
}: SheetPreviewPaneProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const toRef = useRef<HTMLDivElement | null>(null);

  const safeTab = tab >= 0 && bang[tab] ? tab : Math.max(0, bang.findIndex((b) => /Thẩm tra chi tiết/.test(b.ten)));
  const activeSheet = bang[safeTab];

  useEffect(() => {
    if (!flashSeq || !toRef.current) return;
    toRef.current.classList.remove('nhay');
    void toRef.current.offsetWidth;
    toRef.current.classList.add('nhay');
  }, [flashSeq]);

  const upper = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, [number, number]>());
  const [expanded, setExpanded] = useState(false);
  const [scale, setScale] = useState(1);
  const [width, setWidth] = useState(0);
  const positionKey = JSON.stringify([activeSheet?.ten, onlyChanged]);

  useLayoutEffect(() => {
    const view = scrollRef.current;
    const bar = upper.current;
    if (!view || !bar) return;
    const resize = () => {
      if (!view.clientWidth) return;
      setWidth(view.clientWidth);
      const track = bar.firstElementChild as HTMLElement | null;
      if (track) {
        track.style.width = `${view.scrollWidth - view.clientWidth + bar.clientWidth}px`;
      }
      bar.scrollLeft = view.scrollLeft;
    };
    resize();
    const watch = new ResizeObserver(resize);
    watch.observe(view);
    if (view.firstElementChild) watch.observe(view.firstElementChild);
    return () => watch.disconnect();
  }, [activeSheet, scale, width, cur.loi]);

  useLayoutEffect(() => {
    const view = scrollRef.current;
    if (!view || !view.clientWidth) return;
    const [left, top] = positions.current.get(positionKey) ?? [0, 0];
    view.scrollTo(left, top);
    if (upper.current) upper.current.scrollLeft = left;
  }, [positionKey, mobileActive, cur.loi]);

  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [expanded]);

  useEffect(() => {
    const tabBar = tabsRef.current;
    const btn = document.getElementById(`tab-${safeTab}`);
    if (!tabBar || !btn) return;
    if (
      btn.offsetLeft - tabBar.offsetLeft < tabBar.scrollLeft ||
      btn.offsetLeft - tabBar.offsetLeft + btn.offsetWidth > tabBar.scrollLeft + tabBar.clientWidth
    ) {
      tabBar.scrollLeft = btn.offsetLeft - tabBar.offsetLeft - 20;
    }
  }, [safeTab]);

  const diffVerified = (cur.lock.verified_total ?? 0) - (cur.lock.cdt_total ?? 0);

  const renderTable = () => {
    if (!activeSheet) return null;
    const s = activeSheet.s;
    const hd = timTieuDe(s);
    const widths: number[] = [];
    for (let c = 1; c <= s.max; c++) {
      widths.push(Math.round(Math.min(s.cols[c] ?? 9, 48) * 7.4) + 6);
    }
    if (window.innerWidth < 900 && hd && laSheetSo(activeSheet.ten) && widths[1] > 170) {
      widths[1] = 170;
    }

    const linkedFinding: Record<string, number> = {};
    ds.forEach((x, idx) => {
      if (hasDecision(x)) return;
      x.ids.forEach((id) => {
        const key = id.split('|').slice(2).join('|').replace(/^[^-]*-/, '').trim();
        if (key.length > 5) linkedFinding[key.toLowerCase().slice(0, 28)] = idx;
      });
    });

    const totalW = widths.reduce((a, b) => a + b, 0) || 400;
    const clientW = width || 700;
    const zoom = Math.max(window.innerWidth < 900 ? 0.88 : 0.74, Math.min(1.05, (clientW - 3) / totalW));

    const trElements: React.ReactNode[] = [];
    let skipped = 0;

    const flushSkipped = (keySuffix: string) => {
      if (skipped > 0) {
        trElements.push(
          <tr key={`skip-${keySuffix}`} className="nho">
            <td colSpan={s.max}>{skipped} dòng không đổi</td>
          </tr>
        );
        skipped = 0;
      }
    };

    activeSheet.r.forEach((rowDiff, rIdx) => {
      const isHeader = rowDiff.h === hd;
      if (onlyChanged && !rowDiff.d && !rowDiff.moi && !rowDiff.bo && !isHeader) {
        skipped++;
        return;
      }
      flushSkipped(String(rIdx));

      const cells: React.ReactNode[] = [];
      let colCursor = 1;

      for (const e of rowDiff.h.o) {
        if (e.c < colCursor) continue;
        while (colCursor < e.c) {
          cells.push(<td key={`empty-${rIdx}-${colCursor}`} />);
          colCursor++;
        }
        if (e.c > s.max) break;
        const cs = e.g ? Math.min(e.g[1], s.max - e.c + 1) : 1;
        const oldCell = rowDiff.d?.[e.c];
        const valueText = formatCellTable(e);
        const linkIdx =
          e.c === 2 && laSheetSo(activeSheet.ten)
            ? linkedFinding[e.t.toLowerCase().slice(0, 28)]
            : undefined;

        const cls = [
          e.k ? 'k' : '',
          e.c === 1 ? 'a' : '',
          e.c === 2 && cs === 1 && hd && laSheetSo(activeSheet.ten) && e.k ? 'ten' : '',
          oldCell ? 'd' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const oldFormatted = oldCell ? formatCellTable(oldCell) : '';

        cells.push(
          <td
            key={`c-${rIdx}-${e.c}`}
            className={cls}
            colSpan={cs}
            style={{
              textAlign: e.h === 'center' ? 'center' : e.n !== null || e.h === 'right' ? 'right' : 'left',
              fontWeight: e.b ? 700 : undefined,
              fontStyle: e.i ? 'italic' : undefined,
            }}
          >
            {oldCell && oldFormatted.length < 60 ? (
              <del>{oldFormatted || '(trống)'}</del>
            ) : null}
            {linkIdx !== undefined ? (
              <button
                type="button"
                className="co"
                data-f={linkIdx}
                title="Còn phát hiện chưa quyết ở dòng này"
                onClick={() => onJumpFinding(linkIdx)}
              >
                {valueText}
              </button>
            ) : (
              valueText
            )}
            {!rowDiff.bo && e.tep?.map((id, i) => (
              <a key={id} href={`https://drive.google.com/open?id=${encodeURIComponent(id)}`}
                target="_blank" rel="noopener noreferrer" className="ml-2 underline text-blue-700"
                aria-label={`Mở nguồn ${i + 1} của ${valueText} trên Drive`}>
                {e.tep?.length === 1 ? 'Nguồn' : `Nguồn ${i + 1}`}
              </a>
            ))}
          </td>
        );
        colCursor = e.c + cs;
      }

      trElements.push(
        <tr
          key={`row-${rIdx}`}
          className={isHeader ? 'hd' : rowDiff.moi ? 'moi' : rowDiff.bo ? 'bo' : ''}
        >
          {cells}
        </tr>
      );
    });
    flushSkipped('end');

    return (
      <table style={{ width: `${totalW}px`, zoom: zoom * scale }}>
        <colgroup>
          {widths.map((w, idx) => (
            <col key={idx} style={{ width: `${w}px` }} />
          ))}
        </colgroup>
        <tbody>{trElements}</tbody>
      </table>
    );
  };

  const summaryDiffs = activeSheet ? dsDoi(activeSheet) : [];

  return (
    <section className={mobileActive ? 'cot mo1' : 'cot'} id="c3" data-expanded={expanded} aria-label="Bản nháp phụ lục">
      <div className="pt" id="tong" aria-live="polite">
        {TOTAL_CARDS.map(([k, label]) => {
          const oldVal = nen.lock[k] ?? 0;
          const newVal = cur.lock[k] ?? 0;
          const changed = oldVal !== newVal;
          return (
            <div key={k} className={changed ? 'd' : ''}>
              <span>{label}</span>
              <strong className="so">{fmtVnd(newVal)}</strong>
              {changed ? (
                <del className="so">{fmtVnd(oldVal)}</del>
              ) : k === 'verified_total' ? (
                <span className="so">
                  {diffVerified
                    ? `${diffVerified > 0 ? 'tăng ' : 'giảm '}${fmtVnd(Math.abs(diffVerified))}`
                    : 'bằng đề nghị'}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="my-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="tpl" className="text-base font-bold">
          {remainingCount ? 'Bản nháp phụ lục' : 'Phụ lục, bản xem trước'}
        </h2>
        <select
          id="vs"
          aria-label="Tô vàng thay đổi do"
          className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm"
          value={vs}
          onChange={(e) => setVs(e.target.value as '0' | '1')}
        >
          <option value="1">Tô vàng: do phát hiện đang mở</option>
          <option value="0">Tô vàng: do mọi quyết định chưa ghi</option>
        </select>
      </div>

      {cur.canhBao && <div role="alert" className="hongpl">{cur.canhBao}</div>}
      {cur.loi ? (
        <div className="hongpl">
          <b>Chưa dựng được bản nháp</b>
          <p className="mt-1">{cur.loi}</p>
        </div>
      ) : (
        <>
          <div className="sheet-tools">
            <div className="flex items-center gap-2 py-1">
              <select
                aria-label="Chuyển bảng"
                className="min-w-0 flex-1 rounded border bg-surface p-1 text-sm"
                value={safeTab}
                onChange={(e) => setTab(+e.target.value)}
              >
                {bang.map((b, i) => (
                  <option key={b.ten} value={i}>
                    {tenTab(b.ten)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Thu phóng bảng"
                value={scale}
                className="rounded border bg-surface p-1 text-sm"
                onChange={(e) => setScale(+e.target.value)}
              >
                {[0.75, 1, 1.25, 1.5].map((v) => (
                  <option key={v} value={v}>
                    {v * 100}%
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="nut"
                aria-pressed={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? 'Thu lại' : 'Toàn màn hình'}
              </button>
            </div>
            <div className="sheet-nav">
              <button type="button" aria-label="Trượt thẻ sang trái" aria-controls="tabs"
                onClick={() => tabsRef.current?.scrollBy({ left: -200 })}>‹</button>
              <div id="tabs" ref={tabsRef} role="tablist" aria-label="Các bảng của phụ lục">
                {bang.map((b, i) => (
                  <button
                    key={b.ten}
                    type="button"
                    role="tab"
                    data-i={i}
                    id={`tab-${i}`}
                    aria-selected={i === safeTab}
                    aria-controls="to"
                    tabIndex={i === safeTab ? 0 : -1}
                    onKeyDown={(e) => {
                      const destMap: Record<string, number> = {
                        ArrowRight: (i + 1) % bang.length,
                        ArrowLeft: (i + bang.length - 1) % bang.length,
                        Home: 0,
                        End: bang.length - 1,
                      };
                      const dest = destMap[e.key];
                      if (dest === undefined) return;
                      e.preventDefault();
                      setTab(dest);
                      document.getElementById(`tab-${dest}`)?.focus();
                    }}
                    onClick={() => setTab(i)}
                  >
                    {tenTab(b.ten)}
                    {b.n > 0 && !NOIBO_RE.test(b.ten) ? <i>{b.n}</i> : null}
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Trượt thẻ sang phải" aria-controls="tabs"
                onClick={() => tabsRef.current?.scrollBy({ left: 200 })}>›</button>
            </div>
            <div
              className="sheet-top-scroll"
              ref={upper}
              aria-hidden="true"
              onScroll={(e) => {
                if (scrollRef.current) scrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
              }}
            >
              <div />
            </div>
          </div>

          <div id="to" ref={toRef} role="tabpanel" aria-labelledby={`tab-${safeTab}`}>
            {activeSheet && !NOIBO_RE.test(activeSheet.ten) ? (
              <ul className="doi" id="tom">
                {summaryDiffs.length > 0 ? (
                  <>
                    {summaryDiffs.slice(0, 6).map((d, idx) => (
                      <li key={idx} className="ct">
                        <span>{catChuoi(d.label)}</span>
                        <span className={d.newVal.length < 20 ? 'so' : ''}>
                          {d.oldVal && d.oldVal.length < 24 ? <del>{d.oldVal} </del> : null}
                          <b>{catChuoi(d.newVal || '(trống)')}</b>
                        </span>
                      </li>
                    ))}
                    <li className="mo">{summaryDiffs.length} chỗ đổi trong sheet này, tô vàng bên dưới</li>
                  </>
                ) : (
                  <li className="mo">
                    {vs === '1'
                      ? activeHasDecision
                        ? 'Lựa chọn này không đổi sheet đang xem.'
                        : 'Chọn một cách xử lý, chỗ đổi sẽ tô vàng ở đây.'
                      : 'Chưa có quyết định nào làm đổi sheet này.'}
                  </li>
                )}
              </ul>
            ) : null}

            <div
              className="cuon"
              id="cuon"
              ref={scrollRef}
              tabIndex={0}
              onScroll={(e) => {
                const { scrollLeft, scrollTop, clientWidth } = e.currentTarget;
                if (!clientWidth) return;
                positions.current.set(positionKey, [scrollLeft, scrollTop]);
                if (upper.current) upper.current.scrollLeft = scrollLeft;
              }}
              aria-label="Nội dung sheet"
            >
              {renderTable()}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  id="chi"
                  className="h-4 w-4 accent-[var(--sau)]"
                  checked={onlyChanged}
                  onChange={(e) => setOnlyChanged(e.target.checked)}
                />
                Chỉ hiện dòng đổi
              </label>
              <button
                type="button"
                className="nut"
                id="tai"
                hidden={Boolean(cur.loi)}
                disabled={exporting}
                onClick={onExportXlsx}
              >
                {exporting ? 'Đang tạo Excel…' : 'Tải bản nháp Excel'}
              </button>
            </div>
          </div>
        </>
      )}

      <p className="mt-2.5 text-xs text-ink-muted" id="nhan">
        {remainingCount
          ? `Còn ${remainingCount} phát hiện chưa quyết. Số tạm giữ như hiện có, câu chữ mang [CẦN KIỂM TRA].`
          : ''}
      </p>
    </section>
  );
}
