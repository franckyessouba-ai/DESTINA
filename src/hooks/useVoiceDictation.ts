import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../data/translations';
import { getIdTokenHeader } from '../lib/firebase';

export type DictationStatus = 'idle' | 'listening' | 'transcribing';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getSpeechLocale(lang: LanguageCode): string {
  switch (lang) {
    case 'en':
      return 'en-US';
    case 'es':
      return 'es-ES';
    case 'pt':
      return 'pt-PT';
    case 'ar':
      return 'ar-SA';
    case 'ru':
      return 'ru-RU';
    case 'zh':
      return 'zh-CN';
    case 'fr':
    case 'fang':
    case 'wolof':
    case 'lingala':
    default:
      return 'fr-FR';
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Impossible de lire l’enregistrement audio.'));
    reader.readAsDataURL(blob);
  });
}

function joinDictatedText(base: string, spoken: string, maxLength: number): string {
  const cleanSpoken = spoken.trim();
  if (!cleanSpoken) return base.slice(0, maxLength);
  const trimmedEndBase = base.replace(/\s+$/, '');
  const combined = trimmedEndBase ? `${trimmedEndBase} ${cleanSpoken}` : cleanSpoken;
  return combined.slice(0, maxLength);
}

interface UseVoiceDictationOptions {
  lang: LanguageCode;
  maxLength: number;
  getCurrentText: () => string;
  onTextChange: (nextText: string) => void;
}

export function useVoiceDictation({
  lang,
  maxLength,
  getCurrentText,
  onTextChange,
}: UseVoiceDictationOptions) {
  const [status, setStatus] = useState<DictationStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const baseTextRef = useRef('');
  const maxTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);

  const onTextChangeRef = useRef(onTextChange);
  onTextChangeRef.current = onTextChange;
  const getCurrentTextRef = useRef(getCurrentText);
  getCurrentTextRef.current = getCurrentText;

  const hasNativeSpeech = Boolean(getSpeechRecognitionCtor());
  const hasMediaRecorder =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';
  const isSupported = hasNativeSpeech || hasMediaRecorder;

  const stopTimers = useCallback(() => {
    if (maxTimerRef.current) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (tickTimerRef.current) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const startTimers = useCallback(
    (onTimeout: () => void) => {
      stopTimers();
      setSecondsElapsed(0);
      tickTimerRef.current = window.setInterval(() => {
        setSecondsElapsed((s) => s + 1);
      }, 1000);
      maxTimerRef.current = window.setTimeout(onTimeout, 45_000);
    },
    [stopTimers]
  );

  const stopListening = useCallback(() => {
    stopTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setStatus('idle');
      }
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        releaseStream();
        setStatus('idle');
      }
      return;
    }
    releaseStream();
    setStatus('idle');
  }, [releaseStream, stopTimers]);

  const startRecorderFallback = useCallback(async () => {
    if (!hasMediaRecorder) {
      setError('La dictée vocale n’est pas disponible dans ce navigateur.');
      setStatus('idle');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      cancelledRef.current = false;
      baseTextRef.current = getCurrentTextRef.current();
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopTimers();
        releaseStream();
        mediaRecorderRef.current = null;
        const blobType = recorder.mimeType || chosenMime || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];

        if (cancelledRef.current || audioBlob.size < 400) {
          setStatus('idle');
          return;
        }

        setStatus('transcribing');
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const authHeaders = await getIdTokenHeader();
          const response = await fetch('/api/transcribe-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify({
              audioBase64,
              mimeType: blobType,
              lang,
            }),
          });
          if (!response.ok) {
            const payload = (await response.json().catch(() => ({}))) as { error?: string };
            throw new Error(
              payload.error || 'La dictée vocale n’a pas pu être convertie en texte.'
            );
          }
          const data = (await response.json()) as { text?: string };
          const transcribed = (data.text || '').trim();
          if (!transcribed) {
            setError('Aucune parole détectée. Rapprochez-vous du micro et réessayez.');
          } else {
            onTextChangeRef.current(
              joinDictatedText(baseTextRef.current, transcribed, maxLength)
            );
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de convertir votre voix en texte sur cet appareil.'
          );
        } finally {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('listening');
      startTimers(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      });
    } catch (err) {
      releaseStream();
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Autorisez l’accès au micro dans votre navigateur pour dicter en texte.');
      } else {
        setError('Micro indisponible sur cet appareil ou ce navigateur.');
      }
      setStatus('idle');
    }
  }, [hasMediaRecorder, lang, maxLength, releaseStream, startTimers, stopTimers]);

  const startListening = useCallback(() => {
    setError(null);
    const SpeechCtor = getSpeechRecognitionCtor();

    if (!SpeechCtor) {
      void startRecorderFallback();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = getSpeechLocale(lang);

      baseTextRef.current = getCurrentTextRef.current();
      recognitionRef.current = recognition;
      let fellBack = false;

      recognition.onresult = (event) => {
        let spoken = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const seg = event.results[i]?.[0]?.transcript || '';
          if (seg) {
            spoken += (spoken ? ' ' : '') + seg.trim();
          }
        }
        onTextChangeRef.current(joinDictatedText(baseTextRef.current, spoken, maxLength));
      };

      recognition.onerror = (event) => {
        const code = event.error || '';
        stopTimers();
        if (code === 'not-allowed' || code === 'audio-capture') {
          recognitionRef.current = null;
          setError('Autorisez l’accès au micro dans votre navigateur pour dicter votre message.');
          setStatus('idle');
          return;
        }
        if (
          (code === 'service-not-allowed' || code === 'network' || code === 'language-not-supported') &&
          hasMediaRecorder
        ) {
          fellBack = true;
          recognitionRef.current = null;
          try {
            recognition.abort();
          } catch {
            // ignore
          }
          void startRecorderFallback();
          return;
        }
        if (code && code !== 'no-speech' && code !== 'aborted') {
          setError('Dictée interrompue. Réessayez ou tapez votre message.');
        }
        recognitionRef.current = null;
        setStatus('idle');
      };

      recognition.onend = () => {
        if (fellBack) return;
        stopTimers();
        recognitionRef.current = null;
        setStatus('idle');
      };

      recognition.start();
      setStatus('listening');
      startTimers(() => {
        try {
          recognition.stop();
        } catch {
          setStatus('idle');
        }
      });
    } catch {
      recognitionRef.current = null;
      void startRecorderFallback();
    }
  }, [hasMediaRecorder, lang, maxLength, startRecorderFallback, startTimers, stopTimers]);

  const toggleListening = useCallback(() => {
    if (status === 'transcribing') return;
    if (status === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, status, stopListening]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopTimers();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      releaseStream();
    };
  }, [releaseStream, stopTimers]);

  return {
    status,
    isSupported,
    secondsElapsed,
    error,
    clearError,
    toggleListening,
    stopListening,
  };
}
