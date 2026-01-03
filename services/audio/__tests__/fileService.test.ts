/**
 * File Service Integration Tests
 */

import { AudioFileService } from '../fileService';
import type { Recording } from '../types';

describe('AudioFileService', () => {
  let fileService: AudioFileService;

  beforeEach(() => {
    fileService = new AudioFileService();
  });

  describe('Directory Management', () => {
    it('should ensure recordings directory exists', async () => {
      await fileService.ensureRecordingsDir();
      const dir = fileService.getRecordingsDirectory();
      expect(dir).toBeTruthy();
    });

    it('should ensure temporary recordings directory exists', async () => {
      await fileService.ensureTemporaryRecordingsDir();
      const dir = fileService.getTemporaryRecordingsDirectory();
      expect(dir).toBeTruthy();
    });
  });

  describe('Recording Metadata', () => {
    it('should save and load recordings', async () => {
      const recordings: Recording[] = [
        {
          id: '1',
          uri: 'file:///test/rec1.m4a',
          name: 'Recording 1',
          duration: 10,
          createdAt: new Date(),
          isTemporary: false,
        },
        {
          id: '2',
          uri: 'file:///test/rec2.m4a',
          name: 'Recording 2',
          duration: 20,
          createdAt: new Date(),
          isTemporary: false,
        },
      ];

      await fileService.saveRecordingMetadata(recordings);
      const loaded = await fileService.loadRecordings();

      expect(loaded).toHaveLength(2);
      expect(loaded[0].name).toBe('Recording 1');
      expect(loaded[1].name).toBe('Recording 2');
    });

    it('should save and load temporary recordings', async () => {
      const recordings: Recording[] = [
        {
          id: 'temp-1',
          uri: 'file:///test/temp1.m4a',
          name: 'Temp Recording',
          duration: 5,
          createdAt: new Date(),
          isTemporary: true,
        },
      ];

      await fileService.saveTemporaryRecordingMetadata(recordings);
      const loaded = await fileService.loadTemporaryRecordings();

      expect(loaded).toHaveLength(1);
      expect(loaded[0].isTemporary).toBe(true);
      expect(loaded[0].name).toBe('Temp Recording');
    });

    it('should load all recordings (permanent and temporary)', async () => {
      const permanent: Recording[] = [
        {
          id: 'perm-1',
          uri: 'file:///test/perm1.m4a',
          name: 'Permanent',
          duration: 10,
          createdAt: new Date(),
          isTemporary: false,
        },
      ];

      const temporary: Recording[] = [
        {
          id: 'temp-1',
          uri: 'file:///test/temp1.m4a',
          name: 'Temporary',
          duration: 5,
          createdAt: new Date(),
          isTemporary: true,
        },
      ];

      await fileService.saveRecordingMetadata(permanent);
      await fileService.saveTemporaryRecordingMetadata(temporary);

      const all = await fileService.loadAllRecordings();
      expect(all).toHaveLength(2);
      expect(all.find(r => r.isTemporary)).toBeTruthy();
      expect(all.find(r => !r.isTemporary)).toBeTruthy();
    });
  });

  describe('File Operations', () => {
    it('should move recording file to permanent directory', async () => {
      const fromUri = 'file:///test/temp.m4a';
      const fileName = 'recording-123.m4a';
      
      // Mock file existence
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValueOnce({ exists: true });

      const newUri = await fileService.moveRecordingFile(fromUri, fileName);
      expect(newUri).toContain(fileName);
    });

    it('should move recording file to temporary directory', async () => {
      const fromUri = 'file:///test/temp.m4a';
      const fileName = 'temp-recording-123.m4a';
      
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValueOnce({ exists: true });

      const newUri = await fileService.moveTemporaryRecordingFile(fromUri, fileName);
      expect(newUri).toContain(fileName);
    });

    it('should delete recording file', async () => {
      const uri = 'file:///test/recording.m4a';
      
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValueOnce({ exists: true });

      await fileService.deleteRecordingFile(uri);
      // Should not throw
    });

    it('should check if file exists', async () => {
      const uri = 'file:///test/recording.m4a';
      
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValueOnce({ exists: true });

      const exists = await fileService.fileExists(uri);
      expect(exists).toBe(true);
    });
  });

  describe('Temporary Recordings', () => {
    it('should cleanup temporary recordings', async () => {
      const temporary: Recording[] = [
        {
          id: 'temp-1',
          uri: 'file:///test/temp1.m4a',
          name: 'Temp 1',
          duration: 5,
          createdAt: new Date(),
          isTemporary: true,
        },
        {
          id: 'temp-2',
          uri: 'file:///test/temp2.m4a',
          name: 'Temp 2',
          duration: 10,
          createdAt: new Date(),
          isTemporary: true,
        },
      ];

      await fileService.saveTemporaryRecordingMetadata(temporary);
      
      const { getInfoAsync, deleteAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      await fileService.cleanupTemporaryRecordings();
      
      const loaded = await fileService.loadTemporaryRecordings();
      expect(loaded).toHaveLength(0);
    });

    it('should convert temporary to permanent recording', async () => {
      const temporary: Recording = {
        id: 'temp-1',
        uri: 'file:///test/temp1.m4a',
        name: 'Temp Recording',
        duration: 5,
        createdAt: new Date(),
        isTemporary: true,
      };

      await fileService.saveTemporaryRecordingMetadata([temporary]);
      
      const { getInfoAsync } = require('expo-file-system/legacy');
      getInfoAsync.mockResolvedValue({ exists: true });

      const permanent = await fileService.convertTemporaryToPermanent(temporary);
      
      expect(permanent.isTemporary).toBe(false);
      expect(permanent.name).toBe(temporary.name);
      
      const tempList = await fileService.loadTemporaryRecordings();
      expect(tempList.find(r => r.id === temporary.id)).toBeUndefined();
      
      const permList = await fileService.loadRecordings();
      expect(permList.find(r => r.id === temporary.id)).toBeTruthy();
    });
  });
});
