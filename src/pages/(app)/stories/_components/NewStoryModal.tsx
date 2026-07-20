import { useState, useRef, useCallback } from 'react';
import { useCreateStoryMutation } from '@/hooks/useStoriesQuery';
import { navigate } from 'vike/client/router';
import { X, Loader2 } from 'lucide-react';

export function NewStoryModal() {
  const createStoryMutation = useCreateStoryMutation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  const closeDialog = useCallback(() => {
    if (dialogRef.current) {
      dialogRef.current.close();
    }
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const newStory = await createStoryMutation.mutateAsync({ title, description });
      setTitle('');
      setDescription('');
      closeDialog();
      navigate(`/stories/${newStory.id}`);
    } catch (error) {
      console.error('Failed to create story:', error);
    }
  };

  return (
    <dialog ref={dialogRef} id="new-story-modal" className="modal">
      <div className="modal-box">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-lg">Create New Story</h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={closeDialog}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Title</legend>
            <input
              type="text"
              placeholder="Story Title"
              className="input input-bordered w-full"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Description</legend>
            <textarea
              className="textarea textarea-bordered w-full h-24"
              placeholder="What is this story about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            ></textarea>
          </fieldset>

          <div className="modal-action">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeDialog}
              disabled={createStoryMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={createStoryMutation.isPending || !title.trim()}
            >
              {createStoryMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Create Story
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={closeDialog}>close</button>
      </form>
    </dialog>
  );
}
