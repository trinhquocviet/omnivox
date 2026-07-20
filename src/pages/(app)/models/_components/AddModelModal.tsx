import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAddDbModel } from '@/hooks/useModels';

import { addModelSchema, type AddModelFormData } from './AddModelModal.schema';

export function AddModelModal() {
  const { register, handleSubmit, formState: { errors, isValid } } = useForm<AddModelFormData>({
    resolver: zodResolver(addModelSchema),
    mode: 'onChange',
  });
  const addModelMutation = useAddDbModel();

  const closeDialog = () => {
    const dialog = document.getElementById('add-model-modal') as HTMLDialogElement | null;
    if (dialog) dialog.close();
  };

  const onSubmit = (data: AddModelFormData) => {
    const payload: { name: string; hfLink: string; description?: string } = {
      name: data.name,
      hfLink: data.hfLink,
    };
    if (data.description !== undefined) {
      payload.description = data.description;
    }
    addModelMutation.mutate(payload, {
      onSuccess: () => closeDialog()
    });
  };

  return (
    <dialog id="add-model-modal" className="modal">
      <div className="modal-box">
        <h3 className="font-bold text-lg mb-4">Add Model</h3>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Name</legend>
            <input
              {...register('name')}
              className="input input-bordered w-full"
              placeholder="Model name"
            />
            {errors.name && <p className="fieldset-label text-error">{errors.name.message}</p>}
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">HuggingFace Repo</legend>
            <input
              {...register('hfLink')}
              className="input input-bordered w-full"
              placeholder="e.g. https://huggingface.co/kjanh/KhanhTTS-OmniVoice"
            />
            {errors.hfLink && <p className="fieldset-label text-error">{errors.hfLink.message}</p>}
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Description (Optional)</legend>
            <textarea
              {...register('description')}
              className="textarea textarea-bordered h-24 resize-none w-full"
              placeholder="Description of the model..."
            />
          </fieldset>

          <div className="modal-action">
            <button
              type="button"
              onClick={closeDialog}
              className="btn rounded-full"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid || addModelMutation.isPending}
              className="btn btn-primary rounded-full"
            >
              {addModelMutation.isPending ? 'Adding...' : 'Add Model'}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop" onClick={closeDialog}>
        <button>close</button>
      </form>
    </dialog>
  );
}
