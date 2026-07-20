import React, { useState, useEffect } from 'react';
import { useStoryDetailQuery } from '@/hooks/useStoryDetailQuery';
import { X, Loader2 } from 'lucide-react';
import { StoryDetailResponse } from '@/types/stories';

interface EditStoryModalProps {
  storyId: string;
  isOpen: boolean;
  onClose: () => void;
  storyData: StoryDetailResponse;
}

export function EditStoryModal({ storyId, isOpen, onClose, storyData }: EditStoryModalProps) {
  const { updateStoryMutation } = useStoryDetailQuery(storyId);
  const [title, setTitle] = useState(storyData.title);
  const [description, setDescription] = useState(storyData.description || '');

  useEffect(() => {
    setTitle(storyData.title);
    setDescription(storyData.description || '');
  }, [storyData, isOpen]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    try {
      await updateStoryMutation.mutateAsync({ title, description });
      onClose();
    } catch (error) {
      console.error('Failed to update story:', error);
    }
  };

  return (
    <dialog className={`modal ${isOpen ? 'modal-open' : ''}`}>
      <div className="modal-box">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-lg">Edit Story Details</h3>
          <button 
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleUpdate} className="space-y-4">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Title</legend>
            <input 
              type="text" 
              placeholder="Story Title" 
              className="input input-bordered w-full" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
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
              onClick={onClose}
              disabled={updateStoryMutation.isPending}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={updateStoryMutation.isPending || !title.trim() || (title === storyData.title && description === (storyData.description || ''))}
            >
              {updateStoryMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}
