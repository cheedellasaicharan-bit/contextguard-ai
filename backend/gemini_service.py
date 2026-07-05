import os
import json
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
else:
    print("WARNING: GEMINI_API_KEY is not configured. Backend will operate in fallback mock mode.")

class GeminiService:
    @staticmethod
    def get_embedding(text: str) -> list:
        if not api_key:
            # Fallback mock embedding: just generate some numbers based on characters
            # embedding-004 uses 768 dimensions. Let's generate a list of 768 floats
            np_state = hash(text) % 10000
            import numpy as np
            np.random.seed(np_state)
            return np.random.rand(768).tolist()
        
        try:
            # Generate embedding using text-embedding-004
            response = genai.embed_content(
                model="models/embedding-001",
                content=text,
                task_type="retrieval_document"
            )
            return response["embedding"]
        except Exception as e:
            print(f"Error generating embedding from Gemini: {e}")
            # fallback
            import numpy as np
            return np.random.rand(768).tolist()

    @staticmethod
    def generate_daily_summary(tasks: list, meetings: list, documents: list) -> str:
        """
        Generates an AI summary of today's work, pending items, and focus score.
        """
        if not api_key:
            return (
                "Today's AI Daily Summary (MOCKED): You have been highly active in project setup. "
                "You resolved 3 tasks and created the database model. You have an upcoming deadline "
                "for the frontend layout tomorrow. Recommend checking context recovery page for details."
            )

        prompt = f"""
        Analyze the following user workspace status for today and generate a concise, encouraging, and highly professional daily summary (like a startup standup assistant).
        
        Tasks list:
        {json.dumps([{ 'name': t.task_name, 'status': t.status, 'priority': t.priority } for t in tasks], indent=2)}
        
        Meetings today:
        {json.dumps([{ 'title': m.meeting_title, 'summary': m.summary } for m in meetings], indent=2)}
        
        Uploaded Documents/Notes today:
        {json.dumps([d.file_name for d in documents], indent=2)}
        
        Please return a paragraph summarizing progress made, critical upcoming deliverables, and a Focus Score recommendation (0-100) based on task completions and meetings count. Format the output with key highlights.
        """
        try:
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"Error generating daily summary: {e}")
            return f"Unable to generate daily summary due to API error: {e}"

    @staticmethod
    def extract_meeting_details(meeting_notes: str) -> dict:
        """
        Parses raw meeting notes to extract:
        - Decisions made
        - Action items (Task name, responsible person, deadline)
        - Brief meeting summary
        """
        default_result = {
            "summary": "Meeting notes processed.",
            "decisions": ["Setup repository structure", "Create database schema"],
            "action_items": [
                {"task_name": "Initialize frontend React application", "responsible": "Frontend Dev", "deadline": "Tomorrow"},
                {"task_name": "Setup SQLite DB connection", "responsible": "Backend Dev", "deadline": "Today"}
            ]
        }
        
        if not api_key:
            return default_result

        prompt = f"""
        You are an AI meeting assistant. Analyze the following meeting notes and extract:
        1. A brief summary of the meeting.
        2. A list of key decisions made.
        3. A list of action items, including the task name, the responsible person, and the deadline if specified.
        
        Meeting Notes:
        {meeting_notes}
        
        Return the result ONLY as a JSON object matching this structure:
        {{
            "summary": "...",
            "decisions": ["...", "..."],
            "action_items": [
                {{
                    "task_name": "...",
                    "responsible": "...",
                    "deadline": "..."
                }}
            ]
        }}
        """
        try:
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            return json.loads(response.text.strip())
        except Exception as e:
            print(f"Error extracting meeting details: {e}")
            return default_result

    @staticmethod
    def recover_context(query: str, history: list, related_files: list, tasks: list) -> str:
        """
        Responds to a user query like "What was I working on yesterday?" by examining
        recent activity logs, tasks, and files.
        """
        if not api_key:
            return (
                "Context Recovery Answer (MOCKED): Yesterday, you focused on project backend initialization. "
                "You created database.py, models.py, and requirements.txt files. "
                "You also uploaded 2 documents: 'project_brief.pdf' and 'schema_design.docx'. "
                "There is an unresolved task: 'Configure FastAPI endpoints'."
            )

        prompt = f"""
        You are ContextGuard AI, a workspace recovery assistant. The user wants to retrieve their context.
        User Query: "{query}"
        
        Recent Workspace Activity logs:
        {json.dumps([{ 'activity': h.activity, 'time': h.timestamp.isoformat() } for h in history], indent=2)}
        
        Relevant stored files:
        {json.dumps([f['text'][:500] + '...' for f in related_files], indent=2)}
        
        Current Tasks status:
        {json.dumps([{ 'name': t.task_name, 'status': t.status } for t in tasks], indent=2)}
        
        Based on this data, construct a structured recovery answer explaining:
        1. What project and task they were last working on.
        2. Relevant files they updated or uploaded.
        3. Immediate next steps or pending tasks.
        Format your response cleanly using bullet points.
        """
        try:
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"Error during context recovery: {e}")
            return f"Error recovering context: {e}"

    @staticmethod
    def generate_productivity_insights(tasks_completed: int, time_spent: int, interruptions: int) -> str:
        """
        Generates productivity and focus suggestions.
        """
        if not api_key:
            return (
                "Productivity Insights (MOCKED): You completed 4 tasks with an average focus session of 25 minutes. "
                "However, you logged 3 interruptions. To maintain peak performance, we suggest using the Pomodoro technique "
                "and disabling notifications for emails during active focus sprints."
            )

        prompt = f"""
        Analyze the following productivity stats and write a brief, friendly, 3-sentence productivity tip or insight:
        - Tasks Completed: {tasks_completed}
        - Total Time Spent: {time_spent} minutes
        - Interruptions Logged: {interruptions}
        
        Make it sound like a startup performance advisor.
        """
        try:
            model = genai.GenerativeModel("gemini-2.5-flash")
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"Error generating productivity insights: {e}")
            return f"Try to minimize interruptions by blocking focus times."
