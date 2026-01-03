import {
  AudioModule,
  createAudioPlayer,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import {
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  moveAsync,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface Recording {
  id: string;
  uri: string;
  name: string;
  duration: number;
  createdAt: Date;
}

const RECORDINGS_DIR = `${documentDirectory || ''}recordings/`;
const METADATA_FILE = `${documentDirectory || ''}recordings_metadata.json`;

function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function ensureRecordingsDir() {
  const dirInfo = await getInfoAsync(RECORDINGS_DIR);
  if (!dirInfo.exists) {
    await makeDirectoryAsync(RECORDINGS_DIR, { intermediates: true });
  }
}

async function loadRecordings(): Promise<Recording[]> {
  try {
    await ensureRecordingsDir();
    const fileInfo = await getInfoAsync(METADATA_FILE);
    if (!fileInfo.exists) {
      return [];
    }
    const content = await readAsStringAsync(METADATA_FILE);
    const recordings = JSON.parse(content);
    return recordings.map((r: any) => ({
      ...r,
      createdAt: new Date(r.createdAt),
    }));
  } catch (error) {
    console.error('Error loading recordings:', error);
    return [];
  }
}

async function saveRecordingMetadata(recordings: Recording[]) {
  try {
    await ensureRecordingsDir();
    await writeAsStringAsync(
      METADATA_FILE,
      JSON.stringify(recordings, null, 2)
    );
  } catch (error) {
    console.error('Error saving metadata:', error);
  }
}

async function deleteRecordingFile(uri: string) {
  try {
    const fileInfo = await getInfoAsync(uri);
    if (fileInfo.exists) {
      await deleteAsync(uri);
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
}

export default function RecordingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasUnsavedRecording, setHasUnsavedRecording] = useState(false);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  // Request microphone permission on mount
  useEffect(() => {
    (async () => {
      try {
        const status = await AudioModule.requestRecordingPermissionsAsync();
        setHasPermission(status.granted);
        if (!status.granted) {
          Alert.alert(
            'Permission Required',
            'Please grant microphone permission to record audio.',
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error('Error requesting permissions:', error);
        setHasPermission(false);
      }
    })();
  }, []);

  // Load saved recordings on mount
  useEffect(() => {
    loadRecordings().then(setRecordings);
  }, []);

  // Timer effect
  useEffect(() => {
    if (isRecording && !isPaused) {
      startTimeRef.current = Date.now() - recordingDuration * 1000;
      durationIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setRecordingDuration(elapsed);
      }, 100);
    } else {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    }

    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [isRecording, isPaused, recordingDuration]);

  const startRecording = async () => {
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Microphone permission is required to record.');
      return;
    }

    try {
      // Set audio mode to allow recording (required on iOS)
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
      setIsPaused(false);
      setRecordingDuration(0);
      startTimeRef.current = Date.now();
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert('Error', 'Failed to start recording.');
    }
  };

  const pauseRecording = () => {
    if (isPaused) {
      audioRecorder.record();
      setIsPaused(false);
      startTimeRef.current = Date.now() - recordingDuration * 1000;
    } else {
      audioRecorder.pause();
      setIsPaused(true);
    }
  };

  const stopRecording = async () => {
    try {
      await audioRecorder.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (audioRecorder.uri) {
        setHasUnsavedRecording(true);
      }
      // Reset audio mode after recording stops (allows normal playback)
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  };

  const saveRecording = async () => {
    try {
      const uri = audioRecorder.uri;
      if (!uri) {
        Alert.alert('Error', 'No recording to save.');
        return;
      }

      await ensureRecordingsDir();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `recording-${timestamp}.m4a`;
      const newUri = `${RECORDINGS_DIR}${fileName}`;

      // Move the recording to our recordings directory
      await moveAsync({
        from: uri,
        to: newUri,
      });

      const newRecording: Recording = {
        id: timestamp,
        uri: newUri,
        name: `Recording ${new Date().toLocaleString()}`,
        duration: recordingDuration,
        createdAt: new Date(),
      };

      const updatedRecordings = [newRecording, ...recordings];
      setRecordings(updatedRecordings);
      await saveRecordingMetadata(updatedRecordings);

      setHasUnsavedRecording(false);
      setRecordingDuration(0);
      Alert.alert('Success', 'Recording saved successfully!');
    } catch (error) {
      console.error('Error saving recording:', error);
      Alert.alert('Error', 'Failed to save recording.');
    }
  };

  const discardRecording = async () => {
    try {
      if (audioRecorder.uri) {
        await deleteRecordingFile(audioRecorder.uri);
      }
      setHasUnsavedRecording(false);
      setRecordingDuration(0);
    } catch (error) {
      console.error('Error discarding recording:', error);
    }
  };

  const handleRecordButtonPress = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      // If there's an unsaved recording, discard it first
      if (hasUnsavedRecording) {
        Alert.alert(
          'Unsaved Recording',
          'You have an unsaved recording. Starting a new recording will discard it.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Discard & Record',
              style: 'destructive',
              onPress: async () => {
                await discardRecording();
                startRecording();
              },
            },
          ]
        );
        return;
      }
      startRecording();
    }
  };

  const handleSave = () => {
    saveRecording();
  };

  const handleDiscard = () => {
    Alert.alert(
      'Discard Recording?',
      'Are you sure you want to discard this recording?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: discardRecording },
      ]
    );
  };

  const deleteRecording = async (id: string) => {
    const recording = recordings.find((r) => r.id === id);
    if (!recording) return;

    Alert.alert(
      'Delete Recording?',
      'Are you sure you want to delete this recording?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRecordingFile(recording.uri);
              const updatedRecordings = recordings.filter((r) => r.id !== id);
              setRecordings(updatedRecordings);
              await saveRecordingMetadata(updatedRecordings);
            } catch (error) {
              console.error('Error deleting recording:', error);
              Alert.alert('Error', 'Failed to delete recording.');
            }
          },
        },
      ]
    );
  };

  const currentPlayerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const togglePlayback = async (item: Recording) => {
    try {
      if (playingId === item.id) {
        // Toggle current recording
        if (currentPlayerRef.current) {
          if (currentPlayerRef.current.playing) {
            currentPlayerRef.current.pause();
            setIsPlaying(false);
          } else {
            await currentPlayerRef.current.play();
            setIsPlaying(true);
          }
        }
      } else {
        // Stop current and start new
        if (currentPlayerRef.current) {
          currentPlayerRef.current.pause();
          currentPlayerRef.current.release();
          currentPlayerRef.current = null;
        }
        
        // Verify file exists before creating player
        const fileInfo = await getInfoAsync(item.uri);
        if (!fileInfo.exists) {
          Alert.alert('Error', 'Recording file not found.');
          return;
        }
        
        // Ensure audio mode allows playback (not recording mode)
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
        
        // Create new player with the recording URI
        const newPlayer = createAudioPlayer(item.uri);
        currentPlayerRef.current = newPlayer;
        setPlayingId(item.id);
        
        // Wait for player to load and be ready, then play
        try {
          // Poll until player is ready (has loaded the source)
          let attempts = 0;
          const maxAttempts = 50; // 5 seconds max wait
          
          while (attempts < maxAttempts) {
            const status = newPlayer.currentStatus;
            if (status.isLoaded) {
              await newPlayer.play();
              setIsPlaying(true);
              return;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
          }
          
          // If still not loaded, try playing anyway
          await newPlayer.play();
          setIsPlaying(true);
        } catch (error) {
          console.error('Error playing audio:', error);
          console.error('URI:', item.uri);
          Alert.alert('Error', `Failed to play recording: ${error instanceof Error ? error.message : 'Unknown error'}`);
          setPlayingId(null);
          setIsPlaying(false);
          if (currentPlayerRef.current) {
            currentPlayerRef.current.release();
            currentPlayerRef.current = null;
          }
        }
      }
    } catch (error) {
      console.error('Error in togglePlayback:', error);
      Alert.alert('Error', `Failed to play recording: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Monitor playback status
  useEffect(() => {
    if (!currentPlayerRef.current || !playingId) {
      return;
    }

    const checkStatus = setInterval(() => {
      if (currentPlayerRef.current) {
        const playing = currentPlayerRef.current.playing;
        setIsPlaying(playing);
        
        // If playback finished, reset state
        if (!playing && playingId) {
          const status = currentPlayerRef.current.currentStatus;
          // Check if playback completed (reached end)
          if (status.duration > 0 && Math.abs(status.currentTime - status.duration) < 0.1) {
            setPlayingId(null);
            setIsPlaying(false);
            currentPlayerRef.current.release();
            currentPlayerRef.current = null;
          }
        }
      }
    }, 100);

    return () => clearInterval(checkStatus);
  }, [playingId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (currentPlayerRef.current) {
        currentPlayerRef.current.release();
      }
    };
  }, []);

  const RecordingItem = ({ item }: { item: Recording }) => {
    const itemIsPlaying = playingId === item.id && isPlaying;

    return (
      <View style={[styles.recordingItem, isDark && styles.recordingItemDark]}>
        <View style={styles.recordingInfo}>
          <ThemedText style={styles.recordingName}>{item.name}</ThemedText>
          <ThemedText style={styles.recordingMeta}>
            {formatTime(item.duration)} • {item.createdAt.toLocaleDateString()}
          </ThemedText>
        </View>
        <View style={styles.recordingActions}>
          <TouchableOpacity
            style={[styles.playButton, itemIsPlaying && styles.playButtonActive]}
            onPress={() => togglePlayback(item)}
          >
            <View style={styles.playIcon}>
              {itemIsPlaying ? (
                <>
                  <View style={styles.pauseBar} />
                  <View style={styles.pauseBar} />
                </>
              ) : (
                <View style={styles.playTriangle} />
              )}
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteRecording(item.id)}
          >
            <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
      <ThemedView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText type="title">Voice Recorder</ThemedText>
        </View>

        {/* Timer Display */}
        <View style={styles.timerContainer}>
          <Text style={[styles.timer, isDark && styles.timerDark]}>
            {formatTime(recordingDuration)}
          </Text>
          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={[styles.recordingDot, isPaused && styles.pausedDot]} />
              <ThemedText style={styles.recordingText}>
                {isPaused ? 'Paused' : 'Recording'}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Waveform Placeholder */}
        {!isRecording && recordings.length === 0 && (
          <View style={styles.waveformContainer}>
            <View style={styles.waveform}>
              {[...Array(30)].map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.waveformBar,
                    {
                      height: 20,
                      backgroundColor: isDark ? '#666' : '#ccc',
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        )}

        {/* Controls */}
        <View style={styles.controlsContainer}>
          {isRecording && (
            <TouchableOpacity
              style={[styles.controlButton, styles.secondaryButton]}
              onPress={pauseRecording}
            >
              <View style={isPaused ? styles.playIcon : styles.pauseIcon}>
                {isPaused ? (
                  <View style={styles.playTriangle} />
                ) : (
                  <>
                    <View style={styles.pauseBar} />
                    <View style={styles.pauseBar} />
                  </>
                )}
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.recordButton, isRecording && styles.recordButtonActive]}
            onPress={handleRecordButtonPress}
          >
            <View style={[styles.recordButtonInner, isRecording && styles.stopIcon]} />
          </TouchableOpacity>

          {(isRecording || hasUnsavedRecording) && (
            <TouchableOpacity
              style={[styles.controlButton, styles.secondaryButton]}
              onPress={handleSave}
            >
              <View style={styles.checkIcon}>
                <View style={styles.checkShort} />
                <View style={styles.checkLong} />
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Hint Text */}
        <View style={styles.hintContainer}>
          <ThemedText style={styles.hintText}>
            {isRecording
              ? 'Tap the checkmark to save or stop to discard'
              : hasUnsavedRecording
              ? 'Tap the checkmark to save or record again to discard'
              : 'Tap the button to start recording'}
          </ThemedText>
        </View>

        {/* Discard button for unsaved recordings */}
        {hasUnsavedRecording && !isRecording && (
          <View style={styles.discardContainer}>
            <TouchableOpacity
              style={styles.discardButton}
              onPress={handleDiscard}
            >
              <ThemedText style={styles.discardButtonText}>Discard Recording</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Recordings List */}
        {recordings.length > 0 && (
          <View style={styles.recordingsContainer}>
            <ThemedText type="subtitle" style={styles.recordingsTitle}>
              Saved Recordings
            </ThemedText>
            <FlatList
              data={recordings}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <RecordingItem item={item} />}
              style={styles.recordingsList}
            />
          </View>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  containerDark: {
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 10,
    alignItems: 'center',
  },
  timerContainer: {
    alignItems: 'center',
    paddingTop: 30,
  },
  timer: {
    fontSize: 56,
    fontWeight: '200',
    fontVariant: ['tabular-nums'],
    color: '#000',
  },
  timerDark: {
    color: '#fff',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ff3b30',
    marginRight: 8,
  },
  pausedDot: {
    backgroundColor: '#ff9500',
  },
  recordingText: {
    fontSize: 14,
    color: '#ff3b30',
    fontWeight: '500',
  },
  waveformContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 100,
    gap: 3,
  },
  waveformBar: {
    width: 4,
    borderRadius: 2,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
    gap: 40,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff3b30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordButtonActive: {
    backgroundColor: '#ff3b30',
  },
  recordButtonInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#fff',
  },
  stopIcon: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#e5e5e5',
  },
  pauseIcon: {
    flexDirection: 'row',
    gap: 4,
  },
  pauseBar: {
    width: 6,
    height: 20,
    backgroundColor: '#333',
    borderRadius: 2,
  },
  playIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 16,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftColor: '#333',
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    marginLeft: 4,
  },
  checkIcon: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkShort: {
    position: 'absolute',
    width: 8,
    height: 3,
    backgroundColor: '#333',
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
    left: 2,
    top: 10,
  },
  checkLong: {
    position: 'absolute',
    width: 16,
    height: 3,
    backgroundColor: '#333',
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }],
    right: 0,
    top: 7,
  },
  hintContainer: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  hintText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  discardContainer: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  discardButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#ff3b30',
  },
  discardButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  recordingsContainer: {
    flex: 1,
    marginTop: 20,
    paddingBottom: 20,
  },
  recordingsTitle: {
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '600',
  },
  recordingsList: {
    flex: 1,
  },
  recordingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
  },
  recordingItemDark: {
    backgroundColor: '#1a1a1a',
  },
  recordingInfo: {
    flex: 1,
    marginRight: 12,
  },
  recordingName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  recordingMeta: {
    fontSize: 12,
    opacity: 0.6,
  },
  recordingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e5e5e5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonActive: {
    backgroundColor: '#4CAF50',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteButtonText: {
    color: '#ff3b30',
    fontSize: 14,
    fontWeight: '500',
  },
});
