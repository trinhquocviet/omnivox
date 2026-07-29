export const tauriCommands = {
  // Status
  getAppStatus: 'get_app_status',
  getSidecarStatus: 'get_sidecar_status',
  getModels: 'get_models',
  loadOmnivoice: 'load_omnivoice',
  unloadOmnivoice: 'unload_omnivoice',
  checkSystemStatus: 'check_system_status',
  downloadServer: 'download_server',
  initDbIfMissing: 'init_db_if_missing',
  restartApp: 'restart_app',

  // Profiles
  getProfiles: 'get_profiles',
  createProfile: 'create_profile',
  deleteProfile: 'delete_profile',
  getProfile: 'get_profile',
  updateProfile: 'update_profile',

  // Generations
  getGenerations: 'get_generations',
  getAudioSyntheses: 'get_audio_syntheses',
  createAudioSynthesis: 'create_audio_synthesis',
  regenerateAudioSynthesis: 'regenerate_audio_synthesis',
  getAudioSynthesisById: 'get_audio_synthesis_by_id',
  deleteAudioSynthesis: 'delete_audio_synthesis',
  cancelAudioSynthesis: 'cancel_audio_synthesis',
  downloadAudioSynthesis: 'download_audio_synthesis',

  // Audio
  readAudioFile: 'read_audio_file',
  getAudioDurationMs: 'get_audio_duration_ms',

  // Custom Models
  addModel: 'add_model',
  deleteModel: 'delete_model',
  getModelsList: 'get_models_list',

  // Stories
  getStories: 'get_stories',
  createStory: 'create_story',
  getStory: 'get_story',
  updateStory: 'update_story',
  deleteStory: 'delete_story',
  addStoryClip: 'add_story_clip',
  removeStoryClip: 'remove_story_clip',
  reorderStoryClips: 'reorder_story_clips',
  buildStory: 'build_story',
  exportStory: 'export_story',
  getStoryResources: 'get_story_resources',
  addStoryResource: 'add_story_resource',
  removeStoryResource: 'remove_story_resource',

  // Logger
  trackAction: 'track_action',
  getInitialLogs: 'get_initial_logs',
} as const;

export const tauriEvents = {
  appStatus: 'app_status',
  modelProgress: 'model_progress',
  sidecarStatus: 'sidecar_status',
  downloadServerProgress: 'download_server_progress',
  downloadProgress: 'download_progress',
  downloadComplete: 'download_complete',
  downloadError: 'download_error',
  generationProgress: 'generation_progress',
  generationComplete: 'generation_complete',
  generationError: 'generation_error',
  logEmitted: 'log_emitted',
} as const;
