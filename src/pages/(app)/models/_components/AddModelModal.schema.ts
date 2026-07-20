import { z } from 'zod';

export const addModelSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  hfLink: z.string().regex(
    /^(?:https?:\/\/huggingface\.co\/)?([\w-]+\/[\w-]+)(?:\/.*)?$/,
    'Must be a valid HuggingFace URL (e.g., https://huggingface.co/user/repo) or ID (user/repo)'
  ).transform((val): string => {
    const match = val.match(/^(?:https?:\/\/huggingface\.co\/)?([\w-]+\/[\w-]+)(?:\/.*)?$/);
    return match && match[1] ? match[1] : val;
  }),
});

export type AddModelFormData = z.infer<typeof addModelSchema>;
