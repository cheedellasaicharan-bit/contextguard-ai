import React, { useState, useEffect } from "react";
import { Upload, FileText, Plus, Search, Check, AlertCircle } from "lucide-react";
import { api } from "../api";

export default function KnowledgeVault({ activeProject, onUpdateTrigger }) {
  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  
  // Note Form State
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!activeProject) return;
    fetchDocuments();
  }, [activeProject]);

  const fetchDocuments = async () => {
    try {
      const docs = await api.getDocuments(activeProject.id);
      setDocuments(docs);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      await api.uploadDocument(activeProject.id, file);
      setSuccessMsg(`Successfully uploaded ${file.name}`);
      setTimeout(() => setSuccessMsg(""), 3000);
      fetchDocuments();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      setErrorMsg("Failed to upload document.");
      setTimeout(() => setErrorMsg(""), 3000);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      await api.saveNote(activeProject.id, noteTitle, noteContent);
      setNoteTitle("");
      setNoteContent("");
      setSuccessMsg("Note saved to vault!");
      setTimeout(() => setSuccessMsg(""), 3000);
      fetchDocuments();
      if (onUpdateTrigger) onUpdateTrigger();
    } catch (err) {
      setErrorMsg("Failed to save note.");
      setTimeout(() => setErrorMsg(""), 3000);
    } finally {
      setSavingNote(false);
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.file_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Upload and Note Editor Area */}
      <div className="lg:col-span-1 space-y-6">
        {/* Upload Container */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Add Document</h2>
          
          <label className="border-2 border-dashed border-gray-200 hover:border-indigo-500/50 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition bg-gray-100/20 group">
            <input 
              type="file" 
              className="hidden" 
              onChange={handleFileUpload} 
              disabled={uploading}
              accept=".pdf,.docx,.doc,.pptx,.ppt,.txt,.md,.png,.jpg,.jpeg"
            />
            <Upload className="w-8 h-8 text-gray-500 group-hover:text-indigo-400 mb-3 transition" />
            <span className="text-sm font-semibold text-gray-700">
              {uploading ? "Uploading..." : "Upload files"}
            </span>
            <span className="text-xs text-gray-500 mt-1 text-center">
              PDF, DOCX, PPTX, MD, TXT, or Images up to 10MB
            </span>
          </label>
        </div>

        {/* Note Creator */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-1.5">
            <FileText className="w-5 h-5 text-indigo-400" /> Save Quick Note
          </h2>
          <form onSubmit={handleSaveNote} className="space-y-4">
            <div>
              <input
                type="text"
                placeholder="Note Title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full p-2.5 text-sm glass-input"
                required
              />
            </div>
            <div>
              <textarea
                placeholder="Type your notes here. We will generate embeddings so you can query this information later..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full p-2.5 text-sm glass-input h-32 resize-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={savingNote}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-gray-900 font-semibold py-2 rounded-xl transition text-sm flex items-center justify-center gap-1.5"
            >
              {savingNote ? "Saving..." : <><Plus className="w-4 h-4" /> Save Note</>}
            </button>
          </form>
        </div>
      </div>

      {/* Vault Browser */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Vault Browser</h2>
              <p className="text-xs text-gray-600 mt-0.5">Documents & Notes stored for semantic recovery.</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm glass-input w-full md:w-64"
              />
            </div>
          </div>

          {/* Success / Error notification */}
          {successMsg && (
            <div className="p-3 bg-green-950/30 border border-green-900/30 text-green-400 text-xs rounded-xl flex items-center gap-2 mb-4">
              <Check className="w-4 h-4" /> {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 bg-red-950/30 border border-red-900/30 text-red-400 text-xs rounded-xl flex items-center gap-2 mb-4">
              <AlertCircle className="w-4 h-4" /> {errorMsg}
            </div>
          )}

          {filteredDocs.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              No files or notes found in the vault. Upload a file or draft a note to start.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDocs.map((doc) => {
                const isNote = doc.file_name.toLowerCase().endsWith(".md") || !doc.file_path.includes(".");
                return (
                  <div 
                    key={doc.id} 
                    className="p-4 rounded-xl bg-gray-50/30 border border-gray-200/80 flex items-start gap-3 hover:border-indigo-500/30 transition group"
                  >
                    <div className={`p-2.5 rounded-lg ${isNote ? 'bg-purple-50/30 text-purple-400' : 'bg-indigo-50/30 text-indigo-400'}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-gray-700 truncate group-hover:text-gray-900 transition">
                        {doc.file_name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                          isNote ? 'bg-purple-900/20 text-purple-300' : 'bg-indigo-100/20 text-indigo-300'
                        }`}>
                          {isNote ? 'Note' : 'Document'}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {new Date(doc.upload_date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
