import type { z } from 'zod';

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

type UnauthorizedListener = (message: string) => void;
let onUnauthorized: UnauthorizedListener | null = null;

export function setUnauthorizedListener(fn: UnauthorizedListener | null): void {
  onUnauthorized = fn;
}

async function request<T>(
  path: string,
  body: unknown | undefined,
  schema?: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers:
        body === undefined
          ? {}
          : {
              'content-type': 'application/json',
              'x-ttqt': '1',
            },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại.', 0);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = { loi: `Máy chủ trả lời lạ (${response.status}).` };
  }

  if (!response.ok) {
    const errMsg =
      data && typeof data === 'object' && 'loi' in data && typeof (data as { loi?: unknown }).loi === 'string'
        ? (data as { loi: string }).loi
        : `Lỗi ${response.status}`;
    if (response.status === 401 && onUnauthorized && path !== 'dang-nhap' && path !== 'toi') {
      onUnauthorized(errMsg);
    }
    throw new ApiError(errMsg, response.status, data);
  }

  if (schema) {
    const parsed = schema.safeParse(data);
    if (parsed.success) return parsed.data;
    return data as T;
  }
  return data as T;
}

export function apiGet<T>(path: string, schema?: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  return request<T>(path, undefined, schema);
}

export function apiPost<T>(
  path: string,
  body: unknown,
  schema?: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  return request<T>(path, body, schema);
}

// Máy chủ cũ chưa trả danh mục tệp. Vẫn đọc được hồ sơ bằng mã nguồn.
export function danhMucTep(h: import('./schemas').HoSoChiTiet) {
  return Array.isArray(h.index_manifest) ? h.index_manifest : [];
}
