/**
 * Audio File Service
 * 
 * Handles all file system operations for audio recordings.
 * This service is UI-agnostic and can be used in any project.
 */

import {
  cacheDirectory,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  moveAsync,
  readAsStringAsync,
  readDirectoryAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';
import type { AudioServiceConfig, Recording } from './types';

export class AudioFileService {
  private recordingsDir: string;
  private temporaryRecordingsDir: string;
  private metadataFile: string;
  private temporaryMetadataFile: string;

  constructor(config?: AudioServiceConfig) {
    const baseDir = documentDirectory || '';
    const cacheDir = cacheDirectory || '';
    this.recordingsDir = config?.recordingsDirectory || `${baseDir}recordings/`;
    this.temporaryRecordingsDir = config?.temporaryRecordingsDirectory || `${cacheDir}temporary_recordings/`;
    this.metadataFile = config?.metadataFileName || `${baseDir}recordings_metadata.json`;
    this.temporaryMetadataFile = config?.temporaryMetadataFileName || `${cacheDir}temporary_recordings_metadata.json`;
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
   * Ensures the temporary recordings directory exists
   */
  async ensureTemporaryRecordingsDir(): Promise<void> {
    const dirInfo = await getInfoAsync(this.temporaryRecordingsDir);
    if (!dirInfo.exists) {
      await makeDirectoryAsync(this.temporaryRecordingsDir, { intermediates: true });
    }
  }

  /**
   * Loads all saved recordings from metadata file (permanent recordings only)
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
        isTemporary: false, // Explicitly set to false for permanent recordings
      }));
    } catch (error) {
      console.error('Error loading recordings:', error);
      return [];
    }
  }

  /**
   * Loads all temporary recordings from metadata file
   */
  async loadTemporaryRecordings(): Promise<Recording[]> {
    try {
      await this.ensureTemporaryRecordingsDir();
      const fileInfo = await getInfoAsync(this.temporaryMetadataFile);
      if (!fileInfo.exists) {
        return [];
      }
      const content = await readAsStringAsync(this.temporaryMetadataFile);
      const recordings = JSON.parse(content);
      return recordings.map((r: any) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        isTemporary: true,
      }));
    } catch (error) {
      console.error('Error loading temporary recordings:', error);
      return [];
    }
  }

  /**
   * Loads all recordings (both permanent and temporary)
   */
  async loadAllRecordings(): Promise<Recording[]> {
    const permanent = await this.loadRecordings();
    const temporary = await this.loadTemporaryRecordings();
    return [...permanent, ...temporary];
  }

  /**
   * Saves recording metadata to file (permanent recordings)
   */
  async saveRecordingMetadata(recordings: Recording[]): Promise<void> {
    try {
      await this.ensureRecordingsDir();
      // Filter out temporary recordings
      const permanentRecordings = recordings.filter(r => !r.isTemporary);
      await writeAsStringAsync(
        this.metadataFile,
        JSON.stringify(permanentRecordings, null, 2)
      );
    } catch (error) {
      console.error('Error saving metadata:', error);
      throw error;
    }
  }

  /**
   * Saves temporary recording metadata to file
   */
  async saveTemporaryRecordingMetadata(recordings: Recording[]): Promise<void> {
    try {
      await this.ensureTemporaryRecordingsDir();
      // Filter to only temporary recordings
      const temporaryRecordings = recordings.filter(r => r.isTemporary);
      await writeAsStringAsync(
        this.temporaryMetadataFile,
        JSON.stringify(temporaryRecordings, null, 2)
      );
    } catch (error) {
      console.error('Error saving temporary metadata:', error);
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
   * Moves a recording file to the recordings directory (permanent)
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
   * Moves a recording file to the temporary recordings directory
   */
  async moveTemporaryRecordingFile(fromUri: string, fileName: string): Promise<string> {
    try {
      await this.ensureTemporaryRecordingsDir();
      const toUri = `${this.temporaryRecordingsDir}${fileName}`;
      await moveAsync({
        from: fromUri,
        to: toUri,
      });
      return toUri;
    } catch (error) {
      console.error('Error moving temporary recording file:', error);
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

  /**
   * Gets the temporary recordings directory path
   */
  getTemporaryRecordingsDirectory(): string {
    return this.temporaryRecordingsDir;
  }

  /**
   * Cleans up all temporary recordings (deletes files and metadata)
   */
  async cleanupTemporaryRecordings(): Promise<void> {
    try {
      // Load temporary recordings
      const temporaryRecordings = await this.loadTemporaryRecordings();
      
      // Delete all temporary recording files
      for (const recording of temporaryRecordings) {
        try {
          await this.deleteRecordingFile(recording.uri);
        } catch (error) {
          console.error(`Error deleting temporary recording ${recording.id}:`, error);
        }
      }

      // Clear temporary metadata file
      await this.ensureTemporaryRecordingsDir();
      await writeAsStringAsync(this.temporaryMetadataFile, JSON.stringify([], null, 2));

      // Optionally delete the temporary directory itself
      try {
        const dirInfo = await getInfoAsync(this.temporaryRecordingsDir);
        if (dirInfo.exists) {
          const files = await readDirectoryAsync(this.temporaryRecordingsDir);
          if (files.length === 0) {
            await deleteAsync(this.temporaryRecordingsDir, { idempotent: true });
          }
        }
      } catch (error) {
        // Ignore errors when cleaning up directory
        console.warn('Could not clean up temporary directory:', error);
      }
    } catch (error) {
      console.error('Error cleaning up temporary recordings:', error);
      throw error;
    }
  }

  /**
   * Converts a temporary recording to permanent (moves file and updates metadata)
   */
  async convertTemporaryToPermanent(recording: Recording): Promise<Recording> {
    try {
      if (!recording.isTemporary) {
        throw new Error('Recording is not temporary');
      }

      // Load current recordings
      const temporaryRecordings = await this.loadTemporaryRecordings();
      const permanentRecordings = await this.loadRecordings();

      // Remove from temporary list
      const updatedTemporary = temporaryRecordings.filter(r => r.id !== recording.id);
      await this.saveTemporaryRecordingMetadata(updatedTemporary);

      // Move file to permanent directory
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `recording-${timestamp}.m4a`;
      const newUri = await this.moveRecordingFile(recording.uri, fileName);

      // Create permanent recording
      const permanentRecording: Recording = {
        ...recording,
        uri: newUri,
        isTemporary: false,
      };

      // Add to permanent list
      permanentRecordings.unshift(permanentRecording);
      await this.saveRecordingMetadata(permanentRecordings);

      return permanentRecording;
    } catch (error) {
      console.error('Error converting temporary to permanent:', error);
      throw error;
    }
  }
}
