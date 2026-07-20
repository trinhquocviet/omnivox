import type { Config } from 'vike/types';
import { StoriesHeaderActions } from './StoriesHeaderActions';

export default {
  ssr: false,
  title: 'Stories',
  description: 'Manage and curate your multi-clip audio sequences.',
  PageHeaderActions: StoriesHeaderActions
} satisfies Config;
