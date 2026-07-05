import React, { useState, useEffect } from "react";
import { Play, Pause, Square, AlertOctagon, HelpCircle, Activity, Lightbulb, Clock } from "lucide-react";
import { api } from "../api";

export default function FocusGuardian({ activeProject, onUpdateTrigger }) {
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [selectedTask, setSelectedTask] = useState("");
  const [tasks, setTasks] = useState([]);
  
  // Interruption State
  const [interrupted, setInterrupted] = useState(false);
  const [interruptionDesc, setInterruptionDesc] = useState("");
  const [interruptionCategory, setInterruptionCategory] = useState("External");

  // Focus Stats State
  const [focusStats, setFocusStats] = useState({ focus_score: 100, tasks_completed: 0, time_spent_mins: 0, interruptions: 0 });
  const [insights, setInsights] = useState("");

  useEffect(() => {
    if (!activeProject) return;
    fetchFocusData();
  }, [activeProject]);

  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const fetchFocusData = async () => {
    try {
      const taskList = await api.getTasks(activeProject.id);
      setTasks(taskList.filter(t => t.status !== "Completed"));
      if (taskList.length > 0 && !selectedTask) {
        setSelectedTask(taskList[0].id);
      }
      
      const stats = await api.getProductivityInsights(activeProject.id);
      setFocusStats(stats);
      setInsights(stats.insights);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartTimer = () => {
    setIsActive(true);
    api.logCustomActivity(`Started focus session for task ID: ${selectedTask}`, activeProject.id);
  };

  const handlePauseTimer = () => {
    setIsActive(false);
    api.logCustomActivity(`Paused focus session. Status: elapsed ${Math.floor(seconds/60)} mins`, activeProject.id);
  };

  const handleStopTimer = async () => {
    setIsActive(false);
    const elapsedMins = Math.floor(seconds / 60) || 1; // minimum 1 min logged
    setSeconds(0);
    
    if (selectedTask) {
      try {
        await api.updateTask(selectedTask, { time_spent: elapsedMins });
        api.logCustomActivity(`Completed focus session: spent ${elapsedMins} mins on task`, activeProject.id);
        fetchFocusData();
        if (onUpdateTrigger) onUpdateTrigger();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleLogInterruption = async (e) => {
    e.preventDefault();
    if (!interruptionDesc.trim()) return;
    
    setIsActive(false); // Pause timer
    const activityText = `Interruption logged: [${interruptionCategory}] ${interruptionDesc}`;
    
    try {
      await api.logCustomActivity(activityText, activeProject.id);
      setInterruptionDesc("");
      setInterrupted(false);
      fetchFocusData();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    }
  };

  // Formatter
  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Timer and Interruption Panel */}
      <div className="lg:col-span-1 space-y-6">
        {/* Timer UI */}
        <div className="glass-panel rounded-2xl p-6 text-center flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute -top-10 -left-10 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl pointer-events-none"></div>
          <h2 className="text-md font-bold text-gray-600 mb-2">Focus Sprint Timer</h2>
          
          {/* Select active task */}
          <div className="w-full mb-6">
            <select
              value={selectedTask}
              onChange={(e) => setSelectedTask(e.target.value)}
              className="w-full p-2.5 text-xs glass-input"
            >
              {tasks.map(t => (
                <option key={t.id} value={t.id}>{t.task_name}</option>
              ))}
              {tasks.length === 0 && <option>Create tasks to focus on them</option>}
            </select>
          </div>

          {/* Large timer display */}
          <div className="text-5xl font-extrabold font-mono  text-indigo-400 tracking-wider mb-6">
            {formatTime(seconds)}
          </div>

          {/* Controls */}
          <div className="flex gap-3 justify-center">
            {!isActive ? (
              <button
                onClick={handleStartTimer}
                disabled={tasks.length === 0}
                className="flex items-center gap-1 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-gray-900 px-4 py-2.5 rounded-xl transition shadow-lg shadow-indigo-600/20"
              >
                <Play className="w-4 h-4" /> Start Focus
              </button>
            ) : (
              <button
                onClick={handlePauseTimer}
                className="flex items-center gap-1 text-xs font-bold bg-yellow-600 hover:bg-yellow-500 text-gray-900 px-4 py-2.5 rounded-xl transition"
              >
                <Pause className="w-4 h-4" /> Pause
              </button>
            )}

            <button
              onClick={handleStopTimer}
              disabled={seconds === 0}
              className="flex items-center gap-1 text-xs font-bold bg-gray-100 hover:bg-gray-700 disabled:opacity-50 text-gray-700 px-4 py-2.5 rounded-xl transition"
            >
              <Square className="w-4 h-4" /> Stop & Log
            </button>
          </div>

          {/* Interruption Button */}
          <button
            onClick={() => setInterrupted(!interrupted)}
            className="mt-6 flex items-center gap-1.5 text-[11px] font-semibold bg-pink-950/20 text-pink-400 border border-pink-900/30 hover:bg-pink-950/40 px-3.5 py-1.5 rounded-lg transition"
          >
            <AlertOctagon className="w-3.5 h-3.5" /> Log Interruption
          </button>
        </div>

        {/* Interruption Logger Drawer/Modal style */}
        {interrupted && (
          <div className="glass-panel rounded-2xl p-6 border-pink-900/40 bg-pink-950/5">
            <h3 className="text-sm font-bold text-pink-400 mb-3 flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4" /> Log Switch / Interruption
            </h3>
            <form onSubmit={handleLogInterruption} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-600 uppercase font-semibold mb-1">Interruption Type</label>
                <select
                  value={interruptionCategory}
                  onChange={(e) => setInterruptionCategory(e.target.value)}
                  className="w-full p-2.5 text-xs glass-input"
                >
                  <option value="Slack / Teams Ping">Slack / Teams Message</option>
                  <option value="Urgent Meeting">Unscheduled Meeting</option>
                  <option value="Email switch">Reading Email</option>
                  <option value="Context Swap (Other project)">Switching Projects</option>
                  <option value="External / Physical">Physical Interruption</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-600 uppercase font-semibold mb-1">Describe what happened</label>
                <input
                  type="text"
                  placeholder="e.g. Boss pinged about server bugs"
                  value={interruptionDesc}
                  onChange={(e) => setInterruptionDesc(e.target.value)}
                  className="w-full p-2.5 text-xs glass-input"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInterrupted(false)}
                  className="text-xs text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs bg-pink-600 hover:bg-pink-500 text-gray-900 px-3.5 py-1.5 rounded-lg font-semibold"
                >
                  Log Switch
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Focus Insights & Productivity analytics */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel rounded-2xl p-6 min-h-[300px] flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-1.5">
              <Activity className="w-5 h-5 text-indigo-400" /> Focus Analytics
            </h2>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-gray-100/40 border border-gray-200/80">
                <span className="text-[10px] uppercase text-gray-600 font-bold block mb-1">Weekly focus score</span>
                <span className="text-3xl font-extrabold text-indigo-400">{focusStats.focus_score}</span>
              </div>
              <div className="p-4 rounded-xl bg-gray-100/40 border border-gray-200/80">
                <span className="text-[10px] uppercase text-gray-600 font-bold block mb-1">Logged Switches</span>
                <span className="text-3xl font-extrabold text-pink-500">{focusStats.interruptions}</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-indigo-50/20 border border-indigo-200/30 rounded-2xl flex items-start gap-3">
            <div className="p-2 bg-indigo-100/40 text-indigo-300 rounded-lg shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-indigo-300 mb-1">AI Guardian Recommendation</h4>
              <p className="text-xs text-gray-600 leading-relaxed">{insights}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
