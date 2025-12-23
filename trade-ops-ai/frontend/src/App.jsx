import React, { useState, useEffect } from 'react';
import {
    BarChart3,
    Search,
    Scale,
    TrendingUp,
    Lock,
    User,
    Loader2,
    FileText,
    AlertCircle,
    CheckCircle2,
    ArrowRight
} from 'lucide-react';

const API_BASE = "http://localhost:8000";

// --- Components ---

const LoginScreen = ({ onLogin, loading, error }) => {
    const [tokenType, setTokenType] = useState('demo');

    const handleLogin = () => {
        const token = tokenType === 'demo' ? 'demo-token-123' : 'guest-token-456';
        onLogin(token);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-md w-full rounded-2xl shadow-xl overflow-hidden border border-slate-100">
                <div className="bg-blue-600 p-8 text-center">
                    <div className="mx-auto bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
                        <BarChart3 className="text-white w-8 h-8" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">TradeOps AI</h1>
                    <p className="text-blue-100 mt-2">Market Intelligence Platform</p>
                </div>

                <div className="p-8">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Select Access Level</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => setTokenType('demo')}
                                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${tokenType === 'demo' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:border-slate-300'}`}
                                >
                                    <User size={20} />
                                    <span className="text-sm font-medium">Admin User</span>
                                </button>
                                <button
                                    onClick={() => setTokenType('guest')}
                                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${tokenType === 'guest' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:border-slate-300'}`}
                                >
                                    <User size={20} />
                                    <span className="text-sm font-medium">Guest User</span>
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        <button
                            onClick={handleLogin}
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : "Access Dashboard"}
                        </button>

                        <p className="text-xs text-center text-slate-400 mt-4">
                            Protected by Bearer Token Authentication
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ReportView = ({ title, content, onClose }) => (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                        <FileText size={20} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">{title}</h2>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 px-4 py-2 rounded-lg transition-colors text-sm font-medium">
                    Close Report
                </button>
            </div>
            <div className="flex-1 overflow-auto p-8 bg-white">
                <div className="prose prose-slate max-w-none">
                    {/* Simple markdown rendering preserving whitespace for the backend output */}
                    <pre className="whitespace-pre-wrap font-sans text-slate-600 leading-relaxed text-base">
                        {content}
                    </pre>
                </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                    onClick={() => {
                        const blob = new Blob([content], { type: 'text/markdown' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${title.replace(/\s+/g, '_')}_Report.md`;
                        a.click();
                    }}
                    className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
                >
                    Download .md File
                </button>
            </div>
        </div>
    </div>
);

export default function App() {
    const [token, setToken] = useState(null);
    const [activeTab, setActiveTab] = useState('analyze');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Analysis State
    const [sector, setSector] = useState('');
    const [report, setReport] = useState(null);

    // Compare State
    const [sectorA, setSectorA] = useState('');
    const [sectorB, setSectorB] = useState('');

    // Trending State
    const [trending, setTrending] = useState([]);

    useEffect(() => {
        if (token) {
            fetchTrending();
        }
    }, [token]);

    const fetchTrending = async () => {
        try {
            const res = await fetch(`${API_BASE}/trending`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setTrending(data.trending_india || []);
            }
        } catch (e) {
            console.error("Failed to fetch trends");
        }
    };

    const handleAnalyze = async () => {
        if (!sector) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE}/analyze/${encodeURIComponent(sector)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.status === 429) throw new Error("Rate limit exceeded. Please wait a moment.");
            if (!res.ok) throw new Error("Analysis failed. Please check the sector name.");

            const text = await res.text();
            setReport({ title: `Analysis: ${sector}`, content: text });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCompare = async () => {
        if (!sectorA || !sectorB) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE}/compare/${encodeURIComponent(sectorA)}/${encodeURIComponent(sectorB)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.status === 429) throw new Error("Rate limit exceeded. Please wait a moment.");
            if (!res.ok) throw new Error("Comparison failed.");

            const text = await res.text();
            setReport({ title: `Comparison: ${sectorA} vs ${sectorB}`, content: text });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return <LoginScreen onLogin={setToken} loading={loading} error={error} />;
    }

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
            {/* Navbar */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-600 p-2 rounded-lg text-white">
                                <BarChart3 size={20} />
                            </div>
                            <span className="font-bold text-lg tracking-tight">TradeOps AI</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
                                <Lock size={14} />
                                <span>Session Active</span>
                            </div>
                            <button
                                onClick={() => setToken(null)}
                                className="text-sm font-medium text-red-600 hover:text-red-700"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {/* Trending Ticker */}
                {trending.length > 0 && (
                    <div className="mb-8 overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
                        <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm whitespace-nowrap">
                            <TrendingUp size={16} />
                            Trending Sectors:
                        </div>
                        <div className="flex gap-4 overflow-x-auto no-scrollbar mask-linear">
                            {trending.map((t, i) => (
                                <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full whitespace-nowrap">
                                    {t}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                    {/* Sidebar Navigation */}
                    <div className="lg:col-span-3 space-y-4">
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2">
                            <button
                                onClick={() => setActiveTab('analyze')}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'analyze' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}
                            >
                                <Search size={20} />
                                Sector Analysis
                            </button>
                            <button
                                onClick={() => setActiveTab('compare')}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'compare' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}
                            >
                                <Scale size={20} />
                                Compare Sectors
                            </button>
                        </div>

                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-lg">
                            <h3 className="font-semibold mb-2">Pro Tip</h3>
                            <p className="text-sm text-slate-300 mb-4">
                                Be specific with sector names (e.g., "Solar Energy" instead of "Power") for better AI insights.
                            </p>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <CheckCircle2 size={14} />
                                <span>Powered by Gemini Pro</span>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <div className="lg:col-span-9">
                        {activeTab === 'analyze' ? (
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                                <div className="max-w-2xl">
                                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Sector Analysis</h2>
                                    <p className="text-slate-500 mb-8">Get deep insights, trade opportunities, and risk assessments for any Indian market sector.</p>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">Target Sector</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    value={sector}
                                                    onChange={(e) => setSector(e.target.value)}
                                                    placeholder="e.g. Pharmaceuticals, Textile, SaaS"
                                                    className="w-full pl-4 pr-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                                                />
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="text-red-600 text-sm flex items-center gap-2 bg-red-50 p-3 rounded-lg">
                                                <AlertCircle size={16} /> {error}
                                            </div>
                                        )}

                                        <button
                                            onClick={handleAnalyze}
                                            disabled={loading || !sector}
                                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2"
                                        >
                                            {loading ? <Loader2 className="animate-spin" /> : <>Analyze Market <ArrowRight size={18} /></>}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                                <div className="max-w-2xl">
                                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Sector Comparison</h2>
                                    <p className="text-slate-500 mb-8">Compare two different industries to identify better immediate trade opportunities.</p>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">Sector A</label>
                                            <input
                                                type="text"
                                                value={sectorA}
                                                onChange={(e) => setSectorA(e.target.value)}
                                                placeholder="e.g. Solar"
                                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">Sector B</label>
                                            <input
                                                type="text"
                                                value={sectorB}
                                                onChange={(e) => setSectorB(e.target.value)}
                                                placeholder="e.g. Wind"
                                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                                            />
                                        </div>
                                    </div>

                                    {error && (
                                        <div className="text-red-600 text-sm flex items-center gap-2 bg-red-50 p-3 rounded-lg mb-4">
                                            <AlertCircle size={16} /> {error}
                                        </div>
                                    )}

                                    <button
                                        onClick={handleCompare}
                                        disabled={loading || !sectorA || !sectorB}
                                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2"
                                    >
                                        {loading ? <Loader2 className="animate-spin" /> : <>Run Comparison <Scale size={18} /></>}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Report Modal */}
            {report && (
                <ReportView
                    title={report.title}
                    content={report.content}
                    onClose={() => setReport(null)}
                />
            )}
        </div>
    );
}