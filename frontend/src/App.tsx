import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Download, 
  Copy, 
  Check, 
  Code, 
  BookOpen, 
  Play, 
  AlertCircle, 
  FileText, 
  Info,
  RefreshCw,
  Terminal
} from 'lucide-react';

interface TestGenResponse {
  summary: string;
  testScenarios: string[];
  negativeCases: string[];
  edgeCases: string[];
  playwrightTest: string;
}

const SAMPLE_STORY = `Story: User Login Workflow

Description:
As a registered user
I want to log into the application using my credentials
So that I can access my personalized dashboard

Acceptance Criteria:
1. User enters a valid username and valid password, clicks the "Login" button, and is redirected to the dashboard.
2. If the user enters an invalid password, a clear error message "Invalid username or password" is displayed, and they remain on the login page.
3. If any required fields (username or password) are empty when clicking "Login", validation indicators appear beneath the fields showing "This field is required", and no network request is sent.
4. The login button is disabled while the login request is in-flight to prevent duplicate submissions.`;

const LOADING_STEPS = [
  "Connecting to local Ollama service...",
  "Analyzing User Story & Acceptance Criteria...",
  "Drafting Happy Path and boundary test scenarios...",
  "Formulating Negative & Edge Cases...",
  "Synthesizing Playwright page object and selectors...",
  "Reviewing generated TypeScript code assertions...",
  "Assembling final test suite JSON payload..."
];

export default function App() {
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TestGenResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [completedScenarios, setCompletedScenarios] = useState<Record<string, boolean>>({});

  // Verify Ollama health on load
  useEffect(() => {
    checkOllamaHealth();
  }, []);

  // Cycle loading steps to create a highly responsive experience
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
      }, 3500);
    } else {
      setLoadingStepIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const checkOllamaHealth = async () => {
    try {
      setOllamaStatus('checking');
      const response = await fetch('/api/health').catch(() => null);
      
      // If vite proxy fails or direct backend fails, we try direct Express default port
      if (response && response.ok) {
        setOllamaStatus('online');
      } else {
        const directResponse = await fetch('http://localhost:3001/health').catch(() => null);
        if (directResponse && directResponse.ok) {
          setOllamaStatus('online');
        } else {
          setOllamaStatus('offline');
        }
      }
    } catch {
      setOllamaStatus('offline');
    }
  };

  const loadSample = () => {
    setStory(SAMPLE_STORY);
    setError(null);
  };

  const handleGenerate = async () => {
    if (!story.trim()) {
      setError('Please enter a user story or acceptance criteria first.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setCompletedScenarios({});

    try {
      // Endpoint handles both vite proxy and absolute path
      const response = await fetch('/api/generate-tests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ story }),
      }).catch(async () => {
        // Fallback directly to port 3001 if proxy is down
        return fetch('http://localhost:3001/generate-tests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ story }),
        });
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Server error: ${response.statusText}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(
        err.message || 
        'Could not reach the server. Please verify the Express backend is running on port 3001 and local Ollama is responding.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.playwrightTest) return;
    try {
      await navigator.clipboard.writeText(result.playwrightTest);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleDownload = () => {
    if (!result?.playwrightTest) return;
    
    // Attempt to parse a readable filename from the summary or use default
    const fileTitle = result.summary 
      ? result.summary.split(' ').slice(0, 3).join('_').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() 
      : 'generated_test';
    
    const blob = new Blob([result.playwrightTest], { type: 'text/typescript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileTitle || 'story_spec'}.spec.ts`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toggleScenario = (key: string) => {
    setCompletedScenarios(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  return (
    <div className="min-h-screen bg-[#070b19] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.18),rgba(255,255,255,0))] pb-16">
      {/* Navbar */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-violet-600 to-indigo-500 p-2 rounded-xl shadow-lg shadow-violet-500/25">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Story-to-Test <span className="text-xs bg-violet-500/25 text-violet-300 px-2 py-0.5 rounded-full border border-violet-500/20 font-medium">Local LLM</span>
              </h1>
              <p className="text-xs text-slate-400">Offline Playwright Test Generator</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status indicator */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs">
              <span className="text-slate-400">Ollama status:</span>
              {ollamaStatus === 'checking' && (
                <span className="flex items-center gap-1.5 text-yellow-400 font-medium">
                  <RefreshCw className="h-3 w-3 animate-spin" /> Checking
                </span>
              )}
              {ollamaStatus === 'online' && (
                <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Llama3 Online
                </span>
              )}
              {ollamaStatus === 'offline' && (
                <button 
                  onClick={checkOllamaHealth} 
                  className="flex items-center gap-1 text-rose-400 font-medium hover:underline"
                  title="Click to retry"
                >
                  <AlertCircle className="h-3 w-3" /> Offline (Retry)
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 mt-8 grid grid-cols-1 gap-8">
        
        {/* Top Instructions / Intro (Sleek card) */}
        <section className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-violet-400" /> Convert Requirements to QA Automation Files
            </h2>
            <p className="text-sm text-slate-300 max-w-3xl">
              Paste your user story or acceptance criteria. The system uses a local <strong>llama3:latest</strong> model via Ollama to generate comprehensive test cases and clean, self-contained Playwright code using best practices.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={loadSample}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-xl border border-slate-800 transition-all flex items-center gap-1.5"
            >
              <Info className="h-3.5 w-3.5 text-violet-400" />
              Load Sample Story
            </button>
            <button
              onClick={() => { setStory(''); setResult(null); setError(null); }}
              className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 rounded-xl transition-all"
            >
              Clear
            </button>
          </div>
        </section>

        {/* Input & Form Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Story Input Area */}
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-panel p-6 rounded-2xl space-y-4">
              <label htmlFor="story-input" className="block text-sm font-semibold text-slate-200 flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-400" /> User Story & Acceptance Criteria
              </label>
              
              <textarea
                id="story-input"
                className="w-full h-80 bg-slate-950/60 text-slate-100 border border-slate-800 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 rounded-xl p-4 text-sm font-mono placeholder:text-slate-600 transition-colors resize-y leading-relaxed outline-none"
                placeholder={`Paste your requirements here...\n\nExample:\nAs a user...\nI want to...\nSo that...\n\nAcceptance Criteria:\n1. Verify that...`}
                value={story}
                onChange={(e) => setStory(e.target.value)}
              />

              {error && (
                <div className="flex gap-2.5 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Error:</span> {error}
                  </div>
                </div>
              )}

              {ollamaStatus === 'offline' && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-xs flex gap-2">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    Ollama status reports offline. Make sure you ran <code>ollama run llama3:latest</code> and the local agent is reachable.
                  </p>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-violet-600/10 flex items-center justify-center gap-2 border border-violet-500/25 active:scale-[0.98]"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>Generating Suite...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-white" />
                    <span>Generate Playwright Tests</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Output Results / Shimmering Area */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 1. Loading Skeleton */}
            {loading && (
              <div className="glass-panel p-8 rounded-2xl space-y-6 min-h-[460px] flex flex-col justify-center">
                <div className="flex flex-col items-center justify-center text-center space-y-6 max-w-md mx-auto">
                  <div className="relative">
                    <div className="absolute inset-0 bg-violet-600/30 rounded-full blur-xl animate-pulse"></div>
                    <div className="bg-slate-900 border border-slate-700 p-5 rounded-2xl relative">
                      <RefreshCw className="h-10 w-10 text-violet-400 animate-spin" />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-md font-bold text-white tracking-wide">Processing local inference</h3>
                    <p className="text-xs text-slate-400 h-8 flex items-center justify-center italic">
                      "{LOADING_STEPS[loadingStepIndex]}"
                    </p>
                  </div>
                  
                  {/* Fake Progress Indicator */}
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                    <div 
                      className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full transition-all duration-[3500ms]"
                      style={{ width: `${((loadingStepIndex + 1) / LOADING_STEPS.length) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Empty State */}
            {!loading && !result && (
              <div className="glass-panel p-8 rounded-2xl min-h-[460px] flex flex-col items-center justify-center text-center space-y-4 border-dashed border-2 border-slate-800">
                <div className="bg-slate-900/60 p-4 rounded-full border border-slate-800/80">
                  <Code className="h-8 w-8 text-slate-500" />
                </div>
                <div className="space-y-2 max-w-sm">
                  <h3 className="text-sm font-semibold text-slate-300">Ready to Analyze</h3>
                  <p className="text-xs text-slate-500">
                    Input your acceptance criteria on the left and click generate to initiate LLM analysis.
                  </p>
                </div>
              </div>
            )}

            {/* 3. Render Completed Result */}
            {!loading && result && (
              <div className="space-y-6">
                
                {/* Result Summary */}
                <div className="glass-panel p-6 rounded-2xl bg-gradient-to-br from-slate-900/80 to-slate-950 border border-slate-800/60">
                  <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">Analysis Summary</span>
                  <p className="mt-2 text-sm text-slate-200 leading-relaxed font-sans">{result.summary}</p>
                </div>

                {/* Scenarios Split Cards */}
                <div className="glass-panel p-6 rounded-2xl space-y-6">
                  <div className="border-b border-slate-800 pb-4">
                    <h3 className="text-md font-bold text-slate-100 flex items-center gap-2">
                      <Terminal className="h-4.5 w-4.5 text-violet-400" />
                      Coverage Scenarios
                    </h3>
                    <p className="text-xs text-slate-400">Synthesized validation checklists</p>
                  </div>

                  {/* Happy Path Scenarios */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">Happy Path / Functional</span>
                    <div className="space-y-2">
                      {result.testScenarios.map((scenario, index) => {
                        const key = `happy-${index}`;
                        return (
                          <div 
                            key={key} 
                            onClick={() => toggleScenario(key)}
                            className="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-900 hover:border-slate-800 rounded-xl text-xs text-slate-200 cursor-pointer transition-all hover:bg-slate-900/30"
                          >
                            <input 
                              type="checkbox" 
                              checked={!!completedScenarios[key]}
                              onChange={() => {}} // Controlled click handles it
                              className="mt-0.5 rounded border-slate-800 text-violet-500 focus:ring-violet-500 h-4 w-4 bg-slate-900 cursor-pointer"
                            />
                            <span className={completedScenarios[key] ? 'line-through text-slate-500' : ''}>{scenario}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Negative Cases */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-rose-400 uppercase tracking-wide">Negative Cases</span>
                    <div className="space-y-2">
                      {result.negativeCases.map((scenario, index) => {
                        const key = `negative-${index}`;
                        return (
                          <div 
                            key={key} 
                            onClick={() => toggleScenario(key)}
                            className="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-900 hover:border-slate-800 rounded-xl text-xs text-slate-200 cursor-pointer transition-all hover:bg-slate-900/30"
                          >
                            <input 
                              type="checkbox" 
                              checked={!!completedScenarios[key]}
                              onChange={() => {}}
                              className="mt-0.5 rounded border-slate-800 text-violet-500 focus:ring-violet-500 h-4 w-4 bg-slate-900 cursor-pointer"
                            />
                            <span className={completedScenarios[key] ? 'line-through text-slate-500' : ''}>{scenario}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Edge Cases */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-amber-400 uppercase tracking-wide">Edge & Boundary Cases</span>
                    <div className="space-y-2">
                      {result.edgeCases.map((scenario, index) => {
                        const key = `edge-${index}`;
                        return (
                          <div 
                            key={key} 
                            onClick={() => toggleScenario(key)}
                            className="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-900 hover:border-slate-800 rounded-xl text-xs text-slate-200 cursor-pointer transition-all hover:bg-slate-900/30"
                          >
                            <input 
                              type="checkbox" 
                              checked={!!completedScenarios[key]}
                              onChange={() => {}}
                              className="mt-0.5 rounded border-slate-800 text-violet-500 focus:ring-violet-500 h-4 w-4 bg-slate-900 cursor-pointer"
                            />
                            <span className={completedScenarios[key] ? 'line-through text-slate-500' : ''}>{scenario}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Playwright Code Panel */}
                <div className="glass-panel p-6 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div>
                      <h3 className="text-md font-bold text-slate-100 flex items-center gap-2">
                        <Code className="h-4.5 w-4.5 text-violet-400" />
                        Playwright Test Spec
                      </h3>
                      <p className="text-xs text-slate-400">Runnable TypeScript test script</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleCopy}
                        className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-xl transition-all flex items-center gap-1.5"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-violet-400" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      
                      <button
                        onClick={handleDownload}
                        className="px-3.5 py-2 text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white rounded-xl transition-all flex items-center gap-1.5 shadow-md shadow-violet-600/10 active:scale-[0.98]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Spec</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-950 rounded-xl border border-slate-900 max-h-[500px] overflow-y-auto overflow-x-auto p-4 text-[13px] font-mono text-slate-300 leading-relaxed scrollbar-thin">
                    <pre className="text-left select-text whitespace-pre">
                      {result.playwrightTest}
                    </pre>
                  </div>
                </div>

              </div>
            )}

          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 mt-16 text-center text-xs text-slate-500">
        <p>© 2026 Story-to-Test Generator. Built for QA Automation productivity.</p>
        <p className="mt-1">Completely offline client running local Ollama inference models.</p>
      </footer>
    </div>
  );
}
