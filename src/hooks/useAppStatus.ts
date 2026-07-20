import { create, StoreApi } from 'zustand';
import { UnlistenFn } from '@tauri-apps/api/event';
import { listen } from '@tauri-apps/api/event';
import { ModelConfig } from '@/types/models';
import { tauriEvents, tauriCommands } from '@/config/tauri';
import { rpc } from '@/lib/rpc';

export interface EngineStatus {
  id: string;
  status: string; // 'ready' | 'downloading' | 'error' | 'not_downloaded'
}

export interface JobStatus {
  id: string;
  jobType: string;
  description: string;
}

export interface AppStatus {
  engines: EngineStatus[];
  activeJobs: JobStatus[];
}

export const SIDECAR_STATUS = {
  STARTING: 'starting',
  RUNNING: 'running',
  STOPPED: 'stopped',
  ERROR: 'error',
} as const;

export type SidecarStatusValue = typeof SIDECAR_STATUS[keyof typeof SIDECAR_STATUS];

export interface SidecarStatus {
  id: string;
  name: string;
  status: SidecarStatusValue;
  port?: number;
}

export type StatusEvent =
  | { type: 'JobStarted'; payload: JobStatus }
  | { type: 'JobCompleted'; payload: { id: string } }
  | { type: 'JobFailed'; payload: { id: string; error: string } }
  | { type: 'EngineStatusChanged'; payload: EngineStatus };

export type ModelProgressEvent = {
  id: string;
  status: string;
  progress: number;
};

interface AppStatusStore {
  engines: EngineStatus[];
  activeJobs: JobStatus[];
  sidecars: SidecarStatus[];
  models: ModelConfig[];
  audioQueueCount: number;
  isConnected: boolean;
  isConnecting: boolean;
  unlistenFn: UnlistenFn | null;
  unlistenModelFn: UnlistenFn | null;
  unlistenSidecarFn: UnlistenFn | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  getEngineStatus: (id: string) => string;
}

type StoreSet = StoreApi<AppStatusStore>['setState'];

async function setupAppStatusListener(set: StoreSet): Promise<UnlistenFn> {
  return await listen<StatusEvent>(tauriEvents.appStatus, (event) => {
    const payload = event.payload;

    set((state) => {
      if (payload.type === 'JobStarted') {
        const isGen = payload.payload.jobType === 'generation';
        return {
          activeJobs: [...state.activeJobs, payload.payload],
          audioQueueCount: isGen ? state.audioQueueCount + 1 : state.audioQueueCount
        };
      }
      if (payload.type === 'JobCompleted' || payload.type === 'JobFailed') {
        const job = state.activeJobs.find(j => j.id === payload.payload.id);
        const isGen = job?.jobType === 'generation';
        return {
          activeJobs: state.activeJobs.filter(j => j.id !== payload.payload.id),
          audioQueueCount: isGen ? Math.max(0, state.audioQueueCount - 1) : state.audioQueueCount
        };
      }
      if (payload.type === 'EngineStatusChanged') {
        const newEngines = [...state.engines];
        const idx = newEngines.findIndex(e => e.id === payload.payload.id);
        if (idx !== -1) {
          newEngines[idx] = payload.payload;
        } else {
          newEngines.push(payload.payload);
        }
        return { engines: newEngines };
      }
      return state;
    });
  });
}

async function setupModelProgressListener(set: StoreSet): Promise<UnlistenFn> {
  return await listen<ModelProgressEvent>(tauriEvents.modelProgress, (e) => {
    const payload = e.payload;
    set((state) => {
      const newModels = [...state.models];
      const idx = newModels.findIndex(m => m.id === payload.id);
      const model = newModels[idx];
      if (idx !== -1 && model) {
        newModels[idx] = {
          ...model,
          status: payload.status as any,
          downloadProgress: payload.progress
        };
        return { models: newModels };
      }
      return state;
    });
  });
}

async function setupSidecarStatusListener(set: StoreSet): Promise<UnlistenFn> {
  return await listen<SidecarStatus>(tauriEvents.sidecarStatus, (e) => {
    const payload = e.payload;
    set((state) => {
      const newSidecars = [...state.sidecars];
      const idx = newSidecars.findIndex(s => s.id === payload.id);
      if (idx !== -1) {
        newSidecars[idx] = payload;
      } else {
        newSidecars.push(payload);
      }
      return { sidecars: newSidecars };
    });
  });
}

export const useAppStatus = create<AppStatusStore>((set, get) => ({
  engines: [],
  activeJobs: [],
  sidecars: [],
  models: [],
  audioQueueCount: 0,
  isConnected: false,
  isConnecting: false,
  unlistenFn: null,
  unlistenModelFn: null,
  unlistenSidecarFn: null,

  connect: async () => {
    // Prevent multiple listeners due to race conditions (e.g. React Strict Mode)
    if (get().unlistenFn || get().isConnecting) return;
    
    set({ isConnecting: true });

    try {
      // 1. Fetch initial state
      const initialStatus = await rpc(tauriCommands.getAppStatus);

      let sidecars: SidecarStatus[] = [];
      try {
        sidecars = await rpc(tauriCommands.getSidecarStatus);
      } catch (e) {
        console.warn('Failed to fetch initial sidecar status:', e);
      }

      let models: ModelConfig[] = [];
      try {
        const result = await rpc(tauriCommands.getModels);
        models = result?.data || [];
      } catch (e) {
        console.warn('Failed to fetch initial models:', e);
      }

      set({
        engines: initialStatus.engines,
        activeJobs: initialStatus.activeJobs,
        audioQueueCount: initialStatus.activeJobs.filter((j: any) => j.jobType === 'generation').length,
        sidecars,
        models,
        isConnected: true
      });

      // 2. Listen for Tauri events
      const unlisten = await setupAppStatusListener(set);
      const unlistenModel = await setupModelProgressListener(set);
      const unlistenSidecar = await setupSidecarStatusListener(set);

      set({
        unlistenFn: unlisten,
        unlistenModelFn: unlistenModel,
        unlistenSidecarFn: unlistenSidecar
      });
    } catch (error) {
      console.error('Failed to connect to app status:', error);
      set({ isConnected: false });
    } finally {
      set({ isConnecting: false });
    }
  },

  disconnect: () => {
    const { unlistenFn, unlistenModelFn, unlistenSidecarFn } = get();
    if (unlistenFn) unlistenFn();
    if (unlistenModelFn) unlistenModelFn();
    if (unlistenSidecarFn) unlistenSidecarFn();
    set({ unlistenFn: null, unlistenModelFn: null, unlistenSidecarFn: null, isConnected: false });
  },

  getEngineStatus: (id: string) => {
    const engine = get().engines.find(e => e.id === id);
    return engine?.status || 'not_downloaded';
  }
}));
