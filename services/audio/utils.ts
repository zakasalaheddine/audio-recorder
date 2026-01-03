/**
 * Audio Service Utilities
 * 
 * Utility functions for the audio service.
 */

import { AudioFileService } from './fileService';

/**
 * Cleans up all temporary recordings
 * Call this on app start to remove temporary recordings from previous session
 * 
 * @example
 * ```typescript
 * import { cleanupTemporaryRecordings } from './services/audio';
 * 
 * // On app start
 * await cleanupTemporaryRecordings();
 * ```
 */
export async function cleanupTemporaryRecordings(): Promise<void> {
  const fileService = new AudioFileService();
  await fileService.cleanupTemporaryRecordings();
}
