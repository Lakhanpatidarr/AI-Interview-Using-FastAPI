from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers.interview import router as interview_router

app = FastAPI(
    version="1.0.0", title="My API", description="This is a sample FastAPI application."
)

# Add CORS middleware so frontend (localhost:3000) can access this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://ai-interview-fastapi.netlify.app/",
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(interview_router)
