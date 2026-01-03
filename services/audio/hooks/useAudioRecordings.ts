/**
 * React Hook for Managing Audio Recordings List
 * 
 * Provides a React-friendly interface to load and manage saved recordings.
 * 
 * @example
 * ```tsx
 * const {
 *   recordings,
 *   loadRecordings,
 *   deleteRecording,
 *   isLoading,
 * } = useAudioRecordings();
 * ```
 */

import { useEffect, useRef, useState } from 'react';
import {
    AudioFileService,
    type Recording,
} from '../index';

export interface UseAudioRecordingsReturn {
  recordings: Recording[];
  isLoading: boolean;
  error: Error | null;
  loadRecordings: () => Promise<void>;
  deleteRecording: (id: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
}

export function useAudioRecordings(): UseAudioRecordingsReturn {
  const fileServiceRef = useRef<AudioFileService>(new AudioFileService());
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadRecordings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const loadedRecordings = await fileServiceRef.current.loadRecordings();
      setRecordings(loadedRecordings);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load recordings');
      setError(error);
      console.error('Error loading recordings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRecording = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const recording = recordings.find((r) => r.id === id);
      if (!recording) {
        throw new Error('Recording not found');
      }

      await fileServiceRef.current.deleteRecordingFile(recording.uri);
      const updatedRecordings = recordings.filter((r) => r.id !== id);
      await fileServiceRef.current.saveRecordingMetadata(updatedRecordings);
      setRecordings(updatedRecordings);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete recording');
      setError(error);
      console.error('Error deleting recording:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshRecordings = async () => {
    await loadRecordings();
  };

  // Load recordings on mount
  useEffect(() => {
    loadRecordings();
  }, []);

  return {
    recordings,
    isLoading,
    error,
    loadRecordings,
    deleteRecording,
    refreshRecordings,
  };
}
