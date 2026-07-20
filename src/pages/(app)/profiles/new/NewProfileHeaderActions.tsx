import { Save } from 'lucide-react';

export function NewProfileHeaderActions() {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => { window.location.href = '/profiles'; }}
        className="btn btn-ghost rounded-full px-6"
      >
        Cancel
      </button>
      <button
        type="submit"
        form="create-profile-form"
        className="btn btn-primary rounded-full shadow-md shadow-primary/20"
      >
        <Save className="w-4" />
        Create
      </button>
    </div>
  );
}
