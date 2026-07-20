import { Play, Edit2, Trash2 } from 'lucide-react';
import { Profile } from '@/types/audio-clone';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';
import { api } from '@/config/api';
import clsx from 'clsx';

interface ProfileBoxProps {
  profile: Profile;
  isSelected?: boolean;
  onSelect?: ((profile: Profile) => void) | undefined;
  onEdit?: ((profile: Profile) => void) | undefined;
  onDelete?: ((profile: Profile) => void) | undefined;
  hideActions?: boolean;
}

const renderBadge = (text?: string) => {
  if (!text) return null;
  return (
    <div className="badge badge-ghost badge-sm rounded-md">
      {text}
    </div>
  );
}

export function ProfileBox({
  profile,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  hideActions = false
}: ProfileBoxProps) {
  const { showPlayer, play } = useAudioPlayerStore();

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rawPath = api.getProfileAudio(profile.id);
    const title = profile.title || 'undefined';
    showPlayer(rawPath, title, { autoStart: true, autoClose: true });
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit?.(profile);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.(profile);
  };

  const lang = profile.languageShortCode || profile.language || 'Undefined';
  const { title = ' ', refText = '', instruct = '', modelId = '', model } = profile;
  const modelName = model?.name || modelId || '';

  return (
    <div
      className={clsx(
        'card card-compact bg-base-100 cursor-pointer group transition-all duration-300 border relative overflow-hidden',
        {
          'border-primary/30 shadow-md': isSelected,
          'border-base-content/5 shadow-sm hover:shadow-md hover:border-base-content/10': !isSelected
        }
      )}
      onClick={() => onSelect?.(profile)}
    >
      <div className="card-body p-4 sm:p-5">
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <p className="text-md font-medium truncate pr-3">
              {title}
            </p>
          </div>

          {refText && (
            <p className="text-xs text-base-content/50 italic font-bold line-clamp-2">
              &ldquo;
              <span className="font-normal">{refText}</span>
              &rdquo;
            </p>
          )}

          <div className="flex gap-2 shrink-0">
            {renderBadge(lang)}
            {renderBadge(modelName)}
          </div>
        </div>

        {/* Floating Play Button - Top Right */}
        <button
          className="absolute top-3 right-3 btn btn-circle btn-sm border-none bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary z-10 shadow-sm"
          onClick={handlePlay}
          title="Play reference audio"
        >
          <Play size={16} className="ml-0.5" />
        </button>

        {/* Floating Actions - Bottom Right */}
        {!hideActions && (
          <div className={clsx(
            "absolute bottom-3 right-3 flex items-center bg-base-200/90 backdrop-blur-sm rounded-full px-2 py-1 shadow-sm gap-1 transition-opacity duration-200 z-10",
            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}>
            {onEdit && (
              <button
                className="btn btn-circle btn-xs btn-ghost text-base-content/70 hover:text-primary hover:bg-primary/10"
                onClick={handleEdit}
                title="Edit profile"
              >
                <Edit2 className="size-3.5" />
              </button>
            )}

            {/* {onDownload && (
              <button
                className="btn btn-circle btn-xs btn-ghost text-base-content/70 hover:text-primary hover:bg-primary/10"
                onClick={handleDownload}
                title="Download profile audio"
              >
                <Download className="size-3.5" />
              </button>
            )} */}

            {onDelete && (
              <button
                className="btn btn-circle btn-xs btn-ghost text-base-content/70 hover:text-error hover:bg-error/10"
                onClick={handleDelete}
                title="Delete profile"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
