import React, { useState, useEffect } from "react";
import { Brain, FileText, CheckCircle2, ChevronRight, User, Calendar, Sparkles } from "lucide-react";
import { api } from "../api";

const DEFAULT_SAMPLE_NOTES = `Sprint sync and API architecture review.
We evaluated PostgreSQL vs SQLite. Decided to use SQLite for development to make the MVP completely local and zero-configuration, while writing schema configurations that are fully PostgreSQL-ready.
Alex will configure the SQLite connection by today.
Alex will also build a custom NumPy script for calculating cosine similarity on embeddings today.
Sarah will design the landing page and recovery chat interface by tomorrow.`;

export default function MeetingIntelligence({ activeProject, onUpdateTrigger }) {
  const [meetings, setMeetings] = useState([]);
  const [meetingTitle, setMeetingTitle] = useState("API Decisions & Embeddings");
  const [meetingNotes, setMeetingNotes] = useState(DEFAULT_SAMPLE_NOTES);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);

  useEffect(() => {
    if (!activeProject) return;
    fetchMeetings();
  }, [activeProject]);

  const fetchMeetings = async () => {
    try {
      const list = await api.getMeetings(activeProject.id);
      setMeetings(list);
      if (list.length > 0 && !selectedMeeting) {
        setSelectedMeeting(list[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnalyzeMeeting = async (e) => {
    e.preventDefault();
    if (!meetingTitle.trim() || !meetingNotes.trim()) return;
    setAnalyzing(true);
    try {
      const result = await api.analyzeMeeting(activeProject.id, meetingTitle, meetingNotes);
      setMeetingTitle("New Team Sync");
      setMeetingNotes("");
      await fetchMeetings();
      setSelectedMeeting(result);
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Input area */}
      <div className="lg:col-span-1 space-y-6">
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-md font-bold text-gray-800 flex items-center gap-1.5">
              <Brain className="w-5 h-5 text-indigo-400" /> Meeting Notes Parser
            </h2>
            <p className="text-[10px] text-gray-600 mt-0.5">Paste raw meeting transcripts to extract structured tasks.</p>
          </div>
          <form onSubmit={handleAnalyzeMeeting} className="space-y-4">
            <div>
              <label className="block text-[9px] text-gray-600 uppercase font-semibold mb-1">Meeting Title</label>
              <input
                type="text"
                placeholder="e.g. Design Sync"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                className="w-full p-2.5 text-xs glass-input"
                required
              />
            </div>
            <div>
              <label className="block text-[9px] text-gray-600 uppercase font-semibold mb-1">Transcript / Notes</label>
              <textarea
                placeholder="Paste notes here..."
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                className="w-full p-2.5 text-xs glass-input h-64 resize-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={analyzing}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-gray-900 font-bold py-2 rounded-xl transition text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10"
            >
              {analyzing ? "Extracting..." : <><Sparkles className="w-3.5 h-3.5" /> Extract Intel</>}
            </button>
          </form>
        </div>

        {/* Previous Meetings List */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">Meetings Logs</h2>
          {meetings.length === 0 ? (
            <div className="text-xs text-gray-500 py-6 text-center">No meetings analyzed yet.</div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {meetings.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMeeting(m)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                    selectedMeeting?.id === m.id
                      ? 'bg-indigo-50/30 border-indigo-500/50 text-gray-900'
                      : 'bg-gray-100/20 border-gray-200 hover:border-gray-200 text-gray-700'
                  }`}
                >
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold truncate">{m.meeting_title}</h4>
                    <span className="text-[9px] text-gray-500 mt-0.5 block">
                      {new Date(m.meeting_date).toLocaleDateString()}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Analysis Panel */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel rounded-2xl p-6 min-h-[400px]">
          {selectedMeeting ? (
            <div className="space-y-6">
              {/* Meeting Header */}
              <div className="border-b border-gray-200 pb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900">{selectedMeeting.meeting_title}</h2>
                  <span className="text-[10px] text-gray-600 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-lg">
                    {new Date(selectedMeeting.meeting_date).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Summary */}
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 mb-2">AI Summary</h3>
                <p className="text-xs text-gray-700 leading-relaxed bg-indigo-50/10 border border-indigo-200/10 rounded-xl p-4">
                  {selectedMeeting.summary}
                </p>
              </div>

              {/* Decisions */}
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-purple-400 mb-2.5">Decisions Made</h3>
                {selectedMeeting.decisions?.length === 0 ? (
                  <p className="text-xs text-gray-500">No specific decisions identified.</p>
                ) : (
                  <ul className="space-y-2">
                    {selectedMeeting.decisions?.map((dec, idx) => (
                      <li key={idx} className="text-xs text-gray-700 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Action Items */}
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-pink-400 mb-3">Action Items (Auto-assigned to Tasks)</h3>
                {selectedMeeting.action_items?.length === 0 ? (
                  <p className="text-xs text-gray-500">No action items found.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedMeeting.action_items?.map((item, idx) => (
                      <div key={idx} className="p-3 bg-gray-100/40 border border-gray-200 rounded-xl flex flex-col justify-between">
                        <h4 className="text-xs font-bold text-gray-700">{item.task_name}</h4>
                        <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-gray-200">
                          <span className="text-[10px] text-gray-600 flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-indigo-400" /> {item.responsible}
                          </span>
                          {item.deadline && (
                            <span className="text-[9px] text-gray-500 flex items-center gap-1 font-semibold bg-gray-50 px-1.5 py-0.5 rounded">
                              <Calendar className="w-3 h-3 text-pink-500" /> {item.deadline}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-20 text-gray-500">
              <Brain className="w-10 h-10 text-gray-700 mb-2" />
              <p className="text-xs">Submit meeting notes on the left to extract summaries, decisions, and action items.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
