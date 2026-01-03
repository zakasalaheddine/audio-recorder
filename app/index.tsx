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
import {
  useAudioPlayback,
  useAudioRecording,
  useAudioRecordings,
  type Recording,
} from '@/services/audio';

function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function RecordingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Use the audio recording hook
  const {
    startRecording,
    stopRecording,
    pauseRecording,
    saveRecording,
    discardRecording,
    state: recordingState,
  } = useAudioRecording({
    onRecordingSaved: () => {
      Alert.alert('Success', 'Recording saved successfully!');
      recordings.refreshRecordings();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Use the audio playback hook
  const { togglePlayback, isPlaying } = useAudioPlayback({
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Use the recordings list hook
  const recordings = useAudioRecordings();

  const hasUnsavedRecording = recordingState.uri !== null && !recordingState.isRecording;

  const handleRecordButtonPress = async () => {
    if (recordingState.isRecording) {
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

  const handleSave = async () => {
    try {
      await saveRecording();
    } catch {
      // Error is handled by the hook's onError callback
    }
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

  const handleDeleteRecording = async (id: string) => {
    const recording = recordings.recordings.find((r) => r.id === id);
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
              await recordings.deleteRecording(id);
            } catch {
              Alert.alert('Error', 'Failed to delete recording.');
            }
          },
        },
      ]
    );
  };

  const RecordingItem = ({ item }: { item: Recording }) => {
    const itemIsPlaying = isPlaying(item.id);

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
            onPress={() => handleDeleteRecording(item.id)}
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
            {formatTime(recordingState.duration)}
          </Text>
          {recordingState.isRecording && (
            <View style={styles.recordingIndicator}>
              <View
                style={[
                  styles.recordingDot,
                  recordingState.isPaused && styles.pausedDot,
                ]}
              />
              <ThemedText style={styles.recordingText}>
                {recordingState.isPaused ? 'Paused' : 'Recording'}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Waveform Placeholder */}
        {!recordingState.isRecording && recordings.recordings.length === 0 && (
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
          {recordingState.isRecording && (
            <TouchableOpacity
              style={[styles.controlButton, styles.secondaryButton]}
              onPress={pauseRecording}
            >
              <View
                style={recordingState.isPaused ? styles.playIcon : styles.pauseIcon}
              >
                {recordingState.isPaused ? (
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
            style={[
              styles.recordButton,
              recordingState.isRecording && styles.recordButtonActive,
            ]}
            onPress={handleRecordButtonPress}
          >
            <View
              style={[
                styles.recordButtonInner,
                recordingState.isRecording && styles.stopIcon,
              ]}
            />
          </TouchableOpacity>

          {(recordingState.isRecording || hasUnsavedRecording) && (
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
            {recordingState.isRecording
              ? 'Tap the checkmark to save or stop to discard'
              : hasUnsavedRecording
              ? 'Tap the checkmark to save or record again to discard'
              : 'Tap the button to start recording'}
          </ThemedText>
        </View>

        {/* Discard button for unsaved recordings */}
        {hasUnsavedRecording && !recordingState.isRecording && (
          <View style={styles.discardContainer}>
            <TouchableOpacity
              style={styles.discardButton}
              onPress={handleDiscard}
            >
              <ThemedText style={styles.discardButtonText}>
                Discard Recording
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Recordings List */}
        {recordings.recordings.length > 0 && (
          <View style={styles.recordingsContainer}>
            <ThemedText type="subtitle" style={styles.recordingsTitle}>
              Saved Recordings
            </ThemedText>
            <FlatList
              data={recordings.recordings}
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
