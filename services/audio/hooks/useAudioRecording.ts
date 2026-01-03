/**
 * React Hook for Audio Recording
 * 
 * Provides a React-friendly interface to the audio recording service.
 * 
 * @example
 * ```tsx
 * const {
 *   startRecording,
 *   stopRecording,
 *   pauseRecording,
 *   saveRecording,
 *   discardRecording,
 *   state,
 *   hasPermission,
 * } = useAudioRecording();
 * ```
 */

import { RecordingPresets, useAudioRecorder, type RecordingOptions } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import {
    AudioFileService,
    AudioRecordingService,
    createRecordingService,
    type Recording,
    type RecordingState,
} from '../index';

export interface UseAudioRecordingOptions {
  recordingOptions?: RecordingOptions;
  onStateChange?: (state: RecordingState) => void;
  onRecordingSaved?: (recording: Recording) => void;
  onError?: (error: Error) => void;
}

export interface UseAudioRecordingReturn {
  // Actions
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  pauseRecording: () => void;
  saveRecording: (name?: string) => Promise<Recording | null>;
  saveRecordingAsTemporary: (name?: string) => Promise<Recording | null>;
  discardRecording: () => Promise<void>;
  
  // State
  state: RecordingState;
  hasPermission: boolean | null;
  isLoading: boolean;
  
  // Request permission
  requestPermission: () => Promise<boolean>;
}

export function useAudioRecording(
  options: UseAudioRecordingOptions = {}
): UseAudioRecordingReturn {
  const { onStateChange, onRecordingSaved, onError } = options;
  
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const fileServiceRef = useRef<AudioFileService>(new AudioFileService());
  const recordingServiceRef = useRef<AudioRecordingService | null>(null);
  
  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    uri: null,
  });
  
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize recording service
  useEffect(() => {
    const handleStateChange = (newState: RecordingState) => {
      setState(newState);
      if (onStateChange) {
        onStateChange(newState);
      }
    };

    recordingServiceRef.current = createRecordingService(
      recorder,
      fileServiceRef.current,
      handleStateChange
    );

    return () => {
      if (recordingServiceRef.current) {
        recordingServiceRef.current.cleanup();
      }
    };
  }, [recorder, onStateChange]);

  // Request permissions on mount
  useEffect(() => {
    AudioRecordingService.requestPermissions().then(setHasPermission);
  }, []);

  const startRecording = async () => {
    try {
      setIsLoading(true);
      if (!hasPermission) {
        const granted = await AudioRecordingService.requestPermissions();
        setHasPermission(granted);
        if (!granted) {
          throw new Error('Microphone permission is required to record.');
        }
      }
      await recordingServiceRef.current?.startRecording();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to start recording');
      if (onError) {
        onError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const stopRecording = async () => {
    try {
      setIsLoading(true);
      await recordingServiceRef.current?.stopRecording();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to stop recording');
      if (onError) {
        onError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const pauseRecording = () => {
    try {
      recordingServiceRef.current?.pauseRecording();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to pause recording');
      if (onError) {
        onError(err);
      }
    }
  };

  const saveRecording = async (name?: string): Promise<Recording | null> => {
    try {
      setIsLoading(true);
      const recording = await recordingServiceRef.current?.saveRecording(name);
      if (recording && onRecordingSaved) {
        onRecordingSaved(recording);
      }
      return recording || null;
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to save recording');
      if (onError) {
        onError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const saveRecordingAsTemporary = async (name?: string): Promise<Recording | null> => {
    try {
      setIsLoading(true);
      const recording = await recordingServiceRef.current?.saveRecordingAsTemporary(name);
      if (recording && onRecordingSaved) {
        onRecordingSaved(recording);
      }
      return recording || null;
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to save temporary recording');
      if (onError) {
        onError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const discardRecording = async () => {
    try {
      setIsLoading(true);
      await recordingServiceRef.current?.discardRecording();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to discard recording');
      if (onError) {
        onError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    const granted = await AudioRecordingService.requestPermissions();
    setHasPermission(granted);
    return granted;
  };

  return {
    startRecording,
    stopRecording,
    pauseRecording,
    saveRecording,
    saveRecordingAsTemporary,
    discardRecording,
    state,
    hasPermission,
    isLoading,
    requestPermission,
  };
}
