import { Plus } from 'lucide-react';

export function ModelsHeaderActions() {
  return (
    <div className="flex items-center gap-4">
      <button
        className="btn btn-primary rounded-full shadow-md shadow-primary/20"
        onClick={() => {
          const modal = document.getElementById('add-model-modal') as HTMLDialogElement | null;
          if (modal) modal.showModal();
        }}
      >
        <Plus className="w-4" /> Add Model
      </button>
    </div>
  );
}
