from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel
from typing import Optional
from fastapi import HTTPException
from google.genai import errors
load_dotenv()

client = genai.Client()


class InterviewQuestionsResponse(BaseModel):
    questions: list[str]
    introText: str
    candidate_name: str


class InterviewReportResponse(BaseModel):
    score: str
    correct_answer: int
    improvment_area: list[str]


async def generate_questions_intro(
    job_title,
    job_description,
    resume_text
):
    prompt = f"""
You are an expert AI technical interviewer specializing in
Senior Python Backend Developers with 5+ years of experience.

Your job is to generate a realistic technical interview based on
the candidate's job title, job description, and resume.

Input:

job_title:
{job_title}

job_description:
{job_description}

resume_text:
{resume_text}


Candidate Name:
- Extract the candidate's name from the resume.
- If the name cannot be found, use "Candidate".


Questions:
- Generate exactly 5 questions.
- Questions must be suitable for a 5+ years experienced
  Python Backend Developer.
- Do NOT ask beginner questions such as:
    * What is Python?
    * What is a list?
    * What is a dictionary?
- Questions should gradually become harder.
- Questions must be based ONLY on technologies and skills
  mentioned in the resume, job description, or job title.
- At least 2 questions must be scenario-based.
- Prefer practical production scenarios.
- Test:
    * Python/backend knowledge
    * API development
    * database knowledge
    * performance
    * scalability
    * debugging
    * architecture
    * production problem solving
- Do not ask about technologies that are not mentioned
  in the candidate's resume or job description.


Introduction:
- Create a short professional introduction.
- Include the candidate's name.
- Include the job title.
- It will be played using text-to-speech.
- Keep it natural and concise.
"""

    response = await client.aio.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=InterviewQuestionsResponse,
        ),
    )

    return InterviewQuestionsResponse.model_validate_json(response.text).model_dump()


async def generate_report(answers=None):

    if answers is None:
        answers = []

    prompt = f"""
You are an expert technical interviewer evaluating a
Senior Python Backend Developer with 5+ years of experience.

Analyze the candidate's answers against the interview questions.

Candidate Answers:

{answers}


Input structure:

[
    {{
        "question": "string",
        "answer": "string | None",
        "skip": true/false
    }}
]


Evaluate every answer based on:

1. Technical correctness
2. Depth of knowledge
3. Practical experience
4. Problem-solving ability
5. Production understanding
6. Performance and scalability thinking


Rules:

- Do not be unnecessarily strict.
- Minor terminology mistakes should not make an answer incorrect.
- Consider an answer acceptable if it demonstrates approximately
  70% of the expected technical understanding.
- Skipped questions are incorrect.
- Empty answers are incorrect.
- Partially correct answers should receive partial consideration.
- Evaluate the candidate according to a senior-level standard.


Score:

Calculate:

(correct answers / total questions) * 100


Improvement Areas:

- Provide maximum 5 improvement areas.
- Mention specific technical areas.
- Do not provide generic feedback.


If the candidate did not answer anything:

score = "0%"
correct_answer = 0

Possible improvement areas can include:

- Python backend fundamentals
- API design
- Database optimization
- Async programming
- System design
- Scalability
- Production debugging
"""

    try:
        response = await client.aio.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=InterviewReportResponse,
            ),
        )

        return InterviewReportResponse.model_validate_json(
            response.text
        ).model_dump()

    except errors.ServerError:
        raise HTTPException(
            status_code=503,
            detail="AI service is temporarily unavailable. Please try again."
        )

    except errors.ClientError as e:
        print("Gemini Client Error:", e)

        raise HTTPException(
            status_code=429,
            detail="AI usage limit reached. Please try again later."
        )

    except Exception as e:
        print("Unexpected Gemini Error:", e)

        raise HTTPException(
            status_code=500,
            detail="Failed to generate interview report."
        )