# Audio Recording Service

A **completely self-contained**, reusable audio recording and playback service for React Native/Expo applications. Just copy the entire `audio` folder to your project and start using it!

## 📦 Installation

This service requires:
- `expo-audio`
- `expo-file-system`

```bash
npx expo install expo-audio expo-file-system
```

## 🚀 Quick Start

### Copy the Service

Simply copy the entire `services/audio` folder to your project:

```
your-project/
  └── services/
      └── audio/
          ├── hooks/
          │   ├── useAudioRecording.ts
          │   ├── useAudioPlayback.ts
          │   ├── useAudioRecordings.ts
          │   └── index.ts
          ├── __tests__/
          │   ├── setup.ts
          │   ├── fileService.test.ts
          │   ├── recordingService.test.ts
          │   ├── playbackService.test.ts
          │   ├── integration.test.ts
          │   └── README.md
          ├── fileService.ts
          ├── playbackService.ts
          ├── recordingService.ts
          ├── types.ts
          ├── utils.ts
          ├── index.ts
          └── README.md
```

### Import and Use

```tsx
import {
  useAudioRecording,
  useAudioPlayback,
  useAudioRecordings,
} from './services/audio';

function MyComponent() {
  const recording = useAudioRecording();
  const playback = useAudioPlayback();
  const recordings = useAudioRecordings();

  return (
    <View>
      <Button
        title={recording.state.isRecording ? 'Stop' : 'Record'}
        onPress={recording.state.isRecording ? recording.stopRecording : recording.startRecording}
      />
    </View>
  );
}
```

## 📚 Usage

### Option 1: Using React Hooks (Recommended for React Components)

#### Recording Audio

```tsx
import { useAudioRecording } from './services/audio';

function MyComponent() {
  const {
    startRecording,
    stopRecording,
    pauseRecording,
    saveRecording,
    discardRecording,
    state,
    hasPermission,
    isLoading,
  } = useAudioRecording({
    onRecordingSaved: (recording) => {
      console.log('Recording saved:', recording);
    },
    onError: (error) => {
      console.error('Recording error:', error);
    },
  });

  return (
    <View>
      <Button
        title={state.isRecording ? 'Stop' : 'Record'}
        onPress={state.isRecording ? stopRecording : startRecording}
      />
      {state.isRecording && (
        <Button title="Pause" onPress={pauseRecording} />
      )}
      {state.uri && !state.isRecording && (
        <>
          <Button title="Save" onPress={() => saveRecording()} />
          <Button title="Discard" onPress={discardRecording} />
        </>
      )}
      <Text>Duration: {state.duration.toFixed(1)}s</Text>
      <Text>Status: {state.isPaused ? 'Paused' : state.isRecording ? 'Recording' : 'Stopped'}</Text>
    </View>
  );
}
```

#### Playing Audio

```tsx
import { useAudioPlayback } from './services/audio';
import type { Recording } from './services/audio';

function PlaybackComponent({ recording }: { recording: Recording }) {
  const { togglePlayback, stopPlayback, isPlaying, state } = useAudioPlayback({
    onError: (error) => {
      console.error('Playback error:', error);
    },
  });

  return (
    <View>
      <Button
        title={isPlaying(recording.id) ? 'Pause' : 'Play'}
        onPress={() => togglePlayback(recording)}
      />
      <Button title="Stop" onPress={stopPlayback} />
      {state.isPlaying && (
        <Text>
          {state.currentTime.toFixed(1)}s / {state.duration.toFixed(1)}s
        </Text>
      )}
    </View>
  );
}
```

#### Managing Recordings List

```tsx
import { useAudioRecordings } from './services/audio';

function RecordingsList() {
  const {
    recordings,
    deleteRecording,
    refreshRecordings,
    isLoading,
    error,
  } = useAudioRecordings();

  if (isLoading) return <Text>Loading...</Text>;
  if (error) return <Text>Error: {error.message}</Text>;

  return (
    <FlatList
      data={recordings}
      renderItem={({ item }) => (
        <View>
          <Text>{item.name}</Text>
          <Text>{item.duration}s • {item.createdAt.toLocaleDateString()}</Text>
          <Button
            title="Delete"
            onPress={() => deleteRecording(item.id)}
          />
        </View>
      )}
    />
  );
}
```

### Option 2: Using Services Directly (Non-React or Custom Integration)

#### Recording Service

```typescript
import { useAudioRecorder, RecordingPresets } from 'expo-audio';
import {
  AudioFileService,
  createRecordingService,
} from './services/audio';

// Initialize services
const fileService = new AudioFileService();
const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
const recordingService = createRecordingService(
  recorder,
  fileService,
  (state) => {
    console.log('Recording state:', state);
  }
);

// Request permissions
const hasPermission = await AudioRecordingService.requestPermissions();

// Start recording
await recordingService.startRecording();

// Pause/resume
recordingService.pauseRecording();

// Stop recording
await recordingService.stopRecording();

// Save recording
const recording = await recordingService.saveRecording('My Recording');

// Discard recording
await recordingService.discardRecording();

// Get current state
const state = recordingService.getState();
```

#### Playback Service

```typescript
import { createPlaybackService } from './services/audio';
import { AudioFileService } from './services/audio';

const fileService = new AudioFileService();
const playbackService = createPlaybackService(
  fileService,
  (state) => {
    console.log('Playback state:', state);
  }
);

// Toggle playback
await playbackService.togglePlayback(recording);

// Stop playback
await playbackService.stopPlayback();

// Check if playing
const isPlaying = playbackService.isPlaying(recording.id);
const playingId = playbackService.getPlayingId();
```

#### File Service

```typescript
import { AudioFileService } from './services/audio';

const fileService = new AudioFileService();

// Load all recordings
const recordings = await fileService.loadRecordings();

// Save recording metadata
await fileService.saveRecordingMetadata(recordings);

// Delete a recording file
await fileService.deleteRecordingFile(recording.uri);

// Move a recording file
const newUri = await fileService.moveRecordingFile(
  sourceUri,
  'new-filename.m4a'
);

// Check if file exists
const exists = await fileService.fileExists(uri);
```

## 📖 API Reference

### Types

```typescript
interface Recording {
  id: string;
  uri: string;
  name: string;
  duration: number;
  createdAt: Date;
}

interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  uri: string | null;
}

interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playingId: string | null;
}
```

### Hooks

#### `useAudioRecording(options?)`

Returns:
- `startRecording()` - Start recording
- `stopRecording()` - Stop recording
- `pauseRecording()` - Pause/resume recording
- `saveRecording(name?)` - Save current recording
- `discardRecording()` - Discard current recording
- `state` - Current recording state
- `hasPermission` - Permission status
- `isLoading` - Loading state
- `requestPermission()` - Request microphone permission

Options:
- `recordingOptions?: RecordingOptions` - Recording configuration
- `onStateChange?: (state: RecordingState) => void` - State change callback
- `onRecordingSaved?: (recording: Recording) => void` - Called when recording is saved
- `onError?: (error: Error) => void` - Error callback

#### `useAudioPlayback(options?)`

Returns:
- `togglePlayback(recording)` - Toggle playback for a recording
- `stopPlayback()` - Stop current playback
- `state` - Current playback state
- `isPlaying(id)` - Check if a recording is playing
- `getPlayingId()` - Get currently playing recording ID

Options:
- `onStateChange?: (state: PlaybackState) => void` - State change callback
- `onError?: (error: Error) => void` - Error callback

#### `useAudioRecordings()`

Returns:
- `recordings` - Array of saved recordings
- `isLoading` - Loading state
- `error` - Error state
- `loadRecordings()` - Manually load recordings
- `deleteRecording(id)` - Delete a recording
- `refreshRecordings()` - Refresh the recordings list

### Services

#### `AudioFileService`

- `loadRecordings(): Promise<Recording[]>`
- `saveRecordingMetadata(recordings: Recording[]): Promise<void>`
- `deleteRecordingFile(uri: string): Promise<void>`
- `moveRecordingFile(fromUri: string, fileName: string): Promise<string>`
- `fileExists(uri: string): Promise<boolean>`

#### `AudioRecordingService`

- `static requestPermissions(): Promise<boolean>`
- `startRecording(): Promise<void>`
- `stopRecording(): Promise<void>`
- `pauseRecording(): void`
- `saveRecording(name?: string): Promise<Recording>`
- `discardRecording(): Promise<void>`
- `getState(): RecordingState`
- `getUri(): string | null`
- `cleanup(): void`

#### `AudioPlaybackService`

- `togglePlayback(recording: Recording): Promise<void>`
- `stopPlayback(): Promise<void>`
- `getState(): PlaybackState`
- `isPlaying(recordingId: string): boolean`
- `getPlayingId(): string | null`
- `cleanup(): void`

## ⚙️ Configuration

You can customize the service configuration:

```typescript
import { AudioFileService } from './services/audio';

const fileService = new AudioFileService({
  recordingsDirectory: '/custom/path/recordings/',
  metadataFileName: '/custom/path/metadata.json',
});
```

## 📝 Complete Example

```tsx
import {
  useAudioRecording,
  useAudioPlayback,
  useAudioRecordings,
} from './services/audio';

function AudioRecorderApp() {
  const recording = useAudioRecording({
    onRecordingSaved: () => {
      recordings.refreshRecordings();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const playback = useAudioPlayback({
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const recordings = useAudioRecordings();

  return (
    <View>
      {/* Recording Controls */}
      <Button
        title={recording.state.isRecording ? 'Stop' : 'Record'}
        onPress={
          recording.state.isRecording
            ? recording.stopRecording
            : recording.startRecording
        }
      />

      {recording.state.isRecording && (
        <Button title="Pause" onPress={recording.pauseRecording} />
      )}

      {recording.state.uri && !recording.state.isRecording && (
        <>
          <Button title="Save" onPress={() => recording.saveRecording()} />
          <Button title="Discard" onPress={recording.discardRecording} />
        </>
      )}

      <Text>Duration: {recording.state.duration.toFixed(1)}s</Text>

      {/* Recordings List */}
      <FlatList
        data={recordings.recordings}
        renderItem={({ item }) => (
          <View>
            <Text>{item.name}</Text>
            <Text>{item.duration}s</Text>
            <Button
              title={playback.isPlaying(item.id) ? 'Pause' : 'Play'}
              onPress={() => playback.togglePlayback(item)}
            />
            <Button
              title="Delete"
              onPress={() => recordings.deleteRecording(item.id)}
            />
          </View>
        )}
      />
    </View>
  );
}
```

## 🗑️ Temporary Recordings

The service supports temporary recordings that are automatically cleaned up when the app closes. Temporary recordings are stored in the cache directory and can be deleted by the system when storage is low.

### Using Temporary Recordings

```tsx
import { useAudioRecording, useAudioRecordings } from './services/audio';

function MyComponent() {
  const recording = useAudioRecording();
  const recordings = useAudioRecordings();

  // Save as temporary (will be cleaned up on app close)
  const saveAsTemporary = async () => {
    await recording.saveRecordingAsTemporary('Temp Recording');
  };

  // Convert temporary to permanent
  const makePermanent = async (tempRecording) => {
    await recordings.convertTemporaryToPermanent(tempRecording);
  };

  // Clean up all temporary recordings manually
  const cleanup = async () => {
    await recordings.cleanupTemporaryRecordings();
  };

  return (
    <View>
      <Button title="Save Temporary" onPress={saveAsTemporary} />
      <Button title="Cleanup Temp" onPress={cleanup} />
      
      {/* Show temporary recordings */}
      {recordings.temporaryRecordings.map(rec => (
        <View key={rec.id}>
          <Text>{rec.name} (Temporary)</Text>
          <Button title="Make Permanent" onPress={() => makePermanent(rec)} />
        </View>
      ))}
    </View>
  );
}
```

### Cleanup on App Start

To automatically clean up temporary recordings when the app starts:

```tsx
import { useEffect } from 'react';
import { cleanupTemporaryRecordings } from './services/audio';

function App() {
  useEffect(() => {
    // Clean up temporary recordings from previous session
    cleanupTemporaryRecordings().catch(console.error);
  }, []);

  return <YourApp />;
}
```

## 🧪 Testing

The service includes comprehensive integration tests to ensure everything works as expected.

### Running Tests

```bash
# Run all tests
npm test

# Run only audio service tests
npm run test:audio

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Test Coverage

The test suite covers:
- ✅ File service operations (save, load, delete, cleanup)
- ✅ Recording service (start, stop, pause, save)
- ✅ Playback service (play, pause, stop, switch)
- ✅ Full integration flows
- ✅ Temporary recordings
- ✅ Error handling

See `__tests__/README.md` for detailed testing documentation.

## 📋 Notes

- ✅ **Self-contained**: All code is in the `audio` folder - just copy and paste!
- ✅ **UI-agnostic**: Services work with any UI framework
- ✅ **Type-safe**: Full TypeScript support
- ✅ **React hooks included**: Easy integration for React components
- ✅ **Services can be used directly**: Not limited to React
- ✅ **Automatic cleanup**: Resources are cleaned up on unmount
- ✅ **Permission handling**: Automatically requests permissions when needed
- ✅ **Audio mode management**: Handles iOS audio mode configuration automatically
- ✅ **Temporary recordings**: Support for temporary recordings that are cleaned up on app close
- ✅ **Fully tested**: Comprehensive integration tests included

## 📁 File Structure

```
services/audio/
├── hooks/                    # React hooks (optional)
│   ├── useAudioRecording.ts
│   ├── useAudioPlayback.ts
│   ├── useAudioRecordings.ts
│   └── index.ts
├── __tests__/                # Integration tests
│   ├── setup.ts
│   ├── fileService.test.ts
│   ├── recordingService.test.ts
│   ├── playbackService.test.ts
│   ├── integration.test.ts
│   └── README.md
├── fileService.ts            # File management service
├── playbackService.ts         # Playback service
├── recordingService.ts        # Recording service
├── types.ts                  # TypeScript types
├── utils.ts                  # Utility functions
├── index.ts                  # Main exports
└── README.md                 # This file
```

## 🔄 Migration Guide

If you're moving from the old structure:

1. **Old imports:**
   ```tsx
   import { useAudioRecording } from '@/hooks/useAudioRecording';
   ```

2. **New imports:**
   ```tsx
   import { useAudioRecording } from '@/services/audio';
   ```

That's it! Everything else works the same.

## 📄 License

This service is part of your project and follows your project's license.
