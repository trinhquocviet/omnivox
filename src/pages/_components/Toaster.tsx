import { memo, useCallback } from 'react';
import { X } from 'lucide-react';
import toast, { useToaster, resolveValue, Toast, ToastType, ToastPosition } from 'react-hot-toast/headless';
import clsx from 'clsx';

interface ToastItemProps {
  toastData: Toast;
}

const getAlertClass = (type: ToastType): string => {
  const alertClasses: Record<string, string> = {
    success: 'alert-success',
    error: 'alert-error',
  };
  return alertClasses[type] || 'alert-info';
};

const getPositionClass = (position: ToastPosition = 'bottom-right'): string => {
  const positionClasses: Record<string, string> = {
    'top-left': 'top-4 left-4 items-start',
    'top-center': 'top-4 left-1/2 -translate-x-1/2 items-center',
    'top-right': 'top-4 right-4 items-end',
    'bottom-left': 'bottom-4 left-4 items-start',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2 items-center',
    'bottom-right': 'bottom-4 right-4 items-end',
  };
  return positionClasses[position] || 'bottom-4 right-4 items-end';
};

const ToastItem = memo(function ToastItem({ toastData }: ToastItemProps) {
  const handleDismiss = useCallback(() => {
    toast.dismiss(toastData.id);
  }, [toastData.id]);

  return (
    <div
      className={clsx(
        'alert shadow-lg flex items-center justify-between',
        getAlertClass(toastData.type)
      )}
      {...toastData.ariaProps}
    >
      <span className="text-sm font-medium">
        {resolveValue(toastData.message, toastData)}
      </span>
      <button
        onClick={handleDismiss}
        className="btn btn-sm btn-circle btn-ghost"
        aria-label="Close notification"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
});

export function Toaster() {
  const { toasts, handlers } = useToaster();
  const { startPause, endPause } = handlers;

  const toastsByPosition = toasts.reduce((acc, currentToast) => {
    const position = currentToast.position || 'bottom-right';
    if (!acc[position]) {
      acc[position] = [];
    }
    acc[position].push(currentToast);
    return acc;
  }, {} as Record<string, Toast[]>);

  return (
    <>
      {Object.entries(toastsByPosition).map(([position, positionToasts]) => (
        <div
          key={position}
          className={clsx(
            'fixed flex flex-col gap-2 z-[60]',
            getPositionClass(position as ToastPosition)
          )}
          onMouseEnter={startPause}
          onMouseLeave={endPause}
        >
          {positionToasts.map((t) => (
            t.visible && <ToastItem key={t.id} toastData={t} />
          ))}
        </div>
      ))}
    </>
  );
}
