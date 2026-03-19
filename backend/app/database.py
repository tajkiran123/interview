import os
import uuid
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_DIR = os.path.join(BACKEND_DIR, "data")

Base = declarative_base()


def utcnow():
    return datetime.utcnow()


def get_database_url() -> str:
    database_url = os.getenv("APP_DATABASE_URL") or os.getenv("DATABASE_URL")
    if database_url:
        return database_url

    os.makedirs(DATA_DIR, exist_ok=True)
    sqlite_path = os.path.join(DATA_DIR, "interviewcoach.db")
    return f"sqlite:///{sqlite_path}"


DATABASE_URL = get_database_url()
ENGINE_KWARGS = {"future": True}

if DATABASE_URL.startswith("sqlite"):
    ENGINE_KWARGS["connect_args"] = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, **ENGINE_KWARGS)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex)
    email = Column(String(255), unique=True, nullable=True, index=True)
    name = Column(String(60), nullable=False)
    password_hash = Column(Text, nullable=True)
    is_guest = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    created_threads = relationship("DiscussionThread", back_populates="created_by")
    discussion_participations = relationship("DiscussionParticipant", back_populates="user")
    discussion_messages = relationship("DiscussionMessage", back_populates="user")
    practice_sessions = relationship("PracticeSession", back_populates="user")


class PracticeSession(Base):
    __tablename__ = "practice_sessions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    file_id = Column(String(80), nullable=True, index=True)
    topic = Column(String(120), nullable=False)
    difficulty = Column(String(20), nullable=False)
    role = Column(String(80), nullable=True)
    company = Column(String(80), nullable=True)
    fallback_used = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="practice_sessions")
    questions = relationship(
        "PracticeQuestion",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="PracticeQuestion.created_at",
    )


class PracticeQuestion(Base):
    __tablename__ = "practice_questions"

    id = Column(String(120), primary_key=True)
    session_id = Column(String(36), ForeignKey("practice_sessions.id"), nullable=False, index=True)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(32), nullable=True)
    expected_keywords_json = Column(Text, nullable=False, default="[]")
    context_snippets_json = Column(Text, nullable=False, default="[]")
    time_limit_seconds = Column(Integer, nullable=False, default=120)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    session = relationship("PracticeSession", back_populates="questions")
    attempts = relationship(
        "PracticeAttempt",
        back_populates="question",
        cascade="all, delete-orphan",
        order_by="PracticeAttempt.created_at",
    )


class PracticeAttempt(Base):
    __tablename__ = "practice_attempts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    question_id = Column(String(120), ForeignKey("practice_questions.id"), nullable=False, index=True)
    answer_text = Column(Text, nullable=False)
    score = Column(Integer, nullable=True)
    breakdown_json = Column(Text, nullable=False, default="{}")
    model_answer = Column(Text, nullable=True)
    actionable_feedback_json = Column(Text, nullable=False, default="[]")
    keywords_present_json = Column(Text, nullable=False, default="[]")
    keywords_missing_json = Column(Text, nullable=False, default="[]")
    confidence = Column(Float, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    question = relationship("PracticeQuestion", back_populates="attempts")


class DiscussionThread(Base):
    __tablename__ = "discussion_threads"

    id = Column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex[:10])
    topic = Column(String(120), nullable=False)
    objective = Column(String(200), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)
    created_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)

    created_by = relationship("User", back_populates="created_threads")
    participants = relationship(
        "DiscussionParticipant",
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="DiscussionParticipant.joined_at",
    )
    messages = relationship(
        "DiscussionMessage",
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="DiscussionMessage.created_at",
    )


class DiscussionParticipant(Base):
    __tablename__ = "discussion_participants"
    __table_args__ = (
        UniqueConstraint("thread_id", "user_id", name="uq_discussion_thread_user"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    thread_id = Column(String(36), ForeignKey("discussion_threads.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    joined_at = Column(DateTime, nullable=False, default=utcnow)

    thread = relationship("DiscussionThread", back_populates="participants")
    user = relationship("User", back_populates="discussion_participations")


class DiscussionMessage(Base):
    __tablename__ = "discussion_messages"

    id = Column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex[:12])
    thread_id = Column(String(36), ForeignKey("discussion_threads.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    user_name_snapshot = Column(String(60), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    thread = relationship("DiscussionThread", back_populates="messages")
    user = relationship("User", back_populates="discussion_messages")


def init_database():
    Base.metadata.create_all(bind=engine)
