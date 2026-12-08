import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { APP_CONSTANT } from "../util/constant";

import StartInterview from "../components/StartInterview";

import {
  submitAPI,
  reportAPI,
  endInterviewAPI,
} from "../services/interview";

import { playAudio } from "../util/audio";

import Interview from "../components/Interview";

import { useSpeechToText } from "../hooks/useSpeechToText";

import Report from "../components/Report";

import "../assets/css/InterviewPage.css";


const InterviewPage = () => {
  const [sessionId, setSessionId] = useState(null);

  const [status, setStatus] = useState(
    APP_CONSTANT.IDLE
  );

  const [question, setQuestion] = useState("");

  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(false);


  /*
   * Finish interview
   */
  const finishInterview = useCallback(async () => {
    setLoading(true);

    setStatus(APP_CONSTANT.COMPLETED);

    try {
      const data = await reportAPI(sessionId);

      if (!data) {
        return;
      }

      setReport(data.result);

    } catch (error) {
      console.error(
        "Failed to generate report:",
        error
      );
    } finally {
      setLoading(false);
    }
  }, [sessionId]);


  /*
   * Automatically submit answer
   * after 3 seconds of silence
   */
  const onAutoSubmit = useCallback(
    async (finalText) => {
      stopListening();

      if (!finalText.trim()) {
        console.log("Empty answer. Ignoring.");
        return;
      }

      try {
        const payload = {
          session_id: sessionId,
          answer: finalText,
          skip: false,
        };

        const data = await submitAPI(payload);

        if (data.interviewEnded) {
          await finishInterview();
          return;
        }

        setQuestion(data.nextQuestion);

        setStatus(APP_CONSTANT.ASKING);

      } catch (error) {
        console.error(
          "Failed to submit answer:",
          error
        );
      }
    },
    [sessionId, finishInterview]
  );


  /*
   * Speech-to-text hook
   */
  const {
    startListening,
    stopListening,
  } = useSpeechToText(onAutoSubmit);


  /*
   * End interview manually
   */
  const endInterview = useCallback(async () => {
    stopListening();

    try {
      await endInterviewAPI(sessionId);

      await finishInterview();

    } catch (error) {
      console.error(
        "Failed to end interview:",
        error
      );
    }
  }, [
    sessionId,
    stopListening,
    finishInterview,
  ]);


  /*
   * Skip current question
   */
  const skipQuestion = useCallback(async () => {
    stopListening();

    try {
      const payload = {
        session_id: sessionId,
        answer: "",
        skip: true,
      };

      const data = await submitAPI(payload);

      if (data.interviewEnded) {
        await finishInterview();
        return;
      }

      setQuestion(data.nextQuestion);

      setStatus(APP_CONSTANT.ASKING);

    } catch (error) {
      console.error(
        "Failed to skip question:",
        error
      );
    }
  }, [
    sessionId,
    stopListening,
    finishInterview,
  ]);


  /*
   * Play question and start microphone
   */
  useEffect(() => {
    if (status !== APP_CONSTANT.ASKING) {
      return;
    }

    if (!question) {
      return;
    }

    playAudio(question, () => {
      setStatus(APP_CONSTANT.LISTENING);

      startListening();
    });

  }, [
    status,
    question,
    startListening,
  ]);


  /*
   * Start interview
   */
  const startInterview = useCallback(
    async (data, session_id) => {
      setLoading(true);

      setSessionId(session_id);

      setQuestion(data.firstQuestion);

      setStatus(APP_CONSTANT.INTRO);

      const introText = data.introText;

      playAudio(introText, () => {
        setLoading(false);

        setStatus(APP_CONSTANT.ASKING);
      });
    },
    []
  );


  return (
    <>
      {loading && (
        <div className="loader"></div>
      )}


      {status === APP_CONSTANT.IDLE && (
        <StartInterview
          onClick={startInterview}
        />
      )}


      {(
        status === APP_CONSTANT.ASKING ||
        status === APP_CONSTANT.LISTENING
      ) && (
        <Interview
          skipQuestion={skipQuestion}
          endInterview={endInterview}
          state={status}
        />
      )}


      {status === APP_CONSTANT.COMPLETED && (
        <Report report={report} />
      )}
    </>
  );
};


export default InterviewPage;