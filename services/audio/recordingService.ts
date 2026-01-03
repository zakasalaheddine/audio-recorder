/**
 * Audio Recording Service
 * 
 * Handles audio recording operations.
 * This service is UI-agnostic and can be used in any project.
 */

import {
    AudioModule,
    setAudioModeAsync,
    type AudioRecorder
} from 'expo-audio';
import { AudioFileService } from './fileService';
import type { Recording, RecordingState } from './types';

export class AudioRecordingService {
  private recorder: AudioRecorder;
  private fileService: AudioFileService;
  private currentDuration: number = 0;
  private startTime: number = 0;
  private durationTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    recorder: AudioRecorder,
    fileService: AudioFileService,
    private onStateChange?: (state: RecordingState) => void
  ) {
    this.recorder = recorder;
    this.fileService = fileService;
  }

  /**
   * Requests microphone permissions
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      return status.granted;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }

  /**
   * Starts recording
   */
  async startRecording(): Promise<void> {
    try {
      // Set audio mode to allow recording (required on iOS)
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await this.recorder.prepareToRecordAsync();
      this.recorder.record();
      
      this.currentDuration = 0;
      this.startTime = Date.now();
      this.startDurationTimer();
      
      this.notifyStateChange({
        isRecording: true,
        isPaused: false,
        duration: 0,
        uri: this.recorder.uri || null,
      });
    } catch (error) {
      console.error('Error starting recording:', error);
      throw error;
    }
  }

  /**
   * Pauses or resumes recording
   */
  pauseRecording(): void {
    if (this.isPaused()) {
      this.recorder.record();
      this.startTime = Date.now() - this.currentDuration * 1000;
      this.startDurationTimer();
      this.notifyStateChange({
        isRecording: true,
        isPaused: false,
        duration: this.currentDuration,
        uri: this.recorder.uri || null,
      });
    } else {
      this.recorder.pause();
      this.stopDurationTimer();
      this.notifyStateChange({
        isRecording: true,
        isPaused: true,
        duration: this.currentDuration,
        uri: this.recorder.uri || null,
      });
    }
  }

  /**
   * Stops recording
   */
  async stopRecording(): Promise<void> {
    try {
      await this.recorder.stop();
      this.stopDurationTimer();
      
      // Reset audio mode after recording stops (allows normal playback)
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      this.notifyStateChange({
        isRecording: false,
        isPaused: false,
        duration: this.currentDuration,
        uri: this.recorder.uri || null,
      });
    } catch (error) {
      console.error('Error stopping recording:', error);
      throw error;
    }
  }

  /**
   * Saves the current recording (permanent)
   */
  async saveRecording(name?: string): Promise<Recording> {
    return this.saveRecordingAs(name, false);
  }

  /**
   * Saves the current recording as temporary
   */
  async saveRecordingAsTemporary(name?: string): Promise<Recording> {
    return this.saveRecordingAs(name, true);
  }

  /**
   * Saves the current recording (with option for temporary)
   */
  private async saveRecordingAs(name: string | undefined, isTemporary: boolean): Promise<Recording> {
    try {
      const uri = this.recorder.uri;
      if (!uri) {
        throw new Error('No recording to save.');
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `recording-${timestamp}.m4a`;
      
      // Move to appropriate directory based on temporary flag
      const newUri = isTemporary
        ? await this.fileService.moveTemporaryRecordingFile(uri, fileName)
        : await this.fileService.moveRecordingFile(uri, fileName);

      const recording: Recording = {
        id: timestamp,
        uri: newUri,
        name: name || `Recording ${new Date().toLocaleString()}`,
        duration: this.currentDuration,
        createdAt: new Date(),
        isTemporary,
      };

      // Load existing recordings, add new one, and save
      if (isTemporary) {
        const recordings = await this.fileService.loadTemporaryRecordings();
        recordings.unshift(recording);
        await this.fileService.saveTemporaryRecordingMetadata(recordings);
      } else {
        const recordings = await this.fileService.loadRecordings();
        recordings.unshift(recording);
        await this.fileService.saveRecordingMetadata(recordings);
      }

      return recording;
    } catch (error) {
      console.error('Error saving recording:', error);
      throw error;
    }
  }

  /**
   * Discards the current recording
   */
  async discardRecording(): Promise<void> {
    try {
      const uri = this.recorder.uri;
      await this.stopRecording();
      if (uri) {
        await this.fileService.deleteRecordingFile(uri);
      }
      // Clear the recorder URI after deletion
      this.recorder.uri = null;
      this.currentDuration = 0;
      this.notifyStateChange({
        isRecording: false,
        isPaused: false,
        duration: 0,
        uri: null,
      });
    } catch (error) {
      console.error('Error discarding recording:', error);
      throw error;
    }
  }

  /**
   * Gets the current recording state
   */
  getState(): RecordingState {
    return {
      isRecording: this.recorder.getStatus().isRecording,
      isPaused: !this.recorder.getStatus().isRecording && this.currentDuration > 0,
      duration: this.currentDuration,
      uri: this.recorder.uri || null,
    };
  }

  /**
   * Gets the current recording URI
   */
  getUri(): string | null {
    return this.recorder.uri || null;
  }

  /**
   * Checks if recording is paused
   */
  isPaused(): boolean {
    return !this.recorder.getStatus().isRecording && this.currentDuration > 0;
  }

  /**
   * Starts the duration timer
   */
  private startDurationTimer(): void {
    this.stopDurationTimer();
    this.durationTimer = setInterval(() => {
      this.currentDuration = (Date.now() - this.startTime) / 1000;
      this.notifyStateChange({
        isRecording: true,
        isPaused: false,
        duration: this.currentDuration,
        uri: this.recorder.uri || null,
      });
    }, 100);
  }

  /**
   * Stops the duration timer
   */
  private stopDurationTimer(): void {
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }
  }

  /**
   * Notifies state change listeners
   */
  private notifyStateChange(state: RecordingState): void {
    if (this.onStateChange) {
      this.onStateChange(state);
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopDurationTimer();
  }
}

/**
 * Creates a recording service instance
 */
export function createRecordingService(
  recorder: AudioRecorder,
  fileService: AudioFileService,
  onStateChange?: (state: RecordingState) => void
): AudioRecordingService {
  return new AudioRecordingService(recorder, fileService, onStateChange);
}
