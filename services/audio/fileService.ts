/**
 * Audio File Service
 * 
 * Handles all file system operations for audio recordings.
 * This service is UI-agnostic and can be used in any project.
 */

import {
    deleteAsync,
    documentDirectory,
    getInfoAsync,
    makeDirectoryAsync,
    moveAsync,
    readAsStringAsync,
    writeAsStringAsync,
} from 'expo-file-system/legacy';
import type { AudioServiceConfig, Recording } from './types';

export class AudioFileService {
  private recordingsDir: string;
  private metadataFile: string;

  constructor(config?: AudioServiceConfig) {
    const baseDir = documentDirectory || '';
    this.recordingsDir = config?.recordingsDirectory || `${baseDir}recordings/`;
    this.metadataFile = config?.metadataFileName || `${baseDir}recordings_metadata.json`;
  }

  /**
   * Ensures the recordings directory exists
   */
  async ensureRecordingsDir(): Promise<void> {
    const dirInfo = await getInfoAsync(this.recordingsDir);
    if (!dirInfo.exists) {
      await makeDirectoryAsync(this.recordingsDir, { intermediates: true });
    }
  }

  /**
   * Loads all saved recordings from metadata file
   */
  async loadRecordings(): Promise<Recording[]> {
    try {
      await this.ensureRecordingsDir();
      const fileInfo = await getInfoAsync(this.metadataFile);
      if (!fileInfo.exists) {
        return [];
      }
      const content = await readAsStringAsync(this.metadataFile);
      const recordings = JSON.parse(content);
      return recordings.map((r: any) => ({
        ...r,
        createdAt: new Date(r.createdAt),
      }));
    } catch (error) {
      console.error('Error loading recordings:', error);
      return [];
    }
  }

  /**
   * Saves recording metadata to file
   */
  async saveRecordingMetadata(recordings: Recording[]): Promise<void> {
    try {
      await this.ensureRecordingsDir();
      await writeAsStringAsync(
        this.metadataFile,
        JSON.stringify(recordings, null, 2)
      );
    } catch (error) {
      console.error('Error saving metadata:', error);
      throw error;
    }
  }

  /**
   * Deletes a recording file
   */
  async deleteRecordingFile(uri: string): Promise<void> {
    try {
      const fileInfo = await getInfoAsync(uri);
      if (fileInfo.exists) {
        await deleteAsync(uri);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }

  /**
   * Moves a recording file to the recordings directory
   */
  async moveRecordingFile(fromUri: string, fileName: string): Promise<string> {
    try {
      await this.ensureRecordingsDir();
      const toUri = `${this.recordingsDir}${fileName}`;
      await moveAsync({
        from: fromUri,
        to: toUri,
      });
      return toUri;
    } catch (error) {
      console.error('Error moving recording file:', error);
      throw error;
    }
  }

  /**
   * Checks if a file exists
   */
  async fileExists(uri: string): Promise<boolean> {
    try {
      const fileInfo = await getInfoAsync(uri);
      return fileInfo.exists;
    } catch (error) {
      console.error('Error checking file existence:', error);
      return false;
    }
  }

  /**
   * Gets the recordings directory path
   */
  getRecordingsDirectory(): string {
    return this.recordingsDir;
  }
}
