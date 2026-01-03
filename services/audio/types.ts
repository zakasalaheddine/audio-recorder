/**
 * Audio Recording Service Types
 * 
 * This file contains all TypeScript types and interfaces used by the audio recording service.
 */

export interface Recording {
  id: string;
  uri: string;
  name: string;
  duration: number;
  createdAt: Date;
  isTemporary?: boolean; // If true, recording will be cleaned up when app closes
}

export interface RecordingMetadata {
  recordings: Recording[];
}

export interface RecordingOptions {
  preset?: 'low' | 'medium' | 'high';
  sampleRate?: number;
  numberOfChannels?: number;
  bitRate?: number;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  uri: string | null;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playingId: string | null;
}

export interface AudioServiceConfig {
  recordingsDirectory?: string;
  temporaryRecordingsDirectory?: string;
  metadataFileName?: string;
  temporaryMetadataFileName?: string;
}
