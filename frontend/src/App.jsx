import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Send, Loader2, ExternalLink, Code2, Play, Plus, History, Layout, Settings, FileCode, ChevronRight, Trash2, Download } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

function App() {
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const [apps, setApps] = useState([]);
    const [currentApp, setCurrentApp] = useState(null);
    const [activeFileIndex, setActiveFileIndex] = useState(0);
    const [status, setStatus] = useState('');

    useEffect(() => {
        fetchApps();
    }, []);

    const fetchApps = async () => {
        try {
            const res = await axios.get(`${API_BASE}/apps`);
            setApps(res.data);
        } catch (e) {
            console.error("Failed to fetch apps", e);
        }
    };

    const handleNewApp = () => {
        setCurrentApp(null);
        setPrompt('');
        setActiveFileIndex(0);
        setStatus('Ready to build a new app!');
    };

    const handleSelectApp = (app) => {
        setCurrentApp(app);
        setPrompt('');
        setActiveFileIndex(0);
        setStatus(`Viewing ${app.id}`);
    };

    const handleDeleteApp = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete ${id}?`)) return;

        try {
            await axios.delete(`${API_BASE}/apps/${id}`);
            if (currentApp?.id === id) {
                handleNewApp();
            }
            fetchApps();
        } catch (error) {
            console.error("Failed to delete app", error);
            alert("Failed to delete app");
        }
    };

    const handleGenerateAndDeploy = async () => {
        if (!prompt) return;
        setLoading(true);
        setStatus(currentApp ? `Modifying ${currentApp.id}...` : 'Generating new project...');

        const appName = currentApp ? currentApp.id : `app-${Date.now()}`;

        try {
            // 1. Generate Multiple Files
            const genRes = await axios.post(`${API_BASE}/generate`, {
                prompt,
                existingCode: currentApp?.files
            });
            const generatedFiles = genRes.data.files;

            if (!generatedFiles || generatedFiles.length === 0) {
                throw new Error("No files were generated.");
            }

            // 2. Deploy
            setStatus('Deploying project to Docker...');
            const deployRes = await axios.post(`${API_BASE}/deploy`, {
                files: generatedFiles,
                appName
            });

            const updatedApp = {
                id: appName,
                url: deployRes.data.url,
                files: generatedFiles
            };

            setCurrentApp(updatedApp);
            setActiveFileIndex(0);
            await fetchApps();
            setStatus('Project updated successfully!');
        } catch (error) {
            console.error(error);
            setStatus('Error: ' + (error.response?.data?.error || error.message));
        } finally {
            setLoading(false);
        }
    };

    const activeFile = currentApp?.files?.[activeFileIndex];

    return (
        <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
            {/* Sidebar */}
            <aside className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col">
                <div className="p-6">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent mb-6">
                        OpenApp coder
                    </h1>
                    <button
                        onClick={handleNewApp}
                        className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/20"
                    >
                        <Plus size={18} /> New Project
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto px-4 space-y-1 pb-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-widest px-2 mb-2">
                        <History size={14} /> Projects
                    </div>
                    {apps.length === 0 ? (
                        <p className="text-sm text-slate-600 px-2 italic">No projects yet...</p>
                    ) : (
                        apps.map((app) => (
                            <div key={app.id} className="group relative">
                                <button
                                    onClick={() => handleSelectApp(app)}
                                    className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center gap-3 transition-colors ${currentApp?.id === app.id ? 'bg-slate-800 text-blue-400' : 'hover:bg-slate-800/50 text-slate-400'
                                        }`}
                                >
                                    <Layout size={14} />
                                    <span className="truncate text-sm font-medium pr-8">{app.id}</span>
                                </button>
                                <button
                                    onClick={(e) => handleDeleteApp(e, app.id)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Delete Project"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </nav>

                <div className="p-6 border-t border-slate-800">
                    <div className="flex items-center gap-3 text-slate-500 hover:text-slate-300 cursor-pointer">
                        <Settings size={18} />
                        <span className="text-sm font-medium">Settings</span>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex overflow-hidden">
                {/* Editor Area */}
                <section className="w-1/2 p-8 flex flex-col gap-6 overflow-hidden">
                    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm shadow-xl shrink-0">
                        <h2 className="flex items-center gap-2 text-xl font-bold mb-4">
                            <Code2 className="text-blue-400" />
                            {currentApp ? `Modify: ${currentApp.id}` : 'Start New Project'}
                        </h2>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={currentApp ? "e.g., Create a separate style.css and update the UI..." : "e.g., Build a timer app with HTML, CSS, and JS..."}
                            className="w-full h-32 bg-slate-950 border border-slate-700 rounded-xl p-4 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none text-sm"
                        />
                        <button
                            onClick={handleGenerateAndDeploy}
                            disabled={loading || !prompt}
                            className="mt-4 w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/20"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : <Send size={18} />}
                            {loading ? 'Processing...' : currentApp ? 'Update Project' : 'Build Project'}
                        </button>
                        <p className={`mt-3 text-[10px] text-center uppercase tracking-widest ${status.includes('Error') ? 'text-red-400' : 'text-slate-500'}`}>
                            {status || 'Awaiting instructions'}
                        </p>
                    </div>

                    <div className="bg-slate-900/30 border border-slate-800 rounded-2xl flex-1 overflow-hidden flex flex-col min-h-0">
                        <div className="flex border-b border-slate-800 bg-slate-900/50 overflow-x-auto scrollbar-hide">
                            {currentApp?.files?.map((file, idx) => (
                                <button
                                    key={file.path}
                                    onClick={() => setActiveFileIndex(idx)}
                                    className={`px-4 py-2 text-xs font-medium border-r border-slate-800 flex items-center gap-2 transition-colors whitespace-nowrap ${activeFileIndex === idx ? 'bg-slate-950 text-blue-400 border-b border-b-blue-400' : 'text-slate-500 hover:bg-slate-800'
                                        }`}
                                >
                                    <FileCode size={12} />
                                    {file.path}
                                </button>
                            ))}
                            {!currentApp?.files && (
                                <div className="px-4 py-2 text-xs text-slate-600 flex items-center gap-2">
                                    <FileCode size={12} />
                                    No files yet
                                </div>
                            )}
                        </div>
                        <div className="flex-1 overflow-auto bg-slate-950 p-4 font-mono leading-relaxed relative">
                            {activeFile ? (
                                <pre className="text-[11px] text-slate-300 whitespace-pre scrollbar-hide">
                                    <code>{activeFile.content}</code>
                                </pre>
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center text-slate-700 text-xs italic">
                                    Complete your first build to see files
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Preview Area */}
                <section className="w-1/2 bg-slate-900/20 border-l border-slate-800 flex flex-col overflow-hidden">
                    <div className="bg-slate-900/50 p-4 flex justify-between items-center border-b border-slate-800 shrink-0">
                        <h2 className="flex items-center gap-2 font-bold text-sm">
                            <Play size={16} className="text-green-400" />
                            Live Preview
                        </h2>
                        {currentApp?.url && (
                            <div className="flex items-center gap-2">
                                <a
                                    href={`${API_BASE}/apps/${currentApp.id}/download`}
                                    className="text-[10px] bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors text-white"
                                    download
                                >
                                    Download Zip <Download size={10} />
                                </a>
                                <a
                                    href={currentApp.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors text-slate-300"
                                >
                                    External Link <ExternalLink size={10} />
                                </a>
                            </div>
                        )}
                    </div>
                    <div className="flex-1 bg-white relative">
                        {currentApp?.url ? (
                            <iframe
                                key={`${currentApp.id}-${currentApp.files?.length}-${Date.now()}`}
                                src={`${currentApp.url}?t=${Date.now()}`}
                                title="Generated App"
                                className="w-full h-full border-none"
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-500 p-8 text-center bg-slate-950/20">
                                <div className="w-16 h-16 bg-slate-900/50 rounded-full flex items-center justify-center mb-6 border border-slate-800">
                                    <Play size={24} className="opacity-20" />
                                </div>
                                <h3 className="text-slate-300 font-bold mb-2">Browser Preview</h3>
                                <p className="text-xs max-w-xs leading-relaxed">
                                    Your multi-file web application will be rendered here after the Docker deployment completes.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default App;
