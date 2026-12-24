import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface ToastItem {
  id: number;
  text: string;
}

interface ToastContextValue {
  notify: (text: string, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => undefined,
});

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const notify = useCallback((text: string, durationMs = 5000) => {
    setItems((prev) => {
      if (prev.some((x) => x.text === text)) return prev;
      const id = ++seq;
      setTimeout(() => {
        setItems((cur) => cur.filter((item) => item.id !== id));
      }, durationMs);
      return [...prev, { id, text }];
    });
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {/* Giữ nguyên id="tin" cho tương thích ngược bộ kiểm thử trình duyệt */}
      <div id="tin" role="status" aria-live="polite">
        {items.map((item) => (
          <p key={item.id}>{item.text}</p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
