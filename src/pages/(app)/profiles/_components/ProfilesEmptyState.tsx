import { Users } from 'lucide-react';

export function ProfilesEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center p-16 text-center col-span-full w-full">
      <div className="w-16 h-16 bg-base-200 rounded-full flex items-center justify-center mb-4">
        <Users className="size-8 text-primary/50" />
      </div>
      <h3 className="text-xl font-semibold mb-2">No profiles created yet</h3>
      <p className="text-base-content/60 max-w-md">
        Start creating your first voice clone profile by uploading reference audios.
      </p>
    </div>
  );
}
