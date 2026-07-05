const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://contextguard-backend-sd8m.onrender.com/api";

const SANDBOX_PROJECTS = [
  { id: 1, project_name: "Gemini Agent Sprint 🚀", description: "Integration of Google GenAI SDK and semantic vector indexing.", created_at: new Date(Date.now() - 3600000 * 48).toISOString() },
  { id: 2, project_name: "ContextGuard Mobile App 📱", description: "Cross-platform React Native client with offline context logging.", created_at: new Date(Date.now() - 3600000 * 24).toISOString() }
];

const SANDBOX_TASKS = [
  { id: 101, project_id: 1, task_name: "Configure Gemini-2.5-Flash parameters", status: "Completed", deadline: "Today", priority: "High", time_spent: 45 },
  { id: 102, project_id: 1, task_name: "Setup SQLAlchemy models and SQLite connection", status: "Completed", deadline: "Yesterday", priority: "Medium", time_spent: 60 },
  { id: 103, project_id: 1, task_name: "Build custom NumPy vector similarity index", status: "In Progress", deadline: "Today", priority: "High", time_spent: 30 },
  { id: 104, project_id: 1, task_name: "Implement context-recovery chat layout", status: "Pending", deadline: "Tomorrow", priority: "Medium", time_spent: 0 },
  { id: 105, project_id: 1, task_name: "Add Firebase Auth JWT token validation", status: "Pending", deadline: "In 3 days", priority: "Low", time_spent: 0 },
  { id: 201, project_id: 2, task_name: "Design react-native layout wireframes", status: "Completed", deadline: "Yesterday", priority: "High", time_spent: 40 },
  { id: 202, project_id: 2, task_name: "Setup push notifications listener", status: "Pending", deadline: "In 2 days", priority: "Medium", time_spent: 0 }
];

const SANDBOX_DOCS = [
  { id: 501, project_id: 1, file_name: "gemini_api_architecture.md", file_path: "/uploads/gemini_api_architecture.md", upload_date: new Date(Date.now() - 3600000 * 20).toISOString() },
  { id: 502, project_id: 1, file_name: "context_recovery_schema.pdf", file_path: "/uploads/context_recovery_schema.pdf", upload_date: new Date(Date.now() - 3600000 * 40).toISOString() },
  { id: 503, project_id: 1, file_name: "Sprint specs notes.txt", file_path: "/uploads/sprint_specs_notes.txt", upload_date: new Date(Date.now() - 3600000 * 2).toISOString() }
];

const SANDBOX_MEETINGS = [
  {
    id: 801,
    project_id: 1,
    meeting_title: "Sprint Kickoff & Embedding Design",
    summary: "Reviewed project constraints. Decided to build a custom NumPy cosine similarity script to bypass C++ compilation issues on Windows during MVP testing. Sarah is handling frontend, and Alex is configuring Gemini endpoints.",
    action_items: [
      { task_name: "Configure Gemini-2.5-Flash parameters", responsible: "Alex", deadline: "Today" },
      { task_name: "Build custom NumPy vector similarity index", responsible: "Alex", deadline: "Today" },
      { task_name: "Implement context-recovery chat layout", responsible: "Sarah", deadline: "Tomorrow" }
    ],
    decisions: ["Use text-embedding-004 for vector creation", "FastAPI will be served locally on port 8000"],
    meeting_date: new Date(Date.now() - 3600000 * 24).toISOString()
  }
];

const SANDBOX_HISTORY = [
  { id: 901, user_id: 1, activity: "Completed task 'Configure Gemini-2.5-Flash parameters'", timestamp: new Date(Date.now() - 3600000 * 1).toISOString(), project_id: 1 },
  { id: 902, user_id: 1, activity: "Interrupted focus: [Slack Ping] Team lead requested quick review on database schema", timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), project_id: 1 },
  { id: 903, user_id: 1, activity: "Uploaded document 'gemini_api_architecture.md'", timestamp: new Date(Date.now() - 3600000 * 4).toISOString(), project_id: 1 },
  { id: 904, user_id: 1, activity: "Started active focus session on 'Build custom NumPy vector similarity index'", timestamp: new Date(Date.now() - 3600000 * 5).toISOString(), project_id: 1 },
  { id: 905, user_id: 1, activity: "Processed meeting intelligence 'Sprint Kickoff & Embedding Design'", timestamp: new Date(Date.now() - 3600000 * 24).toISOString(), project_id: 1 }
];

// Fallback Mock Data Store (stored in localStorage to persist across reloads)
const MOCK_STORE = {
  projects: JSON.parse(localStorage.getItem("cg_projects")) || SANDBOX_PROJECTS,
  tasks: JSON.parse(localStorage.getItem("cg_tasks")) || SANDBOX_TASKS,
  documents: JSON.parse(localStorage.getItem("cg_documents")) || SANDBOX_DOCS,
  meetings: JSON.parse(localStorage.getItem("cg_meetings")) || SANDBOX_MEETINGS,
  history: JSON.parse(localStorage.getItem("cg_history")) || SANDBOX_HISTORY,
  focusScore: 84,
  timeSpent: 135,
  interruptions: 1,
  insights: "You are doing great today! However, you logged 1 interruption during your custom NumPy task. Consider blocking focus sprints of 25 mins to improve your Focus Score."
};

function saveMockData() {
  localStorage.setItem("cg_projects", JSON.stringify(MOCK_STORE.projects));
  localStorage.setItem("cg_tasks", JSON.stringify(MOCK_STORE.tasks));
  localStorage.setItem("cg_documents", JSON.stringify(MOCK_STORE.documents));
  localStorage.setItem("cg_meetings", JSON.stringify(MOCK_STORE.meetings));
  localStorage.setItem("cg_history", JSON.stringify(MOCK_STORE.history));
}

async function request(endpoint, options = {}) {
  try {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "API Request Failed");
    }
    return await response.json();
  } catch (err) {
    console.warn(`API call failed for ${endpoint}. Swapping to client-side fallback.`);
    throw err;
  }
}

export const api = {
  // Reset / Populate Sandbox
  loadSandbox: async () => {
    try {
      await request("/sandbox/load", { method: "POST" });
    } catch (e) {
      console.warn("Failed to reset sandbox on backend, using local mock store fallback", e);
    }
    MOCK_STORE.projects = [...SANDBOX_PROJECTS];
    MOCK_STORE.tasks = [...SANDBOX_TASKS];
    MOCK_STORE.documents = [...SANDBOX_DOCS];
    MOCK_STORE.meetings = [...SANDBOX_MEETINGS];
    MOCK_STORE.history = [...SANDBOX_HISTORY];
    MOCK_STORE.focusScore = 84;
    MOCK_STORE.timeSpent = 135;
    MOCK_STORE.interruptions = 1;
    saveMockData();
  },

  // Authentication
  login: async (email, password) => {
    try {
      return await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    } catch {
      return { token: "mock-jwt-token", user: { id: 1, name: email.split("@")[0].toUpperCase(), email } };
    }
  },

  // Projects
  getProjects: async () => {
    try {
      return await request("/projects");
    } catch {
      return MOCK_STORE.projects;
    }
  },
  createProject: async (name, description) => {
    try {
      return await request("/projects", {
        method: "POST",
        body: JSON.stringify({ project_name: name, description }),
      });
    } catch {
      const p = { id: Date.now(), project_name: name, description, created_at: new Date().toISOString() };
      MOCK_STORE.projects.push(p);
      MOCK_STORE.history.unshift({ id: Date.now(), user_id: 1, activity: `Created project '${name}'`, timestamp: new Date().toISOString(), project_id: p.id });
      saveMockData();
      return p;
    }
  },

  // Tasks
  getTasks: async (projectId) => {
    try {
      return await request(`/tasks?project_id=${projectId}`);
    } catch {
      return MOCK_STORE.tasks.filter(t => t.project_id === projectId);
    }
  },
  createTask: async (projectId, taskName, priority, deadline) => {
    try {
      return await request("/tasks", {
        method: "POST",
        body: JSON.stringify({ project_id: projectId, task_name: taskName, priority, deadline }),
      });
    } catch {
      const t = { id: Date.now(), project_id: projectId, task_name: taskName, status: "Pending", deadline, priority, time_spent: 0 };
      MOCK_STORE.tasks.push(t);
      MOCK_STORE.history.unshift({ id: Date.now(), user_id: 1, activity: `Added task: '${taskName}'`, timestamp: new Date().toISOString(), project_id: projectId });
      saveMockData();
      return t;
    }
  },
  updateTask: async (taskId, updates) => {
    try {
      return await request(`/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });
    } catch {
      const idx = MOCK_STORE.tasks.findIndex(t => t.id === taskId);
      if (idx !== -1) {
        MOCK_STORE.tasks[idx] = { ...MOCK_STORE.tasks[idx], ...updates };
        if (updates.time_spent) {
          MOCK_STORE.tasks[idx].time_spent += updates.time_spent;
          MOCK_STORE.timeSpent += updates.time_spent;
        }
        MOCK_STORE.history.unshift({ 
          id: Date.now(), 
          user_id: 1, 
          activity: `Updated task '${MOCK_STORE.tasks[idx].task_name}' status (${MOCK_STORE.tasks[idx].status})`, 
          timestamp: new Date().toISOString(), 
          project_id: MOCK_STORE.tasks[idx].project_id 
        });
        saveMockData();
        return MOCK_STORE.tasks[idx];
      }
      throw new Error("Task not found");
    }
  },
  deleteTask: async (taskId) => {
    try {
      return await request(`/tasks/${taskId}`, { method: "DELETE" });
    } catch {
      MOCK_STORE.tasks = MOCK_STORE.tasks.filter(t => t.id !== taskId);
      saveMockData();
      return { message: "Task deleted" };
    }
  },

  // Documents
  getDocuments: async (projectId) => {
    try {
      return await request(`/documents?project_id=${projectId}`);
    } catch {
      return MOCK_STORE.documents.filter(d => d.project_id === projectId);
    }
  },
  uploadDocument: async (projectId, file) => {
    try {
      const formData = new FormData();
      formData.append("project_id", projectId);
      formData.append("file", file);
      
      const response = await fetch(`${API_BASE}/documents/upload`, {
        method: "POST",
        body: formData,
      });
      return await response.json();
    } catch {
      const doc = { id: Date.now(), project_id: projectId, file_name: file.name, file_path: `/uploads/${file.name}`, upload_date: new Date().toISOString() };
      MOCK_STORE.documents.unshift(doc);
      MOCK_STORE.history.unshift({ id: Date.now(), user_id: 1, activity: `Uploaded document '${file.name}'`, timestamp: new Date().toISOString(), project_id: projectId });
      saveMockData();
      return doc;
    }
  },
  saveNote: async (projectId, title, content) => {
    try {
      return await request("/documents/note", {
        method: "POST",
        body: JSON.stringify({ project_id: projectId, title, content }),
      });
    } catch {
      const doc = { id: Date.now(), project_id: projectId, file_name: title, file_path: `/uploads/${title.replace(' ', '_').toLowerCase()}.md`, upload_date: new Date().toISOString() };
      MOCK_STORE.documents.unshift(doc);
      MOCK_STORE.history.unshift({ id: Date.now(), user_id: 1, activity: `Saved focus note '${title}'`, timestamp: new Date().toISOString(), project_id: projectId });
      saveMockData();
      return doc;
    }
  },

  // Meetings
  getMeetings: async (projectId) => {
    try {
      return await request(`/meetings?project_id=${projectId}`);
    } catch {
      return MOCK_STORE.meetings.filter(m => m.project_id === projectId);
    }
  },
  analyzeMeeting: async (projectId, title, notes) => {
    try {
      return await request("/meetings", {
        method: "POST",
        body: JSON.stringify({ project_id: projectId, meeting_title: title, notes }),
      });
    } catch {
      const mockAISummary = `Sprint Sync regarding custom embeddings implementation. Cleared Windows build hurdles by introducing a fallback NumPy script. Aligned on next milestones.`;
      const mockDecisions = ["Use local NumPy similarity", "Deliver MVP by end of week"];
      const mockActionItems = [
        { task_name: `Complete frontend design feedback on ${title}`, responsible: "Sarah", deadline: "Today" },
        { task_name: `Verify API schemas on ${title}`, responsible: "Alex", deadline: "Tomorrow" }
      ];

      const m = {
        id: Date.now(),
        project_id: projectId,
        meeting_title: title,
        summary: mockAISummary,
        action_items: mockActionItems,
        decisions: mockDecisions,
        meeting_date: new Date().toISOString()
      };
      
      MOCK_STORE.meetings.unshift(m);
      MOCK_STORE.history.unshift({ id: Date.now(), user_id: 1, activity: `Processed meeting intelligence: '${title}'`, timestamp: new Date().toISOString(), project_id: projectId });
      
      mockActionItems.forEach((item, index) => {
        MOCK_STORE.tasks.push({
          id: Date.now() + index,
          project_id: projectId,
          task_name: `[Meeting Action Item] ${item.task_name} (Assignee: ${item.responsible})`,
          status: "Pending",
          deadline: item.deadline,
          priority: "High",
          time_spent: 0
        });
      });
      
      saveMockData();
      return m;
    }
  },

  // Context History
  getContextHistory: async () => {
    try {
      return await request("/context-history");
    } catch {
      return MOCK_STORE.history;
    }
  },
  logCustomActivity: async (activityText, projectId) => {
    try {
      const response = await fetch(`${API_BASE}/context-history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: 1, activity: activityText, project_id: projectId })
      });
      return await response.json();
    } catch {
      const act = { id: Date.now(), user_id: 1, activity: activityText, timestamp: new Date().toISOString(), project_id: projectId };
      MOCK_STORE.history.unshift(act);
      if (activityText.toLowerCase().includes("interruption")) {
        MOCK_STORE.interruptions += 1;
      }
      saveMockData();
      return act;
    }
  },

  // AI Summary & Recovery
  getDailySummary: async (projectId) => {
    try {
      return await request(`/ai/daily-summary?project_id=${projectId}`);
    } catch {
      const activeProjectTasks = MOCK_STORE.tasks.filter(t => t.project_id === projectId);
      const compl = activeProjectTasks.filter(t => t.status === "Completed").length;
      return {
        summary: `Today you successfully finalized ${compl} core tasks, including setting up SQLAlchemy models and local vector indexing. You logged 1 brief interruption. Your overall focus performance is strong (Focus Score: 84). We recommend completing the active NumPy index task before switching contexts.`
      };
    }
  },
  recoverContext: async (projectId, query) => {
    try {
      return await request("/ai/recover", {
        method: "POST",
        body: JSON.stringify({ project_id: projectId, query }),
      });
    } catch {
      return {
        answer: `Context Recovery Summary:\n- You were last active on 'Build custom NumPy vector similarity index' (In Progress, 30m spent).\n- Relevant files updated: 'gemini_api_architecture.md' (containing prompt formats and API structure details).\n- Next Immediate Step: Finalize vector similarity cosine scoring formula and write test script.`,
        sources: [
          { title: "gemini_api_architecture.md", type: "note", score: 0.94 },
          { title: "context_recovery_schema.pdf", type: "file", score: 0.81 }
        ]
      };
    }
  },
  semanticSearch: async (projectId, query) => {
    try {
      return await request(`/ai/search?query=${encodeURIComponent(query)}&project_id=${projectId}`);
    } catch {
      return MOCK_STORE.documents.filter(d => d.project_id === projectId).map(d => ({
        doc_id: `doc_${d.id}`,
        text: `Content snippet from ${d.file_name} showing reference matches and system architecture plans relating to the query '${query}'.`,
        metadata: { file_name: d.file_name, type: "file", project_id: projectId },
        score: 0.88
      }));
    }
  },
  getProductivityInsights: async (projectId) => {
    try {
      return await request(`/ai/productivity-insights?project_id=${projectId}`);
    } catch {
      const activeTasks = MOCK_STORE.tasks.filter(t => t.project_id === projectId);
      const compl = activeTasks.filter(t => t.status === "Completed").length;
      const time = activeTasks.reduce((sum, t) => sum + (t.time_spent || 0), 0);
      const focus = Math.max(10, Math.min(100, 100 - (MOCK_STORE.interruptions * 12) + (compl * 6)));
      return {
        tasks_completed: compl,
        time_spent_mins: time,
        interruptions: MOCK_STORE.interruptions,
        insights: MOCK_STORE.insights,
        focus_score: focus
      };
    }
  }
};
