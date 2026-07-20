import { memo } from 'react';

interface SynthMetadataProps {
  language: string;
  profileTitle?: string;
  modelName?: string;
  storyName?: string;
}

const Separator = () => <span className="text-xs text-base-content/30 first-of-type:hidden">•</span>;

const BlockText = ({ text = '', prefix = '', className = '' }: { text: string, className: string, prefix?: string }) => {
  if (text.length === 0) return null;
  return (<>
    <Separator />
    <span className={className}>{(prefix.length > 0) ? `${prefix} ${text}` : text}</span>
  </>);
}

export const SynthMetadata = memo(function SynthMetadata({
  language,
  profileTitle,
  modelName,
  storyName,
}: SynthMetadataProps) {
  return (
    <div className="flex items-center gap-2 mb-2 flex-wrap">
      <BlockText text={language || ''} className="badge badge-ghost badge-xs uppercase" />
      <BlockText text={profileTitle || ''} className="text-xs text-base-content/70 font-medium" />
      <BlockText text={modelName || ''} className="text-xs text-base-content/70" />
      <BlockText text={storyName || ''} prefix="Story:" className="badge badge-primary badge-soft badge-xs font-bold" />
    </div>
  );
});
