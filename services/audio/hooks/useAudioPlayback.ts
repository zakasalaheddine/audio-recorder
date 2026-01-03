/**
 * React Hook for Audio Playback
 * 
 * Provides a React-friendly interface to the audio playback service.
 * 
 * @example
 * ```tsx
 * const {
 *   togglePlayback,
 *   stopPlayback,
 *   isPlaying,
 *   state,
 * } = useAudioPlayback();
 * 
 * <Button onPress={() => togglePlayback(recording)}>
 *   {isPlaying(recording.id) ? 'Pause' : 'Play'}
 * </Button>
 * ```
 */

import { useEffect, useRef, useState } from 'react';
import {
    AudioFileService,
    AudioPlaybackService,
    createPlaybackService,
    type PlaybackState,
    type Recording,
} from '../index';

export interface UseAudioPlaybackOptions {
  onStateChange?: (state: PlaybackState) => void;
  onError?: (error: Error) => void;
}

export interface UseAudioPlaybackReturn {
  // Actions
  togglePlayback: (recording: Recording) => Promise<void>;
  stopPlayback: () => Promise<void>;
  
  // State
  state: PlaybackState;
  
  // Helpers
  isPlaying: (recordingId: string) => boolean;
  getPlayingId: () => string | null;
}

export function useAudioPlayback(
  options: UseAudioPlaybackOptions = {}
): UseAudioPlaybackReturn {
  const { onStateChange, onError } = options;
  
  const fileServiceRef = useRef<AudioFileService>(new AudioFileService());
  const playbackServiceRef = useRef<AudioPlaybackService | null>(null);
  
  const [state, setState] = useState<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playingId: null,
  });

  // Initialize playback service
  useEffect(() => {
    const handleStateChange = (newState: PlaybackState) => {
      setState(newState);
      if (onStateChange) {
        onStateChange(newState);
      }
    };

    playbackServiceRef.current = createPlaybackService(
      fileServiceRef.current,
      handleStateChange
    );

    return () => {
      if (playbackServiceRef.current) {
        playbackServiceRef.current.cleanup();
      }
    };
  }, [onStateChange]);

  const togglePlayback = async (recording: Recording) => {
    try {
      await playbackServiceRef.current?.togglePlayback(recording);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to play recording');
      if (onError) {
        onError(err);
      }
      throw err;
    }
  };

  const stopPlayback = async () => {
    try {
      await playbackServiceRef.current?.stopPlayback();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to stop playback');
      if (onError) {
        onError(err);
      }
      throw err;
    }
  };

  const isPlaying = (recordingId: string): boolean => {
    return playbackServiceRef.current?.isPlaying(recordingId) || false;
  };

  const getPlayingId = (): string | null => {
    return playbackServiceRef.current?.getPlayingId() || null;
  };

  return {
    togglePlayback,
    stopPlayback,
    state,
    isPlaying,
    getPlayingId,
  };
}
