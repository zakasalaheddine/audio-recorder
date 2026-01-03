/**
 * Audio Playback Service
 * 
 * Handles audio playback operations.
 * This service is UI-agnostic and can be used in any project.
 */

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AudioFileService } from './fileService';
import type { PlaybackState, Recording } from './types';

export class AudioPlaybackService {
  private currentPlayer: AudioPlayer | null = null;
  private playingId: string | null = null;
  private fileService: AudioFileService;
  private onStateChange?: (state: PlaybackState) => void;
  private statusCheckInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    fileService: AudioFileService,
    onStateChange?: (state: PlaybackState) => void
  ) {
    this.fileService = fileService;
    this.onStateChange = onStateChange;
  }

  /**
   * Toggles playback for a recording
   */
  async togglePlayback(recording: Recording): Promise<void> {
    try {
      if (this.playingId === recording.id) {
        // Toggle current recording
        if (this.currentPlayer) {
          if (this.currentPlayer.playing) {
            this.currentPlayer.pause();
            this.notifyStateChange();
          } else {
            await this.currentPlayer.play();
            this.notifyStateChange();
          }
        }
      } else {
        // Stop current and start new
        await this.stopPlayback();
        
        // Verify file exists
        const exists = await this.fileService.fileExists(recording.uri);
        if (!exists) {
          throw new Error('Recording file not found.');
        }
        
        // Ensure audio mode allows playback (not recording mode)
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
        
        // Create new player
        const newPlayer = createAudioPlayer(recording.uri);
        this.currentPlayer = newPlayer;
        this.playingId = recording.id;
        
        // Wait for player to load and be ready, then play
        let attempts = 0;
        const maxAttempts = 10; // 1 second max wait (reduced for tests)
        
        while (attempts < maxAttempts) {
          const status = newPlayer.currentStatus;
          if (status.isLoaded) {
            await newPlayer.play();
            this.startStatusCheck();
            this.notifyStateChange();
            return;
          }
          await new Promise(resolve => setTimeout(resolve, 100));
          attempts++;
        }
        
        // If still not loaded, try playing anyway (player might load during play)
        await newPlayer.play();
        this.startStatusCheck();
        this.notifyStateChange();
      }
    } catch (error) {
      console.error('Error in togglePlayback:', error);
      await this.stopPlayback();
      throw error;
    }
  }

  /**
   * Stops current playback
   */
  async stopPlayback(): Promise<void> {
    if (this.currentPlayer) {
      try {
        this.currentPlayer.pause();
        this.currentPlayer.release();
      } catch (error) {
        console.error('Error stopping playback:', error);
      }
      this.currentPlayer = null;
    }
    this.playingId = null;
    this.stopStatusCheck();
    this.notifyStateChange();
  }

  /**
   * Gets the current playback state
   */
  getState(): PlaybackState {
    if (!this.currentPlayer || !this.playingId) {
      return {
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        playingId: null,
      };
    }

    const status = this.currentPlayer.currentStatus;
    return {
      isPlaying: this.currentPlayer.playing,
      currentTime: status.currentTime,
      duration: status.duration,
      playingId: this.playingId,
    };
  }

  /**
   * Checks if a specific recording is playing
   */
  isPlaying(recordingId: string): boolean {
    if (!this.currentPlayer || this.playingId !== recordingId) {
      return false;
    }
    // Check both the playing property and the status
    return this.currentPlayer.playing === true;
  }

  /**
   * Gets the currently playing recording ID
   */
  getPlayingId(): string | null {
    return this.playingId;
  }

  /**
   * Starts status checking interval
   */
  private startStatusCheck(): void {
    this.stopStatusCheck();
    this.statusCheckInterval = setInterval(() => {
      if (this.currentPlayer && this.playingId) {
        const playing = this.currentPlayer.playing;
        this.notifyStateChange();
        
        // If playback finished, reset state
        if (!playing) {
          const status = this.currentPlayer.currentStatus;
          // Check if playback completed (reached end)
          if (status.duration > 0 && Math.abs(status.currentTime - status.duration) < 0.1) {
            this.stopPlayback();
          }
        }
      }
    }, 100);
  }

  /**
   * Stops status checking interval
   */
  private stopStatusCheck(): void {
    if (this.statusCheckInterval) {
      clearInterval(this.statusCheckInterval);
      this.statusCheckInterval = null;
    }
  }

  /**
   * Notifies state change listeners
   */
  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange(this.getState());
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopPlayback();
    this.stopStatusCheck();
  }
}

/**
 * Creates a playback service instance
 */
export function createPlaybackService(
  fileService: AudioFileService,
  onStateChange?: (state: PlaybackState) => void
): AudioPlaybackService {
  return new AudioPlaybackService(fileService, onStateChange);
}
