// Small in-app log so we can see WHY ads do not show (real AdMob error codes).
type Listener = () => void;

const lines: string[] = [];
const listeners = new Set<Listener>();
let toastText = '';

function notify(): void {
  listeners.forEach((l) => l());
}

export const adDebug = {
  log(msg: string): void {
    const t = new Date().toLocaleTimeString();
    lines.push(`${t}  ${msg}`);
    if (lines.length > 80) lines.shift();
    console.log('[ads]', msg);
    notify();
  },
  getLines(): string[] {
    return lines;
  },
  toast(msg: string): void {
    toastText = msg;
    notify();
    window.setTimeout(() => {
      if (toastText === msg) {
        toastText = '';
        notify();
      }
    }, 3500);
  },
  getToast(): string {
    return toastText;
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function errText(e: unknown): string {
  if (e instanceof Error) return e.message;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}
