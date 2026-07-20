import { GenerationStatus } from '@/types/synthesis';
import { save } from '@tauri-apps/plugin-dialog';
import { tauriCommands } from '@/config/tauri';
import { playAudio } from '@/utils/audio';
import { confirmAction } from '@/utils/dialog';
import { rpc } from '@/lib/rpc';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';

interface UseCardActionsProps {
  id: string;
  generationId?: string;
  status: GenerationStatus;
  text: string;
  language?: string;
  modelId?: string;
  profileId?: string | null;
  storyId?: string | null;
  name?: string | null;
  audioPath?: string | null | undefined;
  additionalSettings?: any;
}

export function useSynthesisActions(props: UseCardActionsProps) {
  const {
    id,
    generationId,
    status,
    text,
    language,
    modelId,
    profileId,
    storyId,
    name,
    audioPath,
    additionalSettings
  } = props;

  const isCompleted = status === GenerationStatus.Completed;
  const { deleteAudioSynthesis, invalidateSynthesesQuery } = useAudioSyntheses();
  const { enqueueTask, cancelTask } = useGenerationQueue();

  const handlePlay = () => {
    if (isCompleted && audioPath) {
      playAudio(audioPath, text || 'Generated Audio');
    }
  };

  const handleDownload = async () => {
    try {
      if (!audioPath) return;

      const savePath = await save({
        filters: [{
          name: 'Audio',
          extensions: ['wav']
        }],
        defaultPath: `generation_${id}.wav`
      });

      if (savePath) {
        await rpc(tauriCommands.downloadAudioSynthesis, { id, savePath });
      }
    } catch (e) {
      console.error('Failed to download:', e);
    }
  };

  const handleRegenerate = async () => {
    try {
      await rpc(tauriCommands.regenerateAudioSynthesis, { id });
      invalidateSynthesesQuery();
    } catch (e) {
      console.error('Failed to regenerate:', e);
    }
  };

  const handleDelete = async () => {
    await confirmAction('Are you sure you want to delete this generation?', () => deleteAudioSynthesis(id));
  };

  const handleCancel = () => {
    cancelTask(generationId || id);
  };

  return {
    handlePlay,
    handleDownload,
    handleRegenerate,
    handleDelete,
    handleCancel
  };
}
