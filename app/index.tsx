import { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RecordingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // UI state only - no actual recording functionality
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      setIsPaused(false);
    } else {
      setIsRecording(true);
    }
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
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
          <Text style={styles.timer}>00:00:00</Text>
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
        <View style={styles.waveformContainer}>
          <View style={styles.waveform}>
            {[...Array(30)].map((_, i) => (
              <View
                key={i}
                style={[
                  styles.waveformBar,
                  {
                    height: isRecording && !isPaused ? 20 + Math.random() * 40 : 20,
                    backgroundColor: isDark ? '#666' : '#ccc',
                  },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          {isRecording && (
            <TouchableOpacity
              style={[styles.controlButton, styles.secondaryButton]}
              onPress={togglePause}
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
            onPress={toggleRecording}
          >
            <View style={[styles.recordButtonInner, isRecording && styles.stopIcon]} />
          </TouchableOpacity>

          {isRecording && (
            <TouchableOpacity
              style={[styles.controlButton, styles.secondaryButton]}
              onPress={toggleRecording}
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
              : 'Tap the button to start recording'}
          </ThemedText>
        </View>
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
    paddingBottom: 40,
    alignItems: 'center',
  },
  hintText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
});
