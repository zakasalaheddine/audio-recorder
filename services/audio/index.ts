/**
 * Audio Service - Main Export
 * 
 * This module provides a complete audio recording and playback service
 * that is UI-agnostic and can be used in any project.
 * 
 * The service is completely self-contained - just copy the entire 'audio' folder
 * to your project and import from it.
 * 
 * @example Using Services Directly
 * ```typescript
 * import { AudioFileService, createRecordingService, createPlaybackService } from './services/audio';
 * import { useAudioRecorder, RecordingPresets } from 'expo-audio';
 * 
 * const fileService = new AudioFileService();
 * const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
 * const recordingService = createRecordingService(recorder, fileService);
 * 
 * await recordingService.startRecording();
 * ```
 * 
 * @example Using React Hooks
 * ```typescript
 * import { useAudioRecording, useAudioPlayback, useAudioRecordings } from './services/audio';
 * 
 * function MyComponent() {
 *   const recording = useAudioRecording();
 *   const playback = useAudioPlayback();
 *   const recordings = useAudioRecordings();
 *   
 *   return <Button onPress={recording.startRecording}>Record</Button>;
 * }
 * ```
 */

// Core Services
export * from './fileService';
export * from './playbackService';
export * from './recordingService';
export * from './types';

// Utilities
export * from './utils';

// React Hooks (optional - only needed if using React)
export * from './hooks';

