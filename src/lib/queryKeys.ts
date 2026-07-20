export const queryKeys = {
  models: {
    all: () => ['models'] as const,
  },
  profiles: {
    all: () => ['profiles'] as const,
    byId: (id: string) => ['profiles', id] as const,
  },
  audioSyntheses: {
    all: () => ['audio-syntheses'] as const,
  },
  generations: {
    all: () => ['generations'] as const,
  },
  stories: {
    all: () => ['stories'] as const,
    byId: (id: string) => ['story', id] as const,
    resources: (storyId: string) => ['story-resources', storyId] as const,
  },
} as const;
