import { ModelCard } from './ModelCard';
import { ModelConfig } from '@/types/models';
import { ModelCardLoading } from './ModelCard/ModelCard.loading';

export function ModelList({ models, isLoading }: { models: ModelConfig[], isLoading?: boolean }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-6 w-full">
        {Array.from({ length: 4 }).map((_, index) => (
          <ModelCardLoading key={`skeleton-${index}`} />
        ))}
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-base-100 rounded-3xl border border-base-200 border-dashed">
        <div className="text-base-content/50">No models available.</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 w-full">
      {models.map((model) => (
        <ModelCard key={model.id} model={model} />
      ))}
    </div>
  );
}
