# Audio Service Integration Tests

This directory contains comprehensive integration tests for the audio service to ensure everything works as expected.

## Test Structure

```
__tests__/
├── setup.ts                    # Test setup and mocks
├── fileService.test.ts         # File service tests
├── recordingService.test.ts    # Recording service tests
├── playbackService.test.ts     # Playback service tests
├── integration.test.ts         # Full integration tests
└── README.md                   # This file
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run only audio service tests
```bash
npm run test:audio
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

## Test Coverage

The test suite covers:

### File Service Tests (`fileService.test.ts`)
- ✅ Directory management (permanent and temporary)
- ✅ Saving and loading recordings metadata
- ✅ File operations (move, delete, exists)
- ✅ Temporary recordings cleanup
- ✅ Converting temporary to permanent

### Recording Service Tests (`recordingService.test.ts`)
- ✅ Permission requests
- ✅ Starting/stopping recording
- ✅ Pause/resume functionality
- ✅ Saving recordings (permanent and temporary)
- ✅ Discarding recordings
- ✅ Duration tracking
- ✅ State management

### Playback Service Tests (`playbackService.test.ts`)
- ✅ Starting/stopping playback
- ✅ Pause/resume playback
- ✅ Switching between recordings
- ✅ Playback state management
- ✅ Error handling

### Integration Tests (`integration.test.ts`)
- ✅ Full recording cycle (record → save → play → delete)
- ✅ Temporary recording flow
- ✅ Pause/resume during recording
- ✅ Multiple recordings and playback switching
- ✅ Temporary recordings cleanup
- ✅ Error scenarios

## Test Mocks

The tests use mocks for:
- `expo-file-system/legacy` - File system operations
- `expo-audio` - Audio recording and playback

Mocks are configured in `setup.ts` to simulate:
- File system operations (read, write, delete, move)
- Audio recorder state and operations
- Audio player state and operations
- Permission requests

## Writing New Tests

When adding new features, add corresponding tests:

1. **Unit tests** - Test individual service methods
2. **Integration tests** - Test full workflows
3. **Error handling** - Test error scenarios

Example test structure:

```typescript
describe('FeatureName', () => {
  beforeEach(() => {
    // Setup
  });

  it('should do something', async () => {
    // Arrange
    // Act
    // Assert
  });
});
```

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Reset mocks and state between tests
3. **Coverage**: Aim for high test coverage (>80%)
4. **Readability**: Use descriptive test names
5. **Speed**: Keep tests fast (<100ms each)

## Continuous Integration

These tests are designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions
- name: Run tests
  run: npm test

- name: Generate coverage
  run: npm run test:coverage
```

## Troubleshooting

### Tests failing with module not found
- Ensure all dependencies are installed: `npm install`
- Check that `jest.config.js` is properly configured

### Mocks not working
- Verify `setup.ts` is loaded in `jest.config.js`
- Check that mocks are reset in `beforeEach`

### Async test issues
- Always use `async/await` for async operations
- Use proper timeout for long-running operations

## Coverage Goals

- **Statements**: >85%
- **Branches**: >80%
- **Functions**: >85%
- **Lines**: >85%

Run `npm run test:coverage` to see current coverage.
