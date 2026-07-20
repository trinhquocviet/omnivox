import { AudioLines } from 'lucide-react';

export function SynthesesEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center p-16 text-center">
      <div className="w-16 h-16 bg-base-200 rounded-full flex items-center justify-center mb-4">
        <AudioLines className="size-8 text-primary/50" />
      </div>
      <h3 className="text-xl font-semibold mb-2">No syntheses created yet</h3>
      <p className="text-base-content/60 max-w-md">
        Start generating audio by entering text and selecting a voice profile.
      </p>
    </div>
  );
}
