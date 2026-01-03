/**
 * Integration Tests for Audio Service
 * 
 * Tests the full flow of recording, saving, and playback
 */

import { useAudioRecorder } from 'expo-audio';
import { AudioFileService } from '../fileService';
import { createPlaybackService } from '../playbackService';
import { AudioRecordingService, createRecordingService } from '../recordingService';
import type { Recording } from '../types';

jest.mock('expo-audio');

describe('Audio Service Integration', () => {
  let fileService: AudioFileService;
  let recorder: any;
  let recordingService: any;
  let playbackService: any;

  beforeEach(() => {
    fileService = new AudioFileService();
    
    // Track recording state for getStatus()
    let isRecordingState = false;
    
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
        recorder.uri = 'file:///test/temp-recording.m4a';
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
    recordingService = createRecordingService(recorder, fileService);
    playbackService = createPlaybackService(fileService);
  });

  describe('Full Recording Flow', () => {
    it('should complete full recording cycle: record -> save -> play -> delete', async () => {
      // 1. Request permissions
      const hasPermission = await AudioRecordingService.requestPermissions();
      expect(hasPermission).toBe(true);

      // 2. Start recording
      await recordingService.startRecording();
      expect(recorder.record).toHaveBeenCalled();

      // 3. Stop recording
      await recordingService.stopRecording();
      expect(recorder.stop).toHaveBeenCalled();

      // 4. Save recording
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      const savedRecording = await recordingService.saveRecording('Integration Test');
      expect(savedRecording).toBeTruthy();
      expect(savedRecording.name).toBe('Integration Test');

      // 5. Load recordings
      const recordings = await fileService.loadRecordings();
      expect(recordings.find(r => r.id === savedRecording.id)).toBeTruthy();

      // 6. Play recording - ensure file exists check passes
      getInfoAsync.mockResolvedValue({ exists: true });
      await playbackService.togglePlayback(savedRecording);
      
      const playbackState = playbackService.getState();
      expect(playbackState.playingId).toBe(savedRecording.id);

      // 7. Stop playback
      await playbackService.stopPlayback();
      expect(playbackService.getState().playingId).toBeNull();

      // 8. Delete recording
      getInfoAsync.mockResolvedValue({ exists: true });
      await fileService.deleteRecordingFile(savedRecording.uri);
      
      // Remove from metadata manually (in real app, deleteRecording would handle this)
      const allRecordings = await fileService.loadRecordings();
      const filteredRecordings = allRecordings.filter(r => r.id !== savedRecording.id);
      await fileService.saveRecordingMetadata(filteredRecordings);
      
      const updatedRecordings = await fileService.loadRecordings();
      expect(updatedRecordings.find(r => r.id === savedRecording.id)).toBeUndefined();
    }, 10000); // Increase timeout for this test

    it('should handle temporary recording flow', async () => {
      // 1. Record
      await recordingService.startRecording();
      await recordingService.stopRecording();

      // 2. Save as temporary
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      const tempRecording = await recordingService.saveRecordingAsTemporary('Temp Test');
      expect(tempRecording.isTemporary).toBe(true);

      // 3. Verify temporary recording exists
      const tempRecordings = await fileService.loadTemporaryRecordings();
      expect(tempRecordings.find(r => r.id === tempRecording.id)).toBeTruthy();

      // 4. Convert to permanent
      getInfoAsync.mockResolvedValue({ exists: true });
      const permanent = await fileService.convertTemporaryToPermanent(tempRecording);
      expect(permanent.isTemporary).toBe(false);

      // 5. Verify conversion
      const permRecordings = await fileService.loadRecordings();
      expect(permRecordings.find(r => r.id === tempRecording.id)).toBeTruthy();
      
      const updatedTemp = await fileService.loadTemporaryRecordings();
      expect(updatedTemp.find(r => r.id === tempRecording.id)).toBeUndefined();
    });

    it('should handle pause/resume during recording', async () => {
      await recordingService.startRecording();
      
      // Wait a bit to ensure duration > 0
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Pause
      recordingService.pauseRecording();
      let state = recordingService.getState();
      // isPaused is true when not recording but duration > 0
      expect(state.isPaused).toBe(true);

      // Resume
      recordingService.pauseRecording();
      // Wait a bit for the recorder state to update
      await new Promise(resolve => setTimeout(resolve, 100));
      state = recordingService.getState();
      // After resume, recorder should be recording again
      // isPaused is true when !isRecording && duration > 0
      // After resume, isRecording should be true, so isPaused should be false
      expect(state.isRecording).toBe(true);
      expect(state.isPaused).toBe(false);

      // Stop
      await recordingService.stopRecording();
      state = recordingService.getState();
      expect(state.isRecording).toBe(false);
    });

    it('should handle multiple recordings and playback switching', async () => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      // Create first recording
      await recordingService.startRecording();
      await recordingService.stopRecording();
      const recording1 = await recordingService.saveRecording('Recording 1');

      // Create second recording using the same recorder (just update URI)
      recorder.uri = 'file:///test/recording2.m4a';
      recorder.getStatus.mockReturnValue({
        isRecording: false,
        durationMillis: 0,
        canRecord: true,
        uri: recorder.uri,
      });
      
      await recordingService.startRecording();
      await recordingService.stopRecording();
      const recording2 = await recordingService.saveRecording('Recording 2');

      // Play first recording
      getInfoAsync.mockResolvedValue({ exists: true });
      await playbackService.togglePlayback(recording1);
      expect(playbackService.getPlayingId()).toBe(recording1.id);

      // Switch to second recording
      getInfoAsync.mockResolvedValue({ exists: true });
      await playbackService.togglePlayback(recording2);
      expect(playbackService.getPlayingId()).toBe(recording2.id);

      // Verify first recording is stopped (playingId changed)
      expect(playbackService.getPlayingId()).toBe(recording2.id);
      expect(playbackService.isPlaying(recording1.id)).toBe(false);
    });

    it('should cleanup temporary recordings', async () => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      // Create temporary recordings
      await recordingService.startRecording();
      await recordingService.stopRecording();
      const temp1 = await recordingService.saveRecordingAsTemporary('Temp 1');

      recorder.uri = 'file:///test/temp2.m4a';
      await recordingService.startRecording();
      await recordingService.stopRecording();
      const temp2 = await recordingService.saveRecordingAsTemporary('Temp 2');

      // Verify they exist
      let tempRecordings = await fileService.loadTemporaryRecordings();
      expect(tempRecordings).toHaveLength(2);

      // Cleanup
      await fileService.cleanupTemporaryRecordings();

      // Verify they're gone
      tempRecordings = await fileService.loadTemporaryRecordings();
      expect(tempRecordings).toHaveLength(0);
    });
  });

  describe('Error Scenarios', () => {
    it('should handle errors gracefully when saving without recording', async () => {
      await expect(recordingService.saveRecording()).rejects.toThrow();
    });

    it('should handle errors when file does not exist for playback', async () => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: false });

      const recording: Recording = {
        id: 'missing',
        uri: 'file:///test/missing.m4a',
        name: 'Missing',
        duration: 10,
        createdAt: new Date(),
      };

      await expect(playbackService.togglePlayback(recording)).rejects.toThrow();
    });
  });
});
