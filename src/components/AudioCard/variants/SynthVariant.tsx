import { memo } from 'react';
import { clsx } from 'clsx';
import { GenerationStatus, isProcessingStatus } from '@/types/synthesis';
import { SynthesisVariantProps } from '../types';
import { SynthesisActions } from '../actions/SynthesisActions';
import { useSynthesisActions } from '../_hooks/useSynthesisActions';
import { CardPlayButton } from '../_components/CardPlayButton';
import { SynthMetadata } from '../_components/SynthMetadata';

export const SynthVariant = memo(function SynthVariant(props: Omit<SynthesisVariantProps, 'variant'>) {
  const {
    id,
    status,
    text,
    language = 'en',
    modelId,
    profileTitle,
    profileId,
    storyName,
    storyId,
    name,
    audioPath,
    errorMessage,
    generationId,
    additionalSettings,
    className,
    style
  } = props;

  const isProcessing = isProcessingStatus(status);
  const isFailed = status === GenerationStatus.Failed;

  const actions = useSynthesisActions({
    id,
    generationId,
    status,
    text,
    language,
    modelId: modelId || '',
    profileId: profileId || null,
    storyId: storyId || null,
    name: name || null,
    audioPath: audioPath || null,
    additionalSettings
  });

  return (
    <div
      style={style}
      className={clsx(
        "group card card-sm card-border bg-base-100 p-4 flex flex-col sm:flex-row items-start gap-4 hover:shadow-md transition-shadow",
        {
          "opacity-75": isProcessing,
          "bg-error/10 border-error/30": isFailed
        },
        className
      )}
    >
      {isProcessing ? (
        <div className="flex flex-col items-center justify-center p-3 text-info w-12 flex-shrink-0">
          <span className="loading loading-spinner loading-sm text-info mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Wait</span>
        </div>
      ) : (
        <CardPlayButton
          status={status}
          onPlay={actions.handlePlay}
        />
      )}

      <div className="flex-1 min-w-0 w-full sm:w-auto mt-2 sm:mt-0">
        <SynthMetadata
          language={language || ''}
          profileTitle={profileTitle || ''}
          modelName={modelId || ''}
          storyName={storyName || ''}
        />

        <div className={clsx("bg-base-200/50 rounded-xl p-3 border border-base-300", { "opacity-70": isFailed })}>
          <p className="text-sm text-base-content select-text max-h-[3lh] overflow-y-auto custom-scrollbar leading-snug">
            {text}
          </p>
        </div>

        {isFailed && (
          <p className="text-[10px] text-error mt-2">
            {errorMessage || 'Generation failed. Please try again.'}
          </p>
        )}
      </div>
      <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <SynthesisActions
          status={status}
          onDownload={actions.handleDownload}
          onRegenerate={actions.handleRegenerate}
          onCancel={actions.handleCancel}
          onDelete={actions.handleDelete}
        />
      </div>
    </div>
  );
});
