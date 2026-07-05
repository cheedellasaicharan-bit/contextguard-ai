import os
import json
import datetime
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional

import models, database
from database import engine, get_db
from gemini_service import GeminiService
from local_vector_db import LocalVectorDB

# Initialize DB tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="ContextGuard AI API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify front-end domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize vector database
vector_db = LocalVectorDB()

# Ensure uploads directory exists
UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Helper to log activity
def log_activity(db: Session, user_id: int, activity: str, project_id: Optional[int] = None):
    db_history = models.ContextHistory(
        user_id=user_id,
        activity=activity,
        project_id=project_id,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(db_history)
    db.commit()


# --- AUTH SIMULATION API ---
@app.post("/api/auth/login")
def login(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email")
    password = payload.get("password")
    
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        # Auto-register user for MVP simplicity
        user = models.User(name=email.split("@")[0].capitalize(), email=email)
        db.add(user)
        db.commit()
        db.refresh(user)
        
        # Create a default project for new user
        default_project = models.Project(
            user_id=user.id,
            project_name="My First Project",
            description="Default project created for workspace context tracking."
        )
        db.add(default_project)
        db.commit()
        db.refresh(default_project)
        
        log_activity(db, user.id, "Account registered & My First Project created", default_project.id)
        
    return {"token": "mock-jwt-token", "user": {"id": user.id, "name": user.name, "email": user.email}}


# --- PROJECTS API ---
@app.get("/api/projects", response_model=List[dict])
def get_projects(user_id: int = 1, db: Session = Depends(get_db)):
    projects = db.query(models.Project).filter(models.Project.user_id == user_id).all()
    return [
        {
            "id": p.id,
            "project_name": p.project_name,
            "description": p.description,
            "created_at": p.created_at.isoformat()
        } for p in projects
    ]

@app.post("/api/projects")
def create_project(payload: dict, user_id: int = 1, db: Session = Depends(get_db)):
    name = payload.get("project_name")
    description = payload.get("description", "")
    if not name:
        raise HTTPException(status_code=400, detail="Project name is required")
        
    project = models.Project(user_id=user_id, project_name=name, description=description)
    db.add(project)
    db.commit()
    db.refresh(project)
    
    log_activity(db, user_id, f"Created project '{name}'", project.id)
    return {"id": project.id, "project_name": project.project_name, "description": project.description, "created_at": project.created_at.isoformat()}


# --- TASKS API ---
@app.get("/api/tasks")
def get_tasks(project_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Task)
    if project_id:
        query = query.filter(models.Task.project_id == project_id)
    tasks = query.all()
    return tasks

@app.post("/api/tasks")
def create_task(payload: dict, db: Session = Depends(get_db)):
    project_id = payload.get("project_id")
    task_name = payload.get("task_name")
    priority = payload.get("priority", "Medium")
    deadline = payload.get("deadline", "")
    
    if not project_id or not task_name:
        raise HTTPException(status_code=400, detail="project_id and task_name are required")
        
    task = models.Task(
        project_id=project_id,
        task_name=task_name,
        priority=priority,
        deadline=deadline,
        status="Pending"
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # Log context
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    log_activity(db, project.user_id if project else 1, f"Added task: '{task_name}'", project_id)
    
    return {"id": task.id, "project_id": task.project_id, "task_name": task.task_name, "status": task.status, "priority": task.priority, "deadline": task.deadline}

@app.put("/api/tasks/{task_id}")
def update_task(task_id: int, payload: dict, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    if "status" in payload:
        task.status = payload["status"]
    if "time_spent" in payload:
        task.time_spent += payload["time_spent"]
        
    db.commit()
    db.refresh(task)
    
    project = db.query(models.Project).filter(models.Project.id == task.project_id).first()
    log_activity(db, project.user_id if project else 1, f"Updated task status/time for: '{task.task_name}' ({task.status})", task.project_id)
    
    return {"id": task.id, "project_id": task.project_id, "task_name": task.task_name, "status": task.status, "priority": task.priority, "deadline": task.deadline}

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}


# --- DOCUMENTS & KNOWLEDGE VAULT ---
@app.get("/api/documents")
def get_documents(project_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Document)
    if project_id:
        query = query.filter(models.Document.project_id == project_id)
    docs = query.all()
    return docs

@app.post("/api/documents/upload")
async def upload_document(
    project_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Save file locally
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())
        
    # Read text if text file, else mock
    text_content = ""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext in [".txt", ".md", ".json"]:
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                text_content = f.read()
        except:
            text_content = f"Uploaded text document: {file.filename}"
    else:
        # Simulated parsing content based on file name for binary files
        text_content = f"Uploaded file named {file.filename}. This document contains reference project schemas, technical details, or notes regarding project setup."
        
    # Create Document record
    doc = models.Document(
        project_id=project_id,
        file_name=file.filename,
        file_path=file_path
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    # Store embedding
    embedding = GeminiService.get_embedding(text_content)
    vector_db.add_document(
        doc_id=f"doc_{doc.id}",
        text=text_content,
        embedding=embedding,
        metadata={"file_name": file.filename, "project_id": project_id, "type": "file"}
    )
    
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    log_activity(db, project.user_id if project else 1, f"Uploaded document: '{file.filename}'", project_id)
    
    return {"id": doc.id, "project_id": doc.project_id, "file_name": doc.file_name, "file_path": doc.file_path, "upload_date": doc.upload_date.isoformat()}

@app.post("/api/documents/note")
def save_note(payload: dict, db: Session = Depends(get_db)):
    project_id = payload.get("project_id")
    title = payload.get("title", "New Note")
    content = payload.get("content", "")
    
    if not project_id or not content:
        raise HTTPException(status_code=400, detail="project_id and content are required")
        
    # Store notes as pseudo-files
    file_name = f"{title.replace(' ', '_').lower()}.md"
    file_path = os.path.join(UPLOAD_DIR, file_name)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
        
    doc = models.Document(
        project_id=project_id,
        file_name=title,
        file_path=file_path
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    # Embedding
    embedding = GeminiService.get_embedding(content)
    vector_db.add_document(
        doc_id=f"doc_{doc.id}",
        text=content,
        embedding=embedding,
        metadata={"file_name": title, "project_id": project_id, "type": "note"}
    )
    
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    log_activity(db, project.user_id if project else 1, f"Saved focus note: '{title}'", project_id)
    
    return {"id": doc.id, "project_id": doc.project_id, "file_name": doc.file_name, "file_path": doc.file_path, "upload_date": doc.upload_date.isoformat()}


# --- MEETING INTELLIGENCE API ---
@app.get("/api/meetings")
def get_meetings(project_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Meeting)
    if project_id:
        query = query.filter(models.Meeting.project_id == project_id)
    meetings = query.all()
    
    # Parse stored string as JSON for UI output
    results = []
    for m in meetings:
        results.append({
            "id": m.id,
            "project_id": m.project_id,
            "meeting_title": m.meeting_title,
            "summary": m.summary,
            "action_items": json.loads(m.action_items) if m.action_items else [],
            "decisions": json.loads(m.decisions) if m.decisions else [],
            "meeting_date": m.meeting_date.isoformat()
        })
    return results

@app.post("/api/meetings")
def analyze_meeting(payload: dict, db: Session = Depends(get_db)):
    project_id = payload.get("project_id")
    title = payload.get("meeting_title")
    notes = payload.get("notes")
    
    if not project_id or not title or not notes:
        raise HTTPException(status_code=400, detail="project_id, meeting_title, and notes are required")
        
    # Trigger Gemini Analysis
    ai_result = GeminiService.extract_meeting_details(notes)
    
    # Save Meeting record
    meeting = models.Meeting(
        project_id=project_id,
        meeting_title=title,
        summary=ai_result.get("summary", ""),
        action_items=json.dumps(ai_result.get("action_items", [])),
        decisions=json.dumps(ai_result.get("decisions", []))
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    
    # Automatically add Action Items to Tasks list
    action_items = ai_result.get("action_items", [])
    for item in action_items:
        task_name = item.get("task_name")
        resp = item.get("responsible", "Unassigned")
        deadline = item.get("deadline", "")
        
        full_task_name = f"[Meeting Action Item] {task_name} (Assignee: {resp})"
        
        task = models.Task(
            project_id=project_id,
            task_name=full_task_name,
            deadline=deadline,
            priority="High",
            status="Pending"
        )
        db.add(task)
        
    db.commit()
    
    # Embed meeting content
    meeting_full_text = f"Meeting Title: {title}\nSummary: {meeting.summary}\nDecisions: {meeting.decisions}\nNotes: {notes}"
    embedding = GeminiService.get_embedding(meeting_full_text)
    vector_db.add_document(
        doc_id=f"meeting_{meeting.id}",
        text=meeting_full_text,
        embedding=embedding,
        metadata={"file_name": title, "project_id": project_id, "type": "meeting"}
    )
    
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    log_activity(db, project.user_id if project else 1, f"Processed meeting intelligence: '{title}'", project_id)
    
    return {
        "id": meeting.id,
        "meeting_title": meeting.meeting_title,
        "summary": meeting.summary,
        "action_items": action_items,
        "decisions": ai_result.get("decisions", [])
    }


# --- CONTEXT HISTORY API ---
@app.get("/api/context-history")
def get_context_history(user_id: int = 1, db: Session = Depends(get_db)):
    history = db.query(models.ContextHistory)\
        .filter(models.ContextHistory.user_id == user_id)\
        .order_by(models.ContextHistory.timestamp.desc())\
        .limit(30)\
        .all()
    return history


# --- AI INSIGHTS, SEARCH & RECOVERY ENDPOINTS ---
@app.get("/api/ai/daily-summary")
def get_daily_summary(project_id: int, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()
    meetings = db.query(models.Meeting).filter(models.Meeting.project_id == project_id).all()
    documents = db.query(models.Document).filter(models.Document.project_id == project_id).all()
    
    summary = GeminiService.generate_daily_summary(tasks, meetings, documents)
    return {"summary": summary}

@app.post("/api/ai/recover")
def recover_context_api(payload: dict, db: Session = Depends(get_db)):
    query = payload.get("query")
    project_id = payload.get("project_id", 1)
    
    if not query:
        raise HTTPException(status_code=400, detail="query is required")
        
    # Generate Embedding for semantic query
    query_emb = GeminiService.get_embedding(query)
    related_docs = vector_db.search(query_emb, top_k=3)
    
    # Fetch recent history
    history = db.query(models.ContextHistory)\
        .order_by(models.ContextHistory.timestamp.desc())\
        .limit(10)\
        .all()
        
    # Fetch tasks
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()
    
    answer = GeminiService.recover_context(query, history, related_docs, tasks)
    return {"answer": answer, "sources": [{"title": r["metadata"]["file_name"], "type": r["metadata"]["type"], "score": r["score"]} for r in related_docs]}

@app.get("/api/ai/search")
def semantic_search(query: str, project_id: Optional[int] = None):
    if not query:
        raise HTTPException(status_code=400, detail="Query string is required")
        
    query_emb = GeminiService.get_embedding(query)
    results = vector_db.search(query_emb, top_k=10)
    
    # Filter by project_id if provided
    if project_id:
        results = [r for r in results if r["metadata"].get("project_id") == project_id]
        
    return results

@app.get("/api/ai/productivity-insights")
def get_productivity_insights(project_id: int, db: Session = Depends(get_db)):
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()
    
    tasks_completed = len([t for t in tasks if t.status == "Completed"])
    time_spent = sum([t.time_spent for t in tasks])
    
    # Interruptions are recorded in Context History where activity contains "interrupted" or logs a pause
    interruptions = db.query(models.ContextHistory)\
        .filter(models.ContextHistory.project_id == project_id, 
                models.ContextHistory.activity.like("%interrupted%"))\
        .count()
        
    insights = GeminiService.generate_productivity_insights(tasks_completed, time_spent, interruptions)
    
    # Calculate simple focus score metric for dashboard: 
    # Starts at 100, drops by 10 per interruption, adds 5 per task completed. Bound between 10 and 100.
    focus_score = max(10, min(100, 100 - (interruptions * 12) + (tasks_completed * 6)))
    
    return {
        "tasks_completed": tasks_completed,
        "time_spent_mins": time_spent,
        "interruptions": interruptions,
        "insights": insights,
        "focus_score": focus_score
    }


# --- SANDBOX INITIALIZATION & DEMO RESET API ---
@app.post("/api/sandbox/load")
def load_sandbox(db: Session = Depends(get_db)):
    # 1. Clear database
    db.query(models.ContextHistory).delete()
    db.query(models.Meeting).delete()
    db.query(models.Document).delete()
    db.query(models.Task).delete()
    db.query(models.Project).delete()
    db.query(models.User).delete()
    db.commit()

    # 2. Add Default User
    user = models.User(id=1, name="Demo User", email="demo@contextguard.ai")
    db.add(user)
    db.commit()

    # 3. Add Projects
    p1 = models.Project(id=1, user_id=1, project_name="Gemini Agent Sprint 🚀", description="Integration of Google GenAI SDK and semantic vector indexing.")
    p2 = models.Project(id=2, user_id=1, project_name="ContextGuard Mobile App 📱", description="Cross-platform React Native client with offline context logging.")
    db.add(p1)
    db.add(p2)
    db.commit()

    # 4. Add Tasks
    t1 = models.Task(id=101, project_id=1, task_name="Configure Gemini-2.5-Flash parameters", status="Completed", deadline="Today", priority="High", time_spent=45)
    t2 = models.Task(id=102, project_id=1, task_name="Setup SQLAlchemy models and SQLite connection", status="Completed", deadline="Yesterday", priority="Medium", time_spent=60)
    t3 = models.Task(id=103, project_id=1, task_name="Build custom NumPy vector similarity index", status="In Progress", deadline="Today", priority="High", time_spent=30)
    t4 = models.Task(id=104, project_id=1, task_name="Implement context-recovery chat layout", status="Pending", deadline="Tomorrow", priority="Medium", time_spent=0)
    t5 = models.Task(id=105, project_id=1, task_name="Add Firebase Auth JWT token validation", status="Pending", deadline="In 3 days", priority="Low", time_spent=0)
    t6 = models.Task(id=201, project_id=2, task_name="Design react-native layout wireframes", status="Completed", deadline="Yesterday", priority="High", time_spent=40)
    t7 = models.Task(id=202, project_id=2, task_name="Setup push notifications listener", status="Pending", deadline="In 2 days", priority="Medium", time_spent=0)
    db.add_all([t1, t2, t3, t4, t5, t6, t7])
    db.commit()

    # 5. Add Meetings
    m1 = models.Meeting(
        id=801,
        project_id=1,
        meeting_title="Sprint Kickoff & Embedding Design",
        summary="Reviewed project constraints. Decided to build a custom NumPy cosine similarity script to bypass C++ compilation issues on Windows during MVP testing. Sarah is handling frontend, and Alex is configuring Gemini endpoints.",
        action_items=json.dumps([
            { "task_name": "Configure Gemini-2.5-Flash parameters", "responsible": "Alex", "deadline": "Today" },
            { "task_name": "Build custom NumPy vector similarity index", "responsible": "Alex", "deadline": "Today" },
            { "task_name": "Implement context-recovery chat layout", "responsible": "Sarah", "deadline": "Tomorrow" }
        ]),
        decisions=json.dumps(["Use text-embedding-004 for vector creation", "FastAPI will be served locally on port 8000"])
    )
    db.add(m1)
    db.commit()

    # 6. Add Documents
    d1 = models.Document(id=501, project_id=1, file_name="gemini_api_architecture.md", file_path="/uploads/gemini_api_architecture.md")
    d2 = models.Document(id=502, project_id=1, file_name="context_recovery_schema.pdf", file_path="/uploads/context_recovery_schema.pdf")
    d3 = models.Document(id=503, project_id=1, file_name="Sprint specs notes.txt", file_path="/uploads/sprint_specs_notes.txt")
    db.add_all([d1, d2, d3])
    db.commit()

    # 7. Add History
    h1 = models.ContextHistory(id=901, user_id=1, activity="Completed task 'Configure Gemini-2.5-Flash parameters'", project_id=1)
    h2 = models.ContextHistory(id=902, user_id=1, activity="Interrupted focus: [Slack Ping] Team lead requested quick review on database schema", project_id=1)
    h3 = models.ContextHistory(id=903, user_id=1, activity="Uploaded document 'gemini_api_architecture.md'", project_id=1)
    h4 = models.ContextHistory(id=904, user_id=1, activity="Started active focus session on 'Build custom NumPy vector similarity index'", project_id=1)
    h5 = models.ContextHistory(id=905, user_id=1, activity="Processed meeting intelligence 'Sprint Kickoff & Embedding Design'", project_id=1)
    db.add_all([h1, h2, h3, h4, h5])
    db.commit()

    # 8. Add embeddings to Vector DB
    text_d1 = "Google GenAI API integrations setup details. Configure models/gemini-2.5-flash with custom temperature 0.2 and top_p 0.9. Setup routing models and agent callbacks."
    emb_d1 = GeminiService.get_embedding(text_d1)
    vector_db.add_document("doc_501", text_d1, emb_d1, {"file_name": "gemini_api_architecture.md", "project_id": 1, "type": "note"})

    text_d2 = "Context recovery database schema and indexing guidelines. Documents and meetings are embedded using text-embedding-004. Context recovery queries perform cosine similarity matching against these embeddings and feed relevant snippets into Gemini context."
    emb_d2 = GeminiService.get_embedding(text_d2)
    vector_db.add_document("doc_502", text_d2, emb_d2, {"file_name": "context_recovery_schema.pdf", "project_id": 1, "type": "file"})

    return {"message": "Sandbox database reset completed successfully"}

