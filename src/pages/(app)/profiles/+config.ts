import type { Config } from 'vike/types';
import { ProfilesHeaderActions } from './ProfilesHeaderActions';

export default {
  title: 'Audio Profiles',
  description: 'Manage your voice cloning profiles.',
  PageHeaderActions: ProfilesHeaderActions
} satisfies Config;
