import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dismissToast } from '../../store/slices/uiSlice';

export default function ToastStack() {
  const toasts = useSelector((state) => state.ui.toasts);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((t) =>
      setTimeout(() => {
        dispatch(dismissToast(t.id));
      }, 4200)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (!toasts.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-5"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-success'
            : t.tone === 'error'
            ? 'text-danger'
            : 'text-accent';

        return (
          <div
            key={t.id}
            className="animate-fade-up flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink shadow-lg"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dispatch(dismissToast(t.id))}
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-muted transition hover:bg-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
