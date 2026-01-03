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
  temporaryRecordings: Recording[];
  isLoading: boolean;
  error: Error | null;
  loadRecordings: () => Promise<void>;
  loadTemporaryRecordings: () => Promise<void>;
  loadAllRecordings: () => Promise<void>;
  deleteRecording: (id: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
  cleanupTemporaryRecordings: () => Promise<void>;
  convertTemporaryToPermanent: (recording: Recording) => Promise<Recording>;
}

export function useAudioRecordings(): UseAudioRecordingsReturn {
  const fileServiceRef = useRef<AudioFileService>(new AudioFileService());
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [temporaryRecordings, setTemporaryRecordings] = useState<Recording[]>([]);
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

  const loadTemporaryRecordings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const loadedRecordings = await fileServiceRef.current.loadTemporaryRecordings();
      setTemporaryRecordings(loadedRecordings);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load temporary recordings');
      setError(error);
      console.error('Error loading temporary recordings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAllRecordings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const allRecordings = await fileServiceRef.current.loadAllRecordings();
      const permanent = allRecordings.filter(r => !r.isTemporary);
      const temporary = allRecordings.filter(r => r.isTemporary);
      setRecordings(permanent);
      setTemporaryRecordings(temporary);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load all recordings');
      setError(error);
      console.error('Error loading all recordings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRecording = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Check both permanent and temporary recordings
      const recording = recordings.find((r) => r.id === id) || temporaryRecordings.find((r) => r.id === id);
      if (!recording) {
        throw new Error('Recording not found');
      }

      await fileServiceRef.current.deleteRecordingFile(recording.uri);
      
      if (recording.isTemporary) {
        const updatedRecordings = temporaryRecordings.filter((r) => r.id !== id);
        await fileServiceRef.current.saveTemporaryRecordingMetadata(updatedRecordings);
        setTemporaryRecordings(updatedRecordings);
      } else {
        const updatedRecordings = recordings.filter((r) => r.id !== id);
        await fileServiceRef.current.saveRecordingMetadata(updatedRecordings);
        setRecordings(updatedRecordings);
      }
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
    await loadAllRecordings();
  };

  const cleanupTemporaryRecordings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      await fileServiceRef.current.cleanupTemporaryRecordings();
      setTemporaryRecordings([]);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to cleanup temporary recordings');
      setError(error);
      console.error('Error cleaning up temporary recordings:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const convertTemporaryToPermanent = async (recording: Recording): Promise<Recording> => {
    try {
      setIsLoading(true);
      setError(null);
      
      if (!recording.isTemporary) {
        throw new Error('Recording is not temporary');
      }

      const permanentRecording = await fileServiceRef.current.convertTemporaryToPermanent(recording);
      
      // Update state
      const updatedTemporary = temporaryRecordings.filter((r) => r.id !== recording.id);
      setTemporaryRecordings(updatedTemporary);
      
      const updatedPermanent = [permanentRecording, ...recordings];
      setRecordings(updatedPermanent);
      
      return permanentRecording;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to convert temporary to permanent');
      setError(error);
      console.error('Error converting temporary to permanent:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Load recordings on mount
  useEffect(() => {
    loadAllRecordings();
  }, []);

  return {
    recordings,
    temporaryRecordings,
    isLoading,
    error,
    loadRecordings,
    loadTemporaryRecordings,
    loadAllRecordings,
    deleteRecording,
    refreshRecordings,
    cleanupTemporaryRecordings,
    convertTemporaryToPermanent,
  };
}
