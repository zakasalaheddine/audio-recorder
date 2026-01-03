/**
 * Playback Service Integration Tests
 */

import { AudioFileService } from '../fileService';
import { AudioPlaybackService, createPlaybackService } from '../playbackService';
import type { Recording } from '../types';

describe('AudioPlaybackService', () => {
  let fileService: AudioFileService;
  let playbackService: AudioPlaybackService;
  let stateChangeCallback: jest.Mock;

  beforeEach(() => {
    fileService = new AudioFileService();
    stateChangeCallback = jest.fn();
    playbackService = createPlaybackService(fileService, stateChangeCallback);
  });

  describe('Playback Operations', () => {
    const mockRecording: Recording = {
      id: 'test-1',
      uri: 'file:///test/recording.m4a',
      name: 'Test Recording',
      duration: 10,
      createdAt: new Date(),
      isTemporary: false,
    };

    beforeEach(() => {
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });
    });

    it('should start playback', async () => {
      await playbackService.togglePlayback(mockRecording);
      
      const state = playbackService.getState();
      expect(state.playingId).toBe(mockRecording.id);
    }, 10000); // Increase timeout

    it('should pause playback', async () => {
      await playbackService.togglePlayback(mockRecording);
      await playbackService.togglePlayback(mockRecording); // Pause
      
      const state = playbackService.getState();
      expect(state.playingId).toBe(mockRecording.id);
    });

    it('should stop playback', async () => {
      await playbackService.togglePlayback(mockRecording);
      await playbackService.stopPlayback();
      
      const state = playbackService.getState();
      expect(state.playingId).toBeNull();
      expect(state.isPlaying).toBe(false);
    });

    it('should switch between recordings', async () => {
      const recording2: Recording = {
        ...mockRecording,
        id: 'test-2',
        uri: 'file:///test/recording2.m4a',
      };

      await playbackService.togglePlayback(mockRecording);
      await playbackService.togglePlayback(recording2);
      
      const state = playbackService.getState();
      expect(state.playingId).toBe(recording2.id);
    });

    it('should check if recording is playing', async () => {
      await playbackService.togglePlayback(mockRecording);
      
      expect(playbackService.isPlaying(mockRecording.id)).toBe(true);
      expect(playbackService.isPlaying('other-id')).toBe(false);
    });

    it('should get currently playing ID', async () => {
      expect(playbackService.getPlayingId()).toBeNull();
      
      await playbackService.togglePlayback(mockRecording);
      expect(playbackService.getPlayingId()).toBe(mockRecording.id);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing file gracefully', async () => {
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

  describe('State Management', () => {
    it('should notify state changes', async () => {
      const recording: Recording = {
        id: 'test-1',
        uri: 'file:///test/recording.m4a',
        name: 'Test',
        duration: 10,
        createdAt: new Date(),
      };

      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      await playbackService.togglePlayback(recording);
      
      expect(stateChangeCallback).toHaveBeenCalled();
    });

    it('should return current playback state', () => {
      const state = playbackService.getState();
      
      expect(state).toHaveProperty('isPlaying');
      expect(state).toHaveProperty('currentTime');
      expect(state).toHaveProperty('duration');
      expect(state).toHaveProperty('playingId');
    });
  });
});
