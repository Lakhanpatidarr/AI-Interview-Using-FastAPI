from fastapi import HTTPException

from model.interview import Answer, InterviewStatusEnum, InterviewSession
from store.session_store import SESSION_STORE
import uuid


def create_session() -> InterviewSession:
    session_id = str(uuid.uuid4())
    interview_session = InterviewSession(session_id=session_id)
    SESSION_STORE[session_id] = interview_session
    return interview_session


def get_session(session_id: str) -> InterviewSession:
    session = SESSION_STORE.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return session


def save_answer(answer: str | None, skipped: bool, session: InterviewSession):
    question = session.questions[session.current_index]

    session.answers.append(
        Answer(question=question, answer=None if skipped else answer, skipped=skipped)
    )
    session.current_index += 1
    if session.current_index >= len(session.questions):
        session.status = InterviewStatusEnum.COMPLETED
