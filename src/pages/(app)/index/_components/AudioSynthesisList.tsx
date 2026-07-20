import { AudioCard } from '@/components/AudioCard';

interface AudioSynthesisListProps {
  items: any[];
}

export function AudioSynthesisList({ items }: AudioSynthesisListProps) {
  return items.map(item => (
    <AudioCard
      key={item.id}
      id={item.id}
      variant="synthesis"
      status={item.status}
      text={item.text}
      language={item.language}
      modelId={item.modelId}
      profileTitle={item.profileTitle}
      profileId={item.profileId}
      storyName={item.storyName}
      storyId={item.storyId}
      name={item.name}
      audioPath={item.outputPath}
      errorMessage={item.errorMessage}
      generationId={item.generationId || item.id}
      additionalSettings={item.additionalSettings}
    />
  ));
}
