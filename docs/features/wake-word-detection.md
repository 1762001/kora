# Wake-Word Detection

## 1. Overview

KORA is intended to activate through a custom voice phrase without requiring the user to click the microphone button.

Target wake phrase: Hi Kora

Model identifier: `hi_kora`

Technology: openWakeWord

Expected model format: ONNX

## 2. Requirements

- Detect the custom wake phrase.
- Run continuously while listening mode is enabled.
- Minimize false activations.
- Notify the frontend when the phrase is detected.
- Pause detection during command recording and assistant speech when appropriate.
- Resume listening after the response.

## 3. Architecture

Browser microphone audio is streamed to the FastAPI WebSocket endpoint.

The backend processes audio frames using openWakeWord and emits a wake-detected event when the model identifies the phrase.

## 4. WebSocket

Endpoint:

`/ws/wake-word`

Expected events:

- `ready`: Wake-word service is ready.
- `wake_detected`: Wake phrase detected.

## 5. Model

Expected location:

`app/models/hi_kora.onnx`

The trained model must be integrated into the backend before the custom wake phrase can work.

## 6. Training

The custom model is being developed using the openWakeWord training workflow.

Training should include:
- Positive samples of the target phrase.
- Diverse voices and pronunciations.
- Negative samples.
- Evaluation against false positives and missed detections.

## 7. Current Status

In progress.

The existing wake-word endpoint was initially tested with a built-in model. Custom "Hi Kora" model integration is pending.

## 8. Testing

- Test different voices.
- Test normal conversation without the wake phrase.
- Test background noise.
- Test microphone disconnection and reconnection.
- Measure false activation and missed detection rates.

## 9. Future Improvements

- Personalized voice samples.
- Better noise robustness.
- Adjustable detection threshold.
- Voice activity detection.
- Listening-state controls.
