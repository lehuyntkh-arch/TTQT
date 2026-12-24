import type { HoSoChiTiet, QuyetDinh, WorkerKetQua } from './schemas';

interface WorkerRequest {
  id: number;
  ho_so?: HoSoChiTiet;
  quyet?: QuyetDinh[];
  file?: boolean;
}

interface WorkerResponse {
  id: number;
  kq?: WorkerKetQua | boolean;
  loi?: string;
}

type PendingEntry = {
  resolve: (value: WorkerKetQua | boolean) => void;
  reject: (err: Error) => void;
};

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, PendingEntry>();
const cache = new Map<string, Promise<WorkerKetQua>>();

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker('tho.js');
  worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
    const entry = pending.get(e.data.id);
    if (!entry) return;
    pending.delete(e.data.id);
    if (e.data.loi) {
      entry.reject(new Error(e.data.loi));
    } else {
      entry.resolve(e.data.kq ?? true);
    }
  };
  worker.onerror = () => {
    pending.forEach((entry) => {
      entry.reject(new Error('Không nạp được phần tính bản nháp. Tải lại trang.'));
    });
    pending.clear();
    worker = null;
  };
  return worker;
}

function send(msg: Omit<WorkerRequest, 'id'>): Promise<WorkerKetQua | boolean> {
  return new Promise((resolve, reject) => {
    const w = ensureWorker();
    const id = ++seq;
    pending.set(id, { resolve, reject });
    w.postMessage({ ...msg, id });
  });
}

export function clearWorkerCache(): void {
  cache.clear();
}

export async function workerLoadDossier(hoSo: HoSoChiTiet): Promise<void> {
  cache.clear();
  await send({ ho_so: hoSo });
}

export function workerCompute(quyet: QuyetDinh[]): Promise<WorkerKetQua> {
  const key = JSON.stringify(
    quyet
      .map((x) => [x.ids, x.status, x.y ?? '', x.noi_dung ?? '', x.so ?? null])
      .sort()
  );
  const existing = cache.get(key);
  if (existing) return existing;
  const promise = send({ quyet }).then((r) => r as WorkerKetQua);
  cache.set(key, promise);
  promise.catch(() => {
    cache.delete(key);
  });
  if (cache.size > 90) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  return promise;
}

export function workerExportXlsx(quyet: QuyetDinh[]): Promise<WorkerKetQua> {
  return send({ quyet, file: true }).then((r) => r as WorkerKetQua);
}
