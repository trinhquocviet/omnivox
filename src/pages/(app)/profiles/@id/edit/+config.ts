import type { Config } from 'vike/types';
import { EditProfileHeaderActions } from './EditProfileHeaderActions';

export default {
  prerender: false,
  title: 'Edit Profile',
  description: 'Update your voice profile settings.',
  PageHeaderActions: EditProfileHeaderActions
} satisfies Config;
