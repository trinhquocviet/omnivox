import { ComponentType } from 'react';
import vikeReact from 'vike-react/config';
import type { Config } from 'vike/types';

// Centralized type augmentation for custom Vike configurations
declare global {
  namespace Vike {
    interface Config {
      PageHeaderActions?: ComponentType;
    }
  }
}

export default {
  extends: [vikeReact],
  stream: true,
  prerender: true,
  meta: {
    description: {
      env: { server: true, client: true }
    },
    PageHeaderActions: {
      env: { server: true, client: true }
    }
  }
} satisfies Config;
