import React, { useState, useEffect } from "react";
import { Timeline, FileText, Briefcase, Calendar, CheckSquare, MessageSquare, Clock } from "lucide-react";
import { api } from "../api";

export default function ProjectTimeline({ activeProject }) {
  const [timelineItems, setTimelineItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeProject) return;
    fetchTimeline();
  }, [activeProject]);

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      // Assemble items from History
      const logs = await api.getContextHistory();
      // Filter activities for this project if applicable (mock has project_id)
      const projectLogs = logs.filter(log => !log.project_id || log.project_id === activeProject.id);
      
      const items = projectLogs.map(log => {
        let type = "general";
        let title = "Workspace Activity";
        let detail = log.activity;
        
        const actLower = log.activity.toLowerCase();
        if (actLower.includes("upload") || actLower.includes("document")) {
          type = "document";
          title = "Document Uploaded";
        } else if (actLower.includes("meeting") || actLower.includes("intel")) {
          type = "meeting";
          title = "Meeting Analysed";
        } else if (actLower.includes("task")) {
          type = "task";
          title = "Task Updated";
        } else if (actLower.includes("project")) {
          type = "project";
          title = "Project Milestones";
        } else if (actLower.includes("interruption") || actLower.includes("switch")) {
          type = "interruption";
          title = "Focus Interruption";
        }
        
        return {
          id: log.id,
          type,
          title,
          detail,
          timestamp: new Date(log.timestamp)
        };
      });
      
      setTimelineItems(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "document":
        return <FileText className="w-4 h-4 text-purple-400" />;
      case "meeting":
        return <MessageSquare className="w-4 h-4 text-pink-400" />;
      case "task":
        return <CheckSquare className="w-4 h-4 text-indigo-400" />;
      case "project":
        return <Briefcase className="w-4 h-4 text-emerald-400" />;
      case "interruption":
        return <Clock className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getBorderColor = (type) => {
    switch (type) {
      case "document": return "border-purple-500/50";
      case "meeting": return "border-pink-500/50";
      case "task": return "border-indigo-500/50";
      case "project": return "border-emerald-500/50";
      case "interruption": return "border-red-500/50";
      default: return "border-gray-700";
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Workspace Timeline</h2>
          <p className="text-xs text-gray-600 mt-0.5">Chronological record of uploads, meetings, and updates.</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 py-8">
          <div className="h-10 bg-gray-100 rounded animate-pulse"></div>
          <div className="h-10 bg-gray-100 rounded animate-pulse"></div>
          <div className="h-10 bg-gray-100 rounded animate-pulse"></div>
        </div>
      ) : timelineItems.length === 0 ? (
        <div className="text-center py-16 text-gray-500 text-sm">
          Timeline is empty. Record some tasks or upload files to view the history graph.
        </div>
      ) : (
        <div className="relative pl-6 border-l border-gray-200 space-y-6 ml-4 py-2">
          {timelineItems.map((item, idx) => (
            <div key={item.id || idx} className="relative">
              {/* Dot Icon */}
              <span className={`absolute -left-10 top-1.5 flex items-center justify-center w-8 h-8 rounded-full bg-gray-50 border-2 ${getBorderColor(item.type)}`}>
                {getIcon(item.type)}
              </span>
              
              {/* Card content */}
              <div className="p-4 rounded-xl bg-gray-100/20 border border-gray-200/60 hover:border-gray-200 transition max-w-xl">
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600">{item.title}</h4>
                  <span className="text-[10px] text-gray-500 font-medium">
                    {item.timestamp.toLocaleDateString(undefined, { 
                      month: "short", 
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit"
                    })}
                  </span>
                </div>
                <p className="text-sm text-gray-700 font-medium">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
