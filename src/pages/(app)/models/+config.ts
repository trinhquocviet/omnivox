import type { Config } from 'vike/types';
import { ModelsHeaderActions } from './ModelsHeaderActions';

export default {
  title: 'Model Management',
  description: 'Download and manage your local inference models.',
  PageHeaderActions: ModelsHeaderActions
} satisfies Config;
