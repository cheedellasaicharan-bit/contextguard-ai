import React, { useState, useEffect } from "react";
import { CheckCircle2, Circle, Clock, Flame, AlertCircle, Sparkles, RefreshCw, Plus, ShieldAlert, ArrowRight } from "lucide-react";
import { api } from "../api";

export default function Dashboard({ activeProject, onUpdateTrigger }) {
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState("Loading today's Standup summary...");
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [stats, setStats] = useState({ focus_score: 100, tasks_completed: 0, time_spent_mins: 0, interruptions: 0 });
  const [newTaskName, setNewTaskName] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("Medium");
  const [newTaskDeadline, setNewTaskDeadline] = useState("Today");
  const [addingTask, setAddingTask] = useState(false);

  useEffect(() => {
    if (!activeProject) return;
    fetchDashboardData();
  }, [activeProject]);

  const fetchDashboardData = async () => {
    try {
      const taskList = await api.getTasks(activeProject.id);
      setTasks(taskList);
      
      const prodStats = await api.getProductivityInsights(activeProject.id);
      setStats(prodStats);

      setLoadingSummary(true);
      const aiSummary = await api.getDailySummary(activeProject.id);
      setSummary(aiSummary.summary);
      setLoadingSummary(false);
    } catch (err) {
      console.error("Error fetching dashboard data", err);
      setLoadingSummary(false);
    }
  };

  const handleToggleTaskStatus = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === "Completed" ? "Pending" : "Completed";
    try {
      await api.updateTask(taskId, { status: nextStatus });
      fetchDashboardData();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskName.trim()) return;
    try {
      await api.createTask(activeProject.id, newTaskName, newTaskPriority, newTaskDeadline);
      setNewTaskName("");
      setAddingTask(false);
      fetchDashboardData();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    }
  };

  const pendingTasks = tasks.filter(t => t.status !== "Completed");
  const completedTasks = tasks.filter(t => t.status === "Completed");

  return (
    <div className="space-y-6">
      {/* Mentor Onboarding Tour Banner */}
      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden border border-indigo-200 bg-gradient-to-r from-indigo-950/20 to-purple-950/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Interactive Mentor Walkthrough</span>
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 tracking-tight">
              The Context-Switching Problem & Solution
            </h2>
            <p className="text-xs text-gray-700 leading-relaxed">
              When developers, students, and employees switch tasks, they lose **20-40 minutes** of productive focus. 
              **ContextGuard AI** solves this by generating continuous workspace memory embeddings (from your notes, uploads, tasks, and meetings) and using the Gemini API to instantly recover your exact mental state.
            </p>
          </div>
          
          {/* Quick instructions panel */}
          <div className="p-4 bg-gray-100/60 border border-gray-200 rounded-2xl flex flex-col gap-2 shrink-0 md:w-80">
            <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-extrabold">How to evaluate:</span>
            <div className="space-y-1.5">
              <div className="text-[10px] text-gray-700 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-indigo-100/60 text-indigo-300 flex items-center justify-center font-bold text-[9px]">1</span>
                <span>Click <strong>"Reset Sandbox Demo"</strong> on sidebar.</span>
              </div>
              <div className="text-[10px] text-gray-700 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-indigo-100/60 text-indigo-300 flex items-center justify-center font-bold text-[9px]">2</span>
                <span>Try the <strong>Context Recovery</strong> assistant.</span>
              </div>
              <div className="text-[10px] text-gray-700 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-indigo-100/60 text-indigo-300 flex items-center justify-center font-bold text-[9px]">3</span>
                <span>Type <em>"Gemini"</em> in search bar at top.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Banner with Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Focus Score Gauge */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col items-center justify-center text-center">
          <div className="relative flex items-center justify-center">
            <svg className="w-24 h-24">
              <circle
                className="text-gray-900"
                strokeWidth="6"
                stroke="currentColor"
                fill="transparent"
                r="38"
                cx="48"
                cy="48"
              />
              <circle
                className="text-indigo-500"
                strokeWidth="6"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - stats.focus_score / 100)}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
                r="38"
                cx="48"
                cy="48"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold font-sans text-indigo-400">{stats.focus_score}</span>
              <span className="text-[9px] text-gray-600 uppercase tracking-wider">Score</span>
            </div>
          </div>
          <h3 className="mt-3 text-sm font-medium text-gray-700 flex items-center gap-1.5 justify-center">
            <Flame className="w-4 h-4 text-orange-500 animate-pulse" /> Focus Score
          </h3>
        </div>

        {/* Metric Card: Completed */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <span className="text-xs text-gray-600 font-semibold uppercase tracking-wider">Tasks Done</span>
          <div className="mt-4 flex items-baseline">
            <span className="text-4xl font-extrabold  text-indigo-400">{stats.tasks_completed}</span>
            <span className="ml-1 text-sm text-gray-600">/{tasks.length}</span>
          </div>
          <p className="mt-2 text-xs text-gray-500">Keep resolving tasks to maintain score.</p>
        </div>

        {/* Metric Card: Time Spent */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <span className="text-xs text-gray-600 font-semibold uppercase tracking-wider">Focus Time</span>
          <div className="mt-4 flex items-baseline">
            <span className="text-4xl font-extrabold text-purple-400 ">{stats.time_spent_mins}</span>
            <span className="ml-1 text-sm text-gray-600">mins</span>
          </div>
          <p className="mt-2 text-xs text-gray-500">Focus sessions accumulated.</p>
        </div>

        {/* Metric Card: Interruptions */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <span className="text-xs text-gray-600 font-semibold uppercase tracking-wider">Interruption Logs</span>
          <div className="mt-4 flex items-baseline">
            <span className="text-4xl font-extrabold text-pink-500">{stats.interruptions}</span>
            <span className="ml-1 text-sm text-gray-600">logged</span>
          </div>
          <p className="mt-2 text-xs text-gray-500">Distractions decrease Focus Score.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tasks Management Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Today's Focus Checklist</h2>
                <p className="text-xs text-gray-600">Manage tasks to keep track of context milestones.</p>
              </div>
              <button 
                onClick={() => setAddingTask(!addingTask)}
                className="flex items-center gap-1 text-xs font-semibold bg-indigo-650 hover:bg-indigo-600 text-gray-900 py-1.5 px-3 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Task
              </button>
            </div>

            {/* Quick Add Task Form */}
            {addingTask && (
              <form onSubmit={handleAddTask} className="mb-4 p-4 rounded-xl bg-gray-100/60 border border-gray-200 space-y-3">
                <div>
                  <input
                    type="text"
                    placeholder="Task name / context details..."
                    value={newTaskName}
                    onChange={(e) => setNewTaskName(e.target.value)}
                    className="w-full p-2 text-sm glass-input"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[9px] text-gray-600 uppercase font-semibold mb-1">Priority</label>
                    <select 
                      value={newTaskPriority} 
                      onChange={(e) => setNewTaskPriority(e.target.value)}
                      className="w-full p-2 text-xs glass-input"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-[9px] text-gray-600 uppercase font-semibold mb-1">Deadline</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Today, Friday" 
                      value={newTaskDeadline}
                      onChange={(e) => setNewTaskDeadline(e.target.value)}
                      className="w-full p-2 text-xs glass-input"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button 
                    type="button" 
                    onClick={() => setAddingTask(false)}
                    className="text-xs text-gray-600 hover:text-gray-900 px-3 py-1.5"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="text-xs bg-indigo-600 text-gray-900 px-4 py-1.5 rounded-md font-semibold hover:bg-indigo-500"
                  >
                    Add Task
                  </button>
                </div>
              </form>
            )}

            {/* Task list */}
            {tasks.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-xs">
                No active tasks in this project. Create one to begin focus sessions.
              </div>
            ) : (
              <div className="space-y-2">
                {/* Pending List */}
                {pendingTasks.map(t => (
                  <div 
                    key={t.id} 
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-100/20 border border-gray-200 hover:border-indigo-500/20 transition"
                  >
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleToggleTaskStatus(t.id, t.status)} className="text-gray-600 hover:text-indigo-400 transition">
                        <Circle className="w-5 h-5" />
                      </button>
                      <div>
                        <p className="text-sm font-medium text-gray-800">{t.task_name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                            t.priority === 'High' ? 'bg-red-950/50 text-red-400 border border-red-900/30' :
                            t.priority === 'Medium' ? 'bg-yellow-950/50 text-yellow-400 border border-yellow-900/30' :
                            'bg-green-950/50 text-green-400 border border-green-900/30'
                          }`}>
                            {t.priority}
                          </span>
                          {t.deadline && (
                            <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-indigo-400" /> {t.deadline}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Completed List */}
                {completedTasks.map(t => (
                  <div 
                    key={t.id} 
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-100/10 border border-gray-200/30 opacity-55"
                  >
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleToggleTaskStatus(t.id, t.status)} className="text-indigo-500 hover:text-gray-600 transition">
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <div>
                        <p className="text-sm font-medium text-gray-500 line-through">{t.task_name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase bg-gray-50 text-gray-600">
                            Completed
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Commitments Panel */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-md font-bold text-gray-800 mb-3 flex items-center gap-1.5">
              <AlertCircle className="w-4.5 h-4.5 text-indigo-400" /> Workspace Deadlines & Commitments
            </h2>
            {pendingTasks.filter(t => t.deadline).length === 0 ? (
              <div className="text-xs text-gray-500 py-1">No upcoming deadlines detected.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingTasks.filter(t => t.deadline).map(t => (
                  <div key={t.id} className="p-3 rounded-xl bg-indigo-50/10 border border-indigo-200/10 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-bold text-gray-700 truncate max-w-[170px]">{t.task_name}</h4>
                      <p className="text-[10px] text-indigo-400 mt-0.5 font-bold flex items-center gap-0.5"><Clock className="w-3 h-3" /> {t.deadline}</p>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-100/20 text-indigo-300 font-bold uppercase tracking-wider">{t.priority}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Daily Standup Sidebar */}
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-md font-bold text-gray-800 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-400 animate-pulse" /> AI Standup Summary
              </h2>
              <button 
                onClick={fetchDashboardData}
                disabled={loadingSummary}
                className="text-gray-500 hover:text-gray-900 transition disabled:opacity-50"
                title="Refresh summary"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSummary ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingSummary ? (
              <div className="space-y-3 py-6">
                <div className="h-4 bg-gray-50 rounded animate-pulse w-3/4"></div>
                <div className="h-4 bg-gray-50 rounded animate-pulse w-5/6"></div>
                <div className="h-4 bg-gray-50 rounded animate-pulse w-2/3"></div>
                <div className="h-4 bg-gray-50 rounded animate-pulse w-1/2"></div>
              </div>
            ) : (
              <div className="text-xs text-gray-700 leading-relaxed space-y-4 font-medium">
                <p className="whitespace-pre-wrap">{summary}</p>
                <div className="p-3 bg-indigo-50/20 border border-indigo-200/20 rounded-xl">
                  <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" /> Focus Recommendation
                  </h4>
                  <p className="text-[10px] text-gray-600 leading-relaxed">{stats.insights}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
