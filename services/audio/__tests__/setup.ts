/**
 * Test Setup for Audio Service
 * 
 * This file sets up mocks and test utilities for the audio service tests.
 */

// Mock expo-file-system
jest.mock('expo-file-system/legacy', () => {
  const mockFiles: Record<string, string> = {};
  const mockDirs: Set<string> = new Set();
  
  // Initialize with empty JSON arrays for metadata files
  const getDefaultContent = (uri: string) => {
    if (uri.includes('metadata')) {
      return '[]';
    }
    return '';
  };
  
  return {
    documentDirectory: 'file:///test/document/',
    cacheDirectory: 'file:///test/cache/',
    getInfoAsync: jest.fn(async (uri: string) => {
      const exists = mockFiles[uri] !== undefined || mockDirs.has(uri) || uri.includes('metadata');
      return {
        exists,
        isDirectory: mockDirs.has(uri),
        uri,
      };
    }),
    makeDirectoryAsync: jest.fn(async (uri: string) => {
      mockDirs.add(uri);
    }),
    readAsStringAsync: jest.fn(async (uri: string) => {
      if (mockFiles[uri] !== undefined) {
        return mockFiles[uri];
      }
      // Return default empty JSON array for metadata files
      return getDefaultContent(uri);
    }),
    writeAsStringAsync: jest.fn(async (uri: string, content: string) => {
      mockFiles[uri] = content;
    }),
    deleteAsync: jest.fn(async (uri: string) => {
      delete mockFiles[uri];
      mockDirs.delete(uri);
    }),
    moveAsync: jest.fn(async ({ from, to }: { from: string; to: string }) => {
      // Simulate file move - create target file
      mockFiles[to] = 'moved-file-content';
      delete mockFiles[from];
    }),
    readDirectoryAsync: jest.fn(async (uri: string) => {
      return Object.keys(mockFiles).filter(key => key.startsWith(uri));
    }),
  };
});

// Mock expo-audio
jest.mock('expo-audio', () => {
  // Create a factory function for mock recorders so each test gets a fresh instance
  const createMockRecorder = () => {
    let mockRecorderState = {
      isRecording: false,
      durationMillis: 0,
      canRecord: true,
      uri: null as string | null,
    };

    const mockRecorder = {
      uri: null as string | null,
      getStatus: jest.fn(() => {
        // Return a copy of the current state
        return {
          isRecording: mockRecorderState.isRecording,
          durationMillis: mockRecorderState.durationMillis,
          canRecord: mockRecorderState.canRecord,
          uri: mockRecorder.uri || mockRecorderState.uri,
        };
      }),
      prepareToRecordAsync: jest.fn(async () => {
        mockRecorderState.canRecord = true;
      }),
      record: jest.fn(() => {
        mockRecorderState.isRecording = true;
        mockRecorder.uri = 'file:///test/temp-recording.m4a';
        mockRecorderState.uri = mockRecorder.uri;
      }),
      pause: jest.fn(() => {
        mockRecorderState.isRecording = false;
      }),
      stop: jest.fn(async () => {
        mockRecorderState.isRecording = false;
        const uri = mockRecorder.uri;
        // Don't clear URI on stop - it's needed for saving
        return uri;
      }),
    };

    return mockRecorder;
  };

  // Create a factory function for mock players
  const createMockPlayer = () => {
    let mockPlayerState = {
      isLoaded: true, // Start as loaded for testing
      playing: false,
      currentTime: 0,
      duration: 10,
    };

    const mockPlayer = {
      get currentStatus() {
        return { ...mockPlayerState };
      },
      get playing() {
        return mockPlayerState.playing;
      },
      play: jest.fn(async () => {
        mockPlayerState.playing = true;
        mockPlayerState.isLoaded = true;
      }),
      pause: jest.fn(() => {
        mockPlayerState.playing = false;
      }),
      release: jest.fn(() => {
        mockPlayerState.playing = false;
        mockPlayerState.isLoaded = false;
      }),
    };

    return mockPlayer;
  };

  // Default mock recorder/player instances
  let defaultMockRecorder = createMockRecorder();
  let defaultMockPlayer = createMockPlayer();

  return {
    AudioModule: {
      requestRecordingPermissionsAsync: jest.fn(async () => ({
        granted: true,
        status: 'granted',
      })),
      setAudioModeAsync: jest.fn(async () => {}),
    },
    RecordingPresets: {
      HIGH_QUALITY: {},
      MEDIUM_QUALITY: {},
      LOW_QUALITY: {},
    },
    useAudioRecorder: jest.fn(() => {
      // Return a fresh instance for each call
      defaultMockRecorder = createMockRecorder();
      return defaultMockRecorder;
    }),
    createAudioPlayer: jest.fn((uri?: string) => {
      // Return a fresh instance for each call
      defaultMockPlayer = createMockPlayer();
      return defaultMockPlayer;
    }),
    setAudioModeAsync: jest.fn(async () => {}),
  };
});

// Test utilities
export const testUtils = {
  waitFor: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
  createMockRecording: (overrides?: Partial<any>) => ({
    id: 'test-id-1',
    uri: 'file:///test/recording.m4a',
    name: 'Test Recording',
    duration: 10.5,
    createdAt: new Date('2024-01-01'),
    isTemporary: false,
    ...overrides,
  }),
};
