export const QUEUES = {
  MEDIA_PROCESSING: 'media-processing',
  LYRICS_AI: 'lyrics-ai',
  NOTIFICATIONS: 'notifications',
  ANALYTICS: 'analytics',
  CLEANUP: 'cleanup',
} as const;

export const JOBS = {
  TRANSCODE_AUDIO: 'transcode-audio',
  RESIZE_IMAGE: 'resize-image',
  TRANSLATE_LYRICS: 'translate-lyrics',
  SEND_EMAIL: 'send-email',
  INCREMENT_PLAYS: 'increment-plays',
  PURGE_TEMP_MEDIA: 'purge-temp-media',
} as const;
