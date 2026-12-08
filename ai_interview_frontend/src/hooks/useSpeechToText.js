import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export const useSpeechToText = (onSilence) => {
  const recognitionRef = useRef(null);
  const silenceTimeRef = useRef(null);
  const onSilenceRef = useRef(onSilence);
  const transcriptRef = useRef("");

  const [transcript, setTranscript] = useState("");

  // Always keep the latest callback
  useEffect(() => {
    onSilenceRef.current = onSilence;
  }, [onSilence]);

  // Start speech recognition
  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error(
        "SpeechRecognition is not supported in this browser."
      );
      return;
    }

    // Prevent multiple recognition instances
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    // Reset previous transcript
    transcriptRef.current = "";
    setTranscript("");

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.lang = "en-US";
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          finalText += text;
        } else {
          interimText += text;
        }
      }

      // Store final transcript in ref
      if (finalText) {
        transcriptRef.current = (
          transcriptRef.current +
          " " +
          finalText
        ).trim();

        setTranscript(transcriptRef.current);
      }

      // Any speech resets the silence timer
      if (finalText || interimText) {
        resetSilenceTimer();
      }
    };

    recognition.onerror = (event) => {
      console.error(
        "SpeechRecognition error:",
        event.error
      );
    };

    recognition.onend = () => {
      console.log("Speech recognition ended");
    };

    recognitionRef.current = recognition;

    recognition.start();

    console.log("Speech recognition started");
  }, []);

  // Reset 3-second silence timer
  const resetSilenceTimer = useCallback(() => {
    clearTimeout(silenceTimeRef.current);

    silenceTimeRef.current = setTimeout(() => {
      const finalTranscript = transcriptRef.current.trim();

      console.log(
        "3 seconds silence detected:",
        finalTranscript
      );

      onSilenceRef.current(finalTranscript);
    }, 3000);
  }, []);

  // Stop listening
  const stopListening = useCallback(() => {
    clearTimeout(silenceTimeRef.current);

    silenceTimeRef.current = null;

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    console.log("Speech recognition stopped");
  }, []);

  // Cleanup when component unmounts
  useEffect(() => {
    return () => {
      clearTimeout(silenceTimeRef.current);

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  return {
    transcript,
    startListening,
    stopListening,
    resetSilenceTimer,
  };
};