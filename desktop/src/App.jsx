
import { useEffect, useRef, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || '';

function App() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [conversationActive, setConversationActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('Voice mode is off');
  const [lastHeard, setLastHeard] = useState('');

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

    setMessages(previous => [
      ...previous,
      { role: 'user', content: text }
    ]);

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

      setMessages(previous => [
        ...previous,
        { role: 'assistant', content: data.reply }
      ]);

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

    console.log('Processing speech:', spokenText);

    if (!activeRef.current) {
      const normalized = spokenText.toLowerCase().replace(/[.,!?]/g, '');
      const wakePattern = /\b(?:hi|hey|hello)\s+kora\b/i;

      if (!wakePattern.test(normalized)) {
        setVoiceStatus(`Waiting for Hi KORA... Heard: ${spokenText}`);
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
      console.log('KORA microphone started');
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
        const heard = finalTranscript.trim();

        console.log('KORA HEARD:', heard);
        setLastHeard(heard);

        processSpeechRef.current?.(heard);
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
      console.log('KORA microphone stopped');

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
    setLastHeard('');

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

  async function sendMessage(event) {
    event.preventDefault();

    const text = message.trim();
    if (!text || loading) return;

    setMessage('');
    await sendToKora(text);
  }

  return (
    <main className="kora-app">
      <header className="top-bar">
        <div className="brand">
          <div className="brand-icon">K</div>
          <div>
            <h1>KORA</h1>
            <span>Your personal AI companion</span>
          </div>
        </div>

        <div className="status">
          <span className="status-dot"></span>
          {voiceEnabled ? 'Voice Active' : 'Online'}
        </div>
      </header>

      <section className="companion">
        <div className="avatar">
          <div className="avatar-glow"></div>
          <div className="avatar-placeholder">K</div>
        </div>

        <h2>Hello, I'm KORA.</h2>
        <p>Your world, your thoughts, your AI companion.</p>

        <span className="listening-status">{voiceStatus}</span>

        <button
          type="button"
          className="send-button"
          onClick={voiceEnabled ? disableVoice : enableVoice}
        >
          {voiceEnabled ? 'Disable Voice' : 'Activate KORA'}
        </button>

        {voiceEnabled && (
          <p>
            {conversationActive
              ? 'Conversation active. Say Goodbye to end.'
              : 'Say Hi KORA to start talking.'}
          </p>
        )}

        {lastHeard && (
          <p style={{ fontSize: '13px', opacity: 0.7 }}>
            Last heard: {lastHeard}
          </p>
        )}
      </section>

      <section className="chat-panel">
        <div className="chat-messages">
          <div className="welcome-message">
            <strong>KORA</strong>
            <p>Hi! I'm here. What would you like to talk about?</p>
          </div>

          {messages.map((item, index) => (
            <div className="welcome-message" key={index}>
              <strong>{item.role === 'user' ? 'YOU' : 'KORA'}</strong>
              <p>{item.content}</p>
            </div>
          ))}
        </div>

        {error && (
          <p role="alert" style={{ color: '#ff8585', fontSize: '13px' }}>
            {error}
          </p>
        )}

        <form className="message-form" onSubmit={sendMessage}>
          <input
            value={message}
            onChange={event => setMessage(event.target.value)}
            placeholder="Talk to KORA..."
            disabled={loading}
          />

          <button
            type="submit"
            className="send-button"
            disabled={loading || !message.trim()}
          >
            {loading ? 'Wait...' : 'Send'}
          </button>
        </form>
      </section>

      <footer>Made with care. Always here.</footer>
    </main>
  );
}

export default App;
