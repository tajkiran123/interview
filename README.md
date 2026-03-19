# InterviewCoach

AI-powered interview practice application that generates topic-aware questions from your PDFs or chosen topics, and provides structured evaluation with actionable feedback.

## Tech Stack
* **Frontend:** React, Vite, CSS (Dark-mode Premium UI)
* **Backend:** Python, FastAPI
* **AI & Retrieval:** Groq API, Murf AI voice, optional OpenAI embeddings, Pinecone Vector DB
* **Database:** PostgreSQL
* **Storage:** AWS S3 (or local mock fallback)

## Folder Structure
* `/src` - React frontend code (pages, components, API client)
* `/backend` - FastAPI backend application, requirements, and database schema

## Getting Started Locally

### 1. Frontend Setup
```bash
# Install dependencies
npm install

# Frontend is already configured to call the backend via .env
# Start development server
npm run dev
```

### 2. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run server
uvicorn app.main:app --reload --port 8000
```

### 3. Environment Notes
* `backend/.env.example` shows the Groq-first backend configuration.
* `backend/.env` can enable real Groq question generation and evaluation with `USE_MOCK_LLM=false`.
* `USE_MOCK_VECTOR_DB=true` keeps retrieval local and avoids needing Pinecone/OpenAI embeddings during local setup.
* The app now includes real authentication with sign up, sign in, and guest access backed by signed access tokens.
* Group Discussion threads are stored in the app database instead of process memory, so they can survive app restarts when you deploy with a persistent database.
* The upload flow now accepts optional `role` and `company` targets so generated questions can be more interview-specific.
* The new `AI Interview` section uses Murf AI to add spoken interviewer prompts and a spoken closing summary when the Murf API key is configured.
* The final AI interview report separates feedback into `grammatical_mistakes` and `theoretical_mistakes` with a more supportive tone.

### Deployment Notes
* Set `APP_SECRET_KEY` to a strong random value in production.
* Set `APP_DATABASE_URL` or `DATABASE_URL` to a persistent database when deploying. If neither is set, the backend falls back to a local SQLite database.
* Set `FRONTEND_URLS` to the deployed frontend origins so CORS stays locked down.
