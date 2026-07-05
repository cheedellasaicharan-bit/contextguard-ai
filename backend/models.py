import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=True) # For local JWT Auth simulation
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    projects = relationship("Project", back_populates="user", cascade="all, delete-orphan")
    context_histories = relationship("ContextHistory", back_populates="user", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    project_name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="projects")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="project", cascade="all, delete-orphan")
    meetings = relationship("Meeting", back_populates="project", cascade="all, delete-orphan")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    task_name = Column(String, nullable=False)
    status = Column(String, default="Pending") # "Pending", "In Progress", "Completed"
    deadline = Column(String, nullable=True) # ISO format date string or plain string
    priority = Column(String, default="Medium") # "Low", "Medium", "High"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    time_spent = Column(Integer, default=0) # Focus minutes spent

    project = relationship("Project", back_populates="tasks")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    upload_date = Column(DateTime, default=datetime.datetime.utcnow)

    project = relationship("Project", back_populates="documents")


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    meeting_title = Column(String, nullable=False)
    summary = Column(Text, nullable=True)
    action_items = Column(Text, nullable=True) # JSON string of action items
    decisions = Column(Text, nullable=True) # JSON string of decisions made
    meeting_date = Column(DateTime, default=datetime.datetime.utcnow)

    project = relationship("Project", back_populates="meetings")


class ContextHistory(Base):
    __tablename__ = "context_histories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    activity = Column(Text, nullable=False) # Activity description
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True) # Optional association

    user = relationship("User", back_populates="context_histories")
