/**
 * Recording Service Integration Tests
 */

import { useAudioRecorder } from 'expo-audio';
import { AudioFileService } from '../fileService';
import { AudioRecordingService, createRecordingService } from '../recordingService';

// Mock the recorder
jest.mock('expo-audio');

describe('AudioRecordingService', () => {
  let fileService: AudioFileService;
  let recorder: any;
  let recordingService: AudioRecordingService;
  let stateChangeCallback: jest.Mock;

  beforeEach(() => {
    fileService = new AudioFileService();
    stateChangeCallback = jest.fn();
    
    // Track recording state for getStatus()
    let isRecordingState = false;
    
    // Create mock recorder
    recorder = {
      uri: null as string | null,
      getStatus: jest.fn(() => ({
        isRecording: isRecordingState,
        durationMillis: 0,
        canRecord: true,
        uri: recorder.uri,
      })),
      prepareToRecordAsync: jest.fn(async () => {}),
      record: jest.fn(() => {
        isRecordingState = true;
        recorder.uri = 'file:///test/recording.m4a';
      }),
      pause: jest.fn(() => {
        isRecordingState = false;
      }),
      stop: jest.fn(async () => {
        isRecordingState = false;
        return recorder.uri;
      }),
    };

    (useAudioRecorder as jest.Mock).mockReturnValue(recorder);
    recordingService = createRecordingService(recorder, fileService, stateChangeCallback);
  });

  describe('Permissions', () => {
    it('should request recording permissions', async () => {
      const granted = await AudioRecordingService.requestPermissions();
      expect(granted).toBe(true);
    });
  });

  describe('Recording Operations', () => {
    it('should start recording', async () => {
      await recordingService.startRecording();
      
      expect(recorder.prepareToRecordAsync).toHaveBeenCalled();
      expect(recorder.record).toHaveBeenCalled();
      expect(stateChangeCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          isRecording: true,
          isPaused: false,
        })
      );
    });

    it('should pause recording', async () => {
      await recordingService.startRecording();
      recordingService.pauseRecording();
      
      expect(recorder.pause).toHaveBeenCalled();
      expect(stateChangeCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          isRecording: true,
          isPaused: true,
        })
      );
    });

    it('should resume paused recording', async () => {
      await recordingService.startRecording();
      
      // Wait a bit to ensure duration > 0 so isPaused() works correctly
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // First pause
      recordingService.pauseRecording();
      expect(recorder.pause).toHaveBeenCalled();
      
      // Resume (second pause call)
      recordingService.pauseRecording();
      expect(recorder.record).toHaveBeenCalledTimes(2); // Once on start, once on resume
    });

    it('should stop recording', async () => {
      await recordingService.startRecording();
      await recordingService.stopRecording();
      
      expect(recorder.stop).toHaveBeenCalled();
      expect(stateChangeCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          isRecording: false,
          isPaused: false,
        })
      );
    });

    it('should get current state', () => {
      const state = recordingService.getState();
      expect(state).toHaveProperty('isRecording');
      expect(state).toHaveProperty('isPaused');
      expect(state).toHaveProperty('duration');
      expect(state).toHaveProperty('uri');
    });
  });

  describe('Saving Recordings', () => {
    beforeEach(async () => {
      await recordingService.startRecording();
      await recordingService.stopRecording();
    });

    it('should save recording as permanent', async () => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      const recording = await recordingService.saveRecording('Test Recording');
      
      expect(recording).toBeTruthy();
      expect(recording.name).toBe('Test Recording');
      expect(recording.isTemporary).toBe(false);
      
      const saved = await fileService.loadRecordings();
      expect(saved.find(r => r.id === recording.id)).toBeTruthy();
    });

    it('should save recording as temporary', async () => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      const recording = await recordingService.saveRecordingAsTemporary('Temp Recording');
      
      expect(recording).toBeTruthy();
      expect(recording.name).toBe('Temp Recording');
      expect(recording.isTemporary).toBe(true);
      
      const saved = await fileService.loadTemporaryRecordings();
      expect(saved.find(r => r.id === recording.id)).toBeTruthy();
    });

    it('should discard recording', async () => {
      // Start and stop recording first to set URI
      await recordingService.startRecording();
      await recordingService.stopRecording();
      
      const { getInfoAsync, deleteAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      await recordingService.discardRecording();
      
      expect(deleteAsync).toHaveBeenCalled();
      const state = recordingService.getState();
      expect(state.uri).toBeNull();
    });
  });

  describe('Duration Tracking', () => {
    it('should track recording duration', async () => {
      await recordingService.startRecording();
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const state = recordingService.getState();
      expect(state.duration).toBeGreaterThanOrEqual(0);
    });
  });
});
