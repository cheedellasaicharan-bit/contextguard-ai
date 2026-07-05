import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  LayoutDashboard, 
  Vault, 
  MessageSquare, 
  BrainCircuit, 
  Clock, 
  History,
  Search,
  Plus,
  ShieldAlert,
  HelpCircle,
  Database,
  ArrowRight,
  Compass
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "./api";

// Import Components
import Dashboard from "./components/Dashboard";
import KnowledgeVault from "./components/KnowledgeVault";
import ContextRecovery from "./components/ContextRecovery";
import MeetingIntelligence from "./components/MeetingIntelligence";
import FocusGuardian from "./components/FocusGuardian";
import ProjectTimeline from "./components/ProjectTimeline";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [updateTrigger, setUpdateTrigger] = useState(0);

  // Search Modal
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  // Success indicator for sandbox load
  const [sandboxLoadedMsg, setSandboxLoadedMsg] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [updateTrigger]);

  const fetchProjects = async () => {
    try {
      const list = await api.getProjects();
      setProjects(list);
      if (list.length > 0 && !activeProject) {
        setActiveProject(list[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const p = await api.createProject(newProjectName, newProjectDesc);
      setNewProjectName("");
      setNewProjectDesc("");
      setShowNewProjectModal(false);
      setUpdateTrigger(prev => prev + 1);
      setActiveProject(p);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetSandbox = async () => {
    await api.loadSandbox();
    setSandboxLoadedMsg(true);
    setUpdateTrigger(prev => prev + 1);
    // Find project 1
    setTimeout(async () => {
      const list = await api.getProjects();
      setProjects(list);
      setActiveProject(list[0]);
      setSandboxLoadedMsg(false);
    }, 500);
  };

  const triggerUpdate = () => {
    setUpdateTrigger(prev => prev + 1);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || !activeProject) return;
    setSearching(true);
    setShowSearchModal(true);
    try {
      const results = await api.semanticSearch(activeProject.id, searchQuery);
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="min-h-screen flex text-gray-900">
      {/* 1. Left Sidebar Navigation */}
      <aside className="w-64 glass-panel border-y-0 border-l-0 hidden md:flex flex-col justify-between fixed h-full z-30">
        <div className="flex flex-col">
          {/* Logo Brand */}
          <div className="p-6 border-b border-gray-200 flex items-center gap-2">
            <div className="p-2 bg-indigo-600 rounded-xl text-gray-900 shadow-lg shadow-indigo-600/30 flex items-center justify-center">
              <Compass className="w-5 h-5 " />
            </div>
            <div>
              <h1 className="text-md font-extrabold tracking-tight text-gray-900 flex items-center gap-1.5 leading-none">
                ContextGuard <span className="text-[9px] font-bold bg-indigo-50 text-indigo-400 border border-indigo-200 px-1 py-0.5 rounded uppercase">AI</span>
              </h1>
              <span className="text-[10px] text-gray-600 font-medium mt-0.5 block">Context-Switch Guardian</span>
            </div>
          </div>

          {/* Active Workspace Selector */}
          <div className="p-4 border-b border-gray-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Active Workspace</span>
              <button 
                onClick={() => setShowNewProjectModal(true)} 
                className="text-[10px] text-indigo-400 hover:text-gray-900 flex items-center gap-0.5 font-bold transition"
              >
                <Plus className="w-3 h-3" /> New
              </button>
            </div>
            <select
              value={activeProject?.id || ""}
              onChange={(e) => {
                const proj = projects.find(p => p.id === parseInt(e.target.value));
                if (proj) setActiveProject(proj);
              }}
              className="w-full px-3 py-2 text-xs glass-input font-semibold bg-gray-100 text-gray-700 rounded-lg cursor-pointer"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.project_name}</option>
              ))}
            </select>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold px-2 block mb-2">Workspace Modules</span>
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "dashboard"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Smart Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab("vault")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "vault"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <Vault className="w-4 h-4 shrink-0" />
              <span>Knowledge Vault</span>
            </button>

            <button
              onClick={() => setActiveTab("recovery")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "recovery"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <BrainCircuit className="w-4 h-4 shrink-0" />
              <span>Context Recovery</span>
            </button>

            <button
              onClick={() => setActiveTab("meetings")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "meetings"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Meeting Intel</span>
            </button>

            <button
              onClick={() => setActiveTab("focus")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "focus"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>Focus Guardian</span>
            </button>

            <button
              onClick={() => setActiveTab("timeline")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "timeline"
                  ? "bg-indigo-600/90 text-gray-900 shadow-lg shadow-indigo-600/20"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/40"
              }`}
            >
              <History className="w-4 h-4 shrink-0" />
              <span>Project Timeline</span>
            </button>
          </nav>
        </div>

        {/* Sandbox & Tour Trigger footer */}
        <div className="p-4 border-t border-gray-200 space-y-2">
          <div className="p-3 bg-indigo-50/20 border border-indigo-200/30 rounded-xl text-center">
            <span className="text-[10px] text-indigo-300 font-bold block mb-1">Mentor Evaluation Mode</span>
            <button
              onClick={handleResetSandbox}
              disabled={sandboxLoadedMsg}
              className="w-full py-1.5 px-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-green-700 text-gray-900 font-bold rounded-lg text-[10px] transition uppercase tracking-wider flex items-center justify-center gap-1 shadow-md shadow-indigo-600/10"
            >
              <Database className="w-3.5 h-3.5" />
              {sandboxLoadedMsg ? "Loaded Demo!" : "Reset Sandbox Demo"}
            </button>
          </div>
          <span className="text-[9px] text-gray-500 font-semibold block text-center">ContextGuard AI v1.0.0</span>
        </div>
      </aside>

      {/* 2. Main Content Frame (With Header) */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="glass-panel border-x-0 border-t-0 sticky top-0 z-20 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Breadcrumbs / Title */}
          <div>
            <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Workspace Project</span>
            <h2 className="text-md font-extrabold text-gray-900">
              {activeProject ? activeProject.project_name : "Select Project"}
            </h2>
          </div>

          {/* AI Memory Search Box */}
          <form onSubmit={handleSearch} className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="AI Memory Search (e.g. decisions about Gemini)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 text-xs glass-input w-full"
            />
          </form>
        </header>

        {/* Content body */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {activeProject ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === "dashboard" && <Dashboard activeProject={activeProject} onUpdateTrigger={triggerUpdate} />}
                {activeTab === "vault" && <KnowledgeVault activeProject={activeProject} onUpdateTrigger={triggerUpdate} />}
                {activeTab === "recovery" && <ContextRecovery activeProject={activeProject} />}
                {activeTab === "meetings" && <MeetingIntelligence activeProject={activeProject} onUpdateTrigger={triggerUpdate} />}
                {activeTab === "focus" && <FocusGuardian activeProject={activeProject} onUpdateTrigger={triggerUpdate} />}
                {activeTab === "timeline" && <ProjectTimeline activeProject={activeProject} />}
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="h-96 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full border border-dashed border-indigo-500 animate-spin mb-4"></div>
              <p className="text-gray-600 text-sm font-semibold">Initializing workspace workspace metadata...</p>
            </div>
          )}
        </main>

        <footer className="glass-panel border-x-0 border-b-0 py-4 px-6 text-center text-gray-500 text-[10px] font-semibold">
          ContextGuard AI © 2026. Custom Vector Indexing & Gemini API Standups.
        </footer>
      </div>

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4">
          <div className="glass-panel rounded-2xl p-6 w-full max-w-md border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Create New Project Workspace</h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-600 uppercase font-semibold mb-1">Project Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mobile App Dev"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full p-2.5 text-xs glass-input"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-600 uppercase font-semibold mb-1">Description</label>
                <textarea
                  placeholder="Workspace notes and objectives..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full p-2.5 text-xs glass-input h-20 resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="text-xs text-gray-600 hover:text-gray-900 px-3 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs bg-indigo-600 hover:bg-indigo-500 text-gray-900 font-bold px-4 py-2 rounded-xl transition"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4">
          <div className="glass-panel rounded-2xl p-6 w-full max-w-2xl border border-gray-200 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
              <div>
                <h3 className="text-md font-bold text-gray-900 flex items-center gap-1.5">
                  <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" /> Semantic Memory Results
                </h3>
                <p className="text-xs text-gray-600">Search term: <span className="font-semibold text-gray-800">"{searchQuery}"</span></p>
              </div>
              <button 
                onClick={() => {
                  setShowSearchModal(false);
                  setSearchQuery("");
                }} 
                className="text-gray-600 hover:text-gray-900 text-xs font-semibold px-2 py-1 bg-gray-50 border border-gray-200 rounded"
              >
                Close
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {searching ? (
                <div className="py-12 text-center text-xs text-gray-500">Searching memory embeddings...</div>
              ) : searchResults.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-500">No matching document memories found. Try a different query.</div>
              ) : (
                searchResults.map((result, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-gray-100/40 border border-gray-200 hover:border-indigo-500/20 transition flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-700 font-bold flex items-center gap-1">
                        <Vault className="w-3.5 h-3.5 text-indigo-400" /> {result.metadata.file_name}
                      </span>
                      <span className="text-[10px] text-indigo-500 font-bold bg-indigo-50/40 border border-indigo-200/30 px-1.5 py-0.5 rounded">
                        Match Score: {Math.round(result.score * 100)}%
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 bg-gray-100/20 border border-gray-200/40 rounded-lg p-2.5 leading-relaxed font-sans italic">
                      "...{result.text}..."
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
