
import { useEffect, useRef, useState } from 'react';
import KoraScene from './components/kora/KoraScene';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || '';

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [conversationActive, setConversationActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('Voice mode is off');

  const recognitionRef = useRef(null);
  const enabledRef = useRef(false);
  const busyRef = useRef(false);
  const activeRef = useRef(false);
  const conversationIdRef = useRef(null);
  const restartTimerRef = useRef(null);
  const processSpeechRef = useRef(null);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  function speak(text) {
    return new Promise(resolve => {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;

      utterance.onend = resolve;
      utterance.onerror = resolve;

      window.speechSynthesis.speak(utterance);
    });
  }

  function startRecognition() {
    if (!enabledRef.current || busyRef.current) return;

    try {
      recognitionRef.current?.start();
    } catch (err) {
      console.log('Recognition start:', err.message);
    }
  }

  async function sendToKora(text) {
    if (busyRef.current) return;

    busyRef.current = true;
    setLoading(true);
    setError('');
    setVoiceStatus('KORA is thinking...');

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationIdRef.current
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'KORA could not respond.');
      }

      conversationIdRef.current = data.conversation_id;
      setConversationId(data.conversation_id);

      setVoiceStatus('KORA is speaking...');
      await speak(data.reply);

      setVoiceStatus("I'm listening. Go ahead.");
    } catch (err) {
      setError(err.message || 'Could not connect to KORA.');
      setVoiceStatus('Something went wrong.');
    } finally {
      setLoading(false);
      busyRef.current = false;

      if (enabledRef.current) {
        startRecognition();
      }
    }
  }

  async function handleSpeech(text) {
    const spokenText = text.trim();

    if (!spokenText || busyRef.current) return;

    if (!activeRef.current) {
      const normalized = spokenText.toLowerCase().replace(/[.,!?]/g, '');
      const wakePattern = /\b(?:hi|hey|hello)\s+kora\b/i;

      if (!wakePattern.test(normalized)) {
        setVoiceStatus('Waiting for Hi KORA...');
        return;
      }

      activeRef.current = true;
      setConversationActive(true);

      const match = normalized.match(wakePattern);
      const remainingText = normalized
        .slice(match.index + match[0].length)
        .trim();

      if (remainingText) {
        await sendToKora(remainingText);
      } else {
        busyRef.current = true;
        setVoiceStatus('KORA is responding...');

        await speak("Hi! I'm here. What would you like to talk about?");

        busyRef.current = false;
        setVoiceStatus("I'm listening. Go ahead.");
        startRecognition();
      }

      return;
    }

    if (/^(goodbye|bye kora|stop listening|that's all)$/i.test(spokenText)) {
      activeRef.current = false;
      setConversationActive(false);
      busyRef.current = true;

      await speak("Alright! I'll be here whenever you need me.");

      busyRef.current = false;
      setVoiceStatus('Waiting for Hi KORA...');
      startRecognition();
      return;
    }

    await sendToKora(spokenText);
  }

  processSpeechRef.current = handleSpeech;

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported. Please use Google Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setVoiceStatus(
        activeRef.current
          ? "I'm listening. Go ahead."
          : 'Waiting for Hi KORA...'
      );
    };

    recognition.onresult = event => {
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];

        if (result.isFinal) {
          finalTranscript += result[0].transcript + ' ';
        } else {
          setVoiceStatus(`Hearing: ${result[0].transcript}`);
        }
      }

      if (finalTranscript.trim()) {
        processSpeechRef.current?.(finalTranscript.trim());
      }
    };

    recognition.onerror = event => {
      console.error('KORA recognition error:', event.error);

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        enabledRef.current = false;
        setVoiceEnabled(false);
        setError('Microphone access denied. Allow microphone access in Chrome.');
        setVoiceStatus('Microphone permission required');
      } else if (event.error === 'network') {
        setError('Speech recognition network error. Check your internet connection.');
      } else if (
        event.error !== 'no-speech' &&
        event.error !== 'aborted'
      ) {
        setError(`Recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (enabledRef.current && !busyRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = setTimeout(startRecognition, 1000);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      enabledRef.current = false;
      clearTimeout(restartTimerRef.current);
      recognition.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function enableVoice() {
    setError('');

    if (!recognitionRef.current) {
      setError('Speech recognition unavailable. Use Google Chrome.');
      return;
    }

    enabledRef.current = true;
    setVoiceEnabled(true);
    setVoiceStatus('Starting microphone...');

    startRecognition();
  }

  function disableVoice() {
    enabledRef.current = false;
    activeRef.current = false;
    busyRef.current = false;

    setVoiceEnabled(false);
    setConversationActive(false);
    setVoiceStatus('Voice mode is off');

    clearTimeout(restartTimerRef.current);
    recognitionRef.current?.stop();
    window.speechSynthesis?.cancel();
  }

  return (
    <KoraScene
      voiceEnabled={voiceEnabled}
      voiceStatus={voiceStatus}
      conversationActive={conversationActive}
      loading={loading}
      error={error}
      onToggleVoice={voiceEnabled ? disableVoice : enableVoice}
    />
  );
}

export default App;
