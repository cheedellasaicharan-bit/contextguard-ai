# ContextGuard AI — Context Recovery & Focus Guardian

ContextGuard AI is a SaaS-style MVP designed to address the productivity drain caused by **context switching**. In complex workspaces, switching between projects, email, coding, and unscheduled meetings causes up to 40% loss of productive focus. ContextGuard acts as an AI memory custodian, generating continuous context summaries (using Google Gemini API) and vector embeddings (using local NumPy similarity) to allow instant workflow recovery.

---

## 🌟 Key Features

1. **Smart SaaS Dashboard**:
   - Focus score tracking based on task velocity and logged interruptions.
   - Live AI Daily standup summaries highlighting critical next steps.
   - Today's checklist and deadline trackers.

2. **Knowledge Vault**:
   - Save text-based focus notes or upload reference project documents (PDFs, DOCX, Images).
   - Generates document embeddings automatically for semantic querying.

3. **Context Recovery Assistant**:
   - Conversational chat powered by Gemini. Ask: *"What was I working on yesterday?"* or *"What did we decide about X?"*.
   - Retreives relevant source documents, matches them with semantic cosine distance, and outlines immediate next steps.

4. **Meeting Intelligence Parser**:
   - Paste meeting transcripts to extract AI summaries, key decisions, and action items.
   - Automatically injects extracted action items into your tasks checklist.

5. **Focus Guardian**:
   - Integrated Pomodoro focus sprint timer.
   - Active interruption logging (categorized by type: Slack ping, email, meetings) to assess productivity drain.

6. **Project Timeline**:
   - Vertical history trail tracking all workspace commits, uploads, meetings, and distractions.

---

## 💻 Tech Stack

- **Frontend**: React.js (Vite), Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend**: FastAPI (Python), Uvicorn
- **Database**: SQLite via SQLAlchemy (Designed to mirror PostgreSQL schemas)
- **Vector Index**: Cosine Similarity via NumPy (Zero-config, bypasses C++ compile hurdles)
- **AI Engine**: Google Gemini API (`gemini-2.5-flash` and `text-embedding-004`)

---

## 🗄️ Database Design (PostgreSQL Compliant)

### Users
- `id` (INT, Primary Key)
- `name` (VARCHAR)
- `email` (VARCHAR, Unique Index)
- `password_hash` (VARCHAR)
- `created_at` (TIMESTAMP)

### Projects
- `id` (INT, Primary Key)
- `user_id` (INT, ForeignKey Users)
- `project_name` (VARCHAR)
- `description` (TEXT)
- `created_at` (TIMESTAMP)

### Tasks
- `id` (INT, Primary Key)
- `project_id` (INT, ForeignKey Projects)
- `task_name` (VARCHAR)
- `status` (VARCHAR: Pending, In Progress, Completed)
- `deadline` (VARCHAR)
- `priority` (VARCHAR: Low, Medium, High)
- `time_spent` (INT, minutes)
- `created_at` (TIMESTAMP)

### Documents
- `id` (INT, Primary Key)
- `project_id` (INT, ForeignKey Projects)
- `file_name` (VARCHAR)
- `file_path` (VARCHAR)
- `upload_date` (TIMESTAMP)

### Meetings
- `id` (INT, Primary Key)
- `project_id` (INT, ForeignKey Projects)
- `meeting_title` (VARCHAR)
- `summary` (TEXT)
- `action_items` (TEXT, JSON string)
- `decisions` (TEXT, JSON string)
- `meeting_date` (TIMESTAMP)

### ContextHistory
- `id` (INT, Primary Key)
- `user_id` (INT, ForeignKey Users)
- `activity` (TEXT)
- `timestamp` (TIMESTAMP)
- `project_id` (INT, ForeignKey Projects, Nullable)

---

## 🚀 How to Run the App (Mentor Quick-Start)

1. Open your terminal or file explorer and navigate to the project directory:
   ```text
   C:\Users\sai47\.gemini\antigravity\scratch\contextguard-ai
   ```
2. Open **[backend/.env](file:///C:/Users/sai47/.gemini/antigravity/scratch/contextguard-ai/backend/.env)** and add your API key:
   ```env
   GEMINI_API_KEY=AIzaSy...
   ```
3. Run the startup script by double-clicking:
   - **[start.bat](file:///C:/Users/sai47/.gemini/antigravity/scratch/contextguard-ai/start.bat)**
4. Open the web interface in your browser:
   - **http://localhost:5173**
5. **Sandbox Mode**: Click **"Reset Sandbox Demo"** on the left sidebar to populate the UI with a complete set of active sprint data, tasks, notes, and metrics for evaluation!
