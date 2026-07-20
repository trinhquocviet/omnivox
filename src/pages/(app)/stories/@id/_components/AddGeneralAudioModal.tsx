// No need to import Generation
import { useMemo } from 'react';
import { Plus, X } from 'lucide-react';

export interface AddGeneralAudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableHistory: any[];
  onAdd: (payload: { audioSynthesisId: string; name: string }) => Promise<void>;
  isAdding: boolean;
}

export function AddGeneralAudioModal({
  isOpen,
  onClose,
  availableHistory,
  onAdd,
  isAdding
}: AddGeneralAudioModalProps) {
  if (!isOpen) return null;

  const hasAudios = useMemo(() => { return availableHistory.length > 0 }, [availableHistory]);

  return (
    <dialog className="modal modal-open">
      <div className="modal-box p-4 max-w-sm">
        <form method="dialog">
          <button type="button" className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4" onClick={onClose}>
            <X className="size-4" />
          </button>
        </form>
        <h3 className="font-bold text-lg mb-4">Add General Audio</h3>
        <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
          {!hasAudios && (
            <div className="text-sm opacity-50 text-center py-4">No available general audios.</div>
          )}
          {hasAudios && availableHistory.map(item => (
            <div key={item.id} className="flex items-center justify-between p-2 border border-base-300 rounded-lg bg-base-200/50">
              <div className="flex-1 min-w-0 pr-2">
                <p className="text-xs font-medium truncate">{item.name || item.text || 'Untitled'}</p>
                <p className="text-[10px] opacity-60">{item.modelName}</p>
              </div>
              <button
                className="btn btn-xs btn-circle btn-primary btn-soft"
                onClick={() => onAdd({
                  audioSynthesisId: item.id,
                  name: item.name || item.text || 'Untitled Audio'
                })}
                disabled={isAdding}
              >
                <Plus className="size-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}
