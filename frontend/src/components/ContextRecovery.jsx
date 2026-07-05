import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Sparkles, Send, FileText, Compass, Clock, ArrowRight } from "lucide-react";
import { api } from "../api";

const SUGGESTED_PROMPTS = [
  "What was I working on yesterday?",
  "What files did I upload recently?",
  "What decisions were made in the last architecture kickoff?",
  "Show me my pending tasks and priorities."
];

export default function ContextRecovery({ activeProject }) {
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchHistory();
  }, [activeProject]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchHistory = async () => {
    try {
      const logs = await api.getContextHistory();
      setHistory(logs.slice(0, 10)); // Top 10 activities
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputVal;
    if (!text.trim()) return;

    // Clear input if sent from text input
    if (!textToSend) setInputVal("");

    // Add user message
    const userMsg = { sender: "user", text, timestamp: new Date().toLocaleTimeString() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const result = await api.recoverContext(activeProject.id, text);
      
      const aiMsg = {
        sender: "ai",
        text: result.answer,
        sources: result.sources || [],
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, aiMsg]);
      fetchHistory(); // refresh logs as query logs to history
    } catch (err) {
      const errMsg = {
        sender: "ai",
        text: "Apologies, I encountered an error retrieving context. Ensure backend is running.",
        sources: [],
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Context Chat Area */}
      <div className="lg:col-span-3 flex flex-col h-[calc(100vh-220px)] min-h-[500px]">
        {/* Chat History */}
        <div className="flex-1 overflow-y-auto glass-panel rounded-t-2xl p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-6">
              <div className="p-4 rounded-full bg-indigo-50/40 text-indigo-400 border border-indigo-200/30 animate-pulse-slow">
                <Sparkles className="w-8 h-8 " />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">Context Recovery Guardian</h3>
                <p className="text-sm text-gray-600 max-w-sm mt-1">
                  Ask me anything about your files, meetings, decisions, or yesterday's activities. I will rebuild your context.
                </p>
              </div>

              {/* Suggestions */}
              <div className="w-full max-w-md">
                <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider block mb-2">Suggested Inquiries</span>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-xs text-left bg-gray-50/50 hover:bg-gray-50 border border-gray-200 hover:border-indigo-500/30 py-2 px-3.5 rounded-xl transition text-gray-700 flex items-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m, idx) => (
                <div 
                  key={idx} 
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl p-4 ${
                    m.sender === 'user' 
                      ? 'bg-indigo-600 text-gray-900 rounded-br-none' 
                      : 'bg-gray-50/80 border border-gray-200 text-gray-800 rounded-bl-none relative overflow-hidden'
                  }`}>
                    {m.sender === 'ai' && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">ContextGuard AI</span>
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    
                    {/* Sources */}
                    {m.sender === 'ai' && m.sources && m.sources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-gray-200/80">
                        <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold block mb-2">Recovered Citations</span>
                        <div className="flex flex-wrap gap-2">
                          {m.sources.map((src, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-1 bg-gray-100/60 border border-gray-200 px-2 py-1 rounded-lg text-xs">
                              <FileText className="w-3 h-3 text-indigo-400" />
                              <span className="text-gray-700 font-medium truncate max-w-[120px]">{src.title}</span>
                              <span className="text-[10px] text-indigo-500 font-semibold">({Math.round(src.score * 100)}%)</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <span className="text-[9px] text-gray-500 block text-right mt-1.5">{m.timestamp}</span>
                  </div>
                </div>
              ))}
              
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-50/80 border border-gray-200 rounded-2xl rounded-bl-none p-4 max-w-[85%] flex items-center gap-2">
                    <div className="flex space-x-1.5">
                      <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                    <span className="text-xs text-gray-600 font-medium">Reconstructing workspace memory...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="glass-panel border-t-0 rounded-b-2xl p-4 flex gap-2">
          <input
            type="text"
            placeholder="Ask AI about what you were working on..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 px-4 py-2.5 text-sm glass-input"
            disabled={loading}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={loading || !inputVal.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-gray-900 px-4 py-2 rounded-xl transition flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Activity Timeline Side Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="glass-panel rounded-2xl p-6 h-[calc(100vh-220px)] min-h-[500px] flex flex-col">
          <h3 className="text-md font-bold text-gray-800 mb-4 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-400" /> Recent Actions
          </h3>
          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            {history.length === 0 ? (
              <div className="text-center py-12 text-xs text-gray-500">
                No activity logs available. Use the dashboard to add tasks and uploads.
              </div>
            ) : (
              history.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-gray-100/30 border border-gray-200/60 relative group">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 rounded-l-xl opacity-40 group-hover:opacity-100 transition"></div>
                  <p className="text-xs text-gray-700 font-medium leading-relaxed pl-1.5">{log.activity}</p>
                  <span className="text-[10px] text-gray-500 block mt-1 pl-1.5">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
