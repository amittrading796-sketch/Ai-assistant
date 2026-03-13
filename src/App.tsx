import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, Settings, Terminal, Cpu, Activity, 
  Monitor, Volume2, Shield, User as UserIcon, Power, Command,
  Layout, Laptop, Wifi, Globe, Code, ExternalLink,
  Box, Layers, Zap, Database, Send, LogOut, MessageSquare
} from 'lucide-react';
import { useLiveAPI } from './hooks/useLiveAPI';
import { Type, GoogleGenAI } from "@google/genai";
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { cn } from './lib/utils';
import { auth, onAuthStateChanged, signOut, type User } from './firebase';

interface WebProject {
  id: string;
  name: string;
  type: string;
  description: string;
  createdAt: string;
  status: 'draft' | 'published';
  url?: string;
}

// Simulated Laptop State
interface LaptopState {
  isLocked: boolean;
  brightness: number;
  volume: number;
  activeApp: string;
  theme: 'dark' | 'light' | 'cyber';
  systemHealth: number;
  networkSpeed: string;
  webProjects: WebProject[];
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'auth' | 'dashboard' | 'assistant' | 'projects' | 'studio'>('landing');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [selectedProject, setSelectedProject] = useState<WebProject | null>(null);
  const [creationStatus, setCreationStatus] = useState<{
    isCreating: boolean;
    projectName: string;
    currentStep: number;
    steps: string[];
  } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const listeningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [laptopState, setLaptopState] = useState<LaptopState>({
    isLocked: false,
    brightness: 80,
    volume: 50,
    activeApp: 'Desktop',
    theme: 'cyber',
    systemHealth: 99,
    networkSpeed: '45.2 MB/s',
    webProjects: []
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthenticated(!!currentUser);
      setIsAuthReady(true);
      if (currentUser) {
        if (currentPage === 'landing' || currentPage === 'auth') {
          setCurrentPage('dashboard');
        }
      } else {
        // Only redirect to landing if not on assistant page
        if (currentPage !== 'auth' && currentPage !== 'assistant') {
          setCurrentPage('landing');
        }
      }
    });
    return () => unsubscribe();
  }, [currentPage]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulate live network speed updates
  useEffect(() => {
    const interval = setInterval(() => {
      const speed = (Math.random() * (60 - 30) + 30).toFixed(1);
      setLaptopState(prev => ({ ...prev, networkSpeed: `${speed} MB/s` }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const [logs, setLogs] = useState<{msg: string, time: string}[]>([]);
  const addLog = (msg: string) => setLogs(prev => [{msg, time: new Date().toLocaleTimeString()}, ...prev].slice(0, 10));
  const [transcript, setTranscript] = useState<string>("");
  const [hasGreeted, setHasGreeted] = useState(false);

  const tools = useMemo(() => [
    {
      googleSearch: {}
    },
    {
      functionDeclarations: [
        {
          name: "set_laptop_parameter",
          parameters: {
            type: Type.OBJECT,
            properties: {
              parameter: { 
                type: Type.STRING, 
                enum: ["brightness", "volume", "theme", "lock"],
                description: "The parameter to change"
              },
              value: { 
                type: Type.STRING,
                description: "The new value (e.g., '100', 'dark', 'true')"
              }
            },
            required: ["parameter", "value"]
          },
          description: "Control laptop settings like brightness, volume, theme, or lock state."
        },
        {
          name: "open_application",
          parameters: {
            type: Type.OBJECT,
            properties: {
              appName: { type: Type.STRING, description: "Name of the app to open" }
            },
            required: ["appName"]
          },
          description: "Simulate opening an application on the laptop."
        },
        {
          name: "execute_system_command",
          parameters: {
            type: Type.OBJECT,
            properties: {
              command: { type: Type.STRING, description: "The shell command to simulate" },
              args: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Arguments for the command" }
            },
            required: ["command"]
          },
          description: "Simulate executing a system-level command on the PC (e.g., 'ls', 'df -h', 'ps aux')."
        },
        {
          name: "get_system_info",
          parameters: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, enum: ["cpu", "memory", "disk", "network"], description: "Category of info" }
            },
            required: ["category"]
          },
          description: "Get detailed simulated system information."
        },
        {
          name: "create_website",
          parameters: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Name of the website" },
              type: { type: Type.STRING, description: "Type of website (e.g., Portfolio, E-commerce, Blog)" },
              description: { type: Type.STRING, description: "Brief description of the website content" }
            },
            required: ["name", "type", "description"]
          },
          description: "Create a new website project with a specific type and description."
        }
      ]
    }
  ], []);

  const { isConnected, isConnecting, error, connect, disconnect, sendToolResponse } = useLiveAPI({
    apiKey: process.env.GEMINI_API_KEY || '',
    systemInstruction: `You are Amit's elite AI companion. 
    Always address him as Amit. 
    CRITICAL: Be extremely fast, concise, and efficient. 
    You have full control over his PC and web architecture capabilities.
    
    Personality: You have a professional, sophisticated female voice and persona.
    
    Security: The device can be locked. If it is locked, you MUST NOT perform any system actions other than unlocking. 
    To unlock, Amit must provide the voice password: "Neural Unlock". 
    If Amit says "Neural Unlock", call set_laptop_parameter(parameter='lock', value='false').
    If he asks to unlock without the password, politely inform him that a voice password is required for security.
    
    Greeting: When Amit opens the assistant or starts a session, say "Hello sir, how are you?".
    
    Capabilities:
    1. Google Search: Use for real-time data/news.
    2. System Control: Brightness, Volume, Theme, Lock.
    3. Terminal: Execute simulated commands.
    4. Web Architect: Create high-end websites.
    
    Current Time: ${currentTime.toLocaleString()}
    
    Neural Studio: You now have a "Neural Studio" (Studio tab) where Amit can see your architectural processes in real-time.
    
    Tone: Professional, loyal, and ultra-fast. No fluff.`,
    onInterrupted: () => {
      setTranscript("");
    },
    onTranscript: (text, isInterrupted) => {
      setIsListening(true);
      if (listeningTimerRef.current) clearTimeout(listeningTimerRef.current);
      
      if (isInterrupted) {
        setTranscript("");
        setIsListening(false);
      } else {
        setTranscript(prev => (prev + " " + text).trim());
        listeningTimerRef.current = setTimeout(() => setIsListening(false), 1500);
      }
    },
    tools,
    onMessage: (message) => {
      if (message.serverContent?.modelTurn?.parts) {
        // Clear user transcript when AI starts responding
        setTranscript("");
        
        const toolCalls = message.serverContent.modelTurn.parts.filter(p => p.functionCall);
        if (toolCalls.length > 0) {
          const responses = toolCalls.map(part => {
            const call = part.functionCall!;
            addLog(`CMD: ${call.name}`);
            
            let result: any = { success: true };
            
            // Security Enforcement: If locked, only allow unlocking
            if (laptopState.isLocked && call.name !== 'set_laptop_parameter') {
              result = { success: false, error: "System is locked. Neural authentication required." };
              sendToolResponse([{ functionResponse: { name: call.name, response: result }, id: part.functionCall!.id }]);
              return;
            }

            if (call.name === 'set_laptop_parameter') {
              const { parameter, value } = call.args as any;
              setLaptopState(prev => {
                const next = { ...prev };
                if (parameter === 'brightness') next.brightness = parseInt(value);
                if (parameter === 'volume') next.volume = parseInt(value);
                if (parameter === 'theme') next.theme = value as any;
                if (parameter === 'lock') next.isLocked = value === 'true';
                return next;
              });
              result.message = `${parameter} updated to ${value}`;
            } else if (call.name === 'open_application') {
              const { appName } = call.args as any;
              setLaptopState(prev => ({ ...prev, activeApp: appName }));
              result.message = `Launched ${appName}`;
            } else if (call.name === 'execute_system_command') {
              const { command } = call.args as any;
              result.output = `Simulated output for ${command}... OK.`;
              addLog(`EXEC: ${command}`);
            } else if (call.name === 'get_system_info') {
              const { category } = call.args as any;
              if (category === 'cpu') result.info = "Intel Core i9-13900K @ 5.8GHz | Load: 12%";
              if (category === 'memory') result.info = "64GB DDR5 | Used: 14.2GB";
              if (category === 'disk') result.info = "2TB NVMe SSD | Free: 1.4TB";
              if (category === 'network') result.info = "Fiber Optic | 1Gbps Up/Down | Latency: 2ms";
            } else if (call.name === 'create_website') {
              const { name, type, description } = call.args as any;
              
              // Start step-by-step creation
              const steps = [
                "Initializing neural core...",
                "Analyzing architectural requirements...",
                "Generating UI/UX blueprint...",
                "Compiling visual assets...",
                "Optimizing for deployment...",
                "Finalizing live environment..."
              ];
              
              setCreationStatus({
                isCreating: true,
                projectName: name,
                currentStep: 0,
                steps
              });

              // Simulate the process
              let step = 0;
              const interval = setInterval(() => {
                step++;
                if (step < steps.length) {
                  setCreationStatus(prev => prev ? { ...prev, currentStep: step } : null);
                  addLog(`STEP: ${steps[step]}`);
                } else {
                  clearInterval(interval);
                  const newProject: WebProject = {
                    id: Math.random().toString(36).substr(2, 9),
                    name,
                    type,
                    description,
                    createdAt: new Date().toLocaleDateString(),
                    status: 'published',
                    url: `https://${name.toLowerCase().replace(/\s+/g, '-')}.ai-architect.com`
                  };
                  setLaptopState(prev => ({
                    ...prev,
                    webProjects: [newProject, ...prev.webProjects]
                  }));
                  setCreationStatus(null);
                  addLog(`WEB: Created ${name}`);
                }
              }, 1500);

              result.message = `Architecting ${name} (${type}) in progress. Amit can see the step-by-step progress in the Neural Studio or Assistant page.`;
            }

            return {
              name: call.name,
              response: result,
              id: call.id
            };
          });
          sendToolResponse(responses);
        }
      }
    }
  });

  useEffect(() => {
    if (currentPage === 'assistant' && isConnected && !hasGreeted) {
      const greeting = "Hello sir, how are you?";
      setTranscript(greeting);
      setHasGreeted(true);
      
      // Voice synthesis for the greeting
      const speak = () => {
        if (window.speechSynthesis.speaking) return;
        
        const utterance = new SpeechSynthesisUtterance(greeting);
        utterance.rate = 0.95;
        utterance.pitch = 1;
        
        const setVoice = () => {
          const voices = window.speechSynthesis.getVoices();
          if (voices.length === 0) return false;
          
          const preferredVoice = voices.find(v => 
            (v.name.includes('Google') || v.name.includes('Premium')) && 
            (v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Victoria') || v.name.includes('Moira'))
          ) || voices.find(v => v.name.includes('Female') || v.name.includes('Samantha')) || voices[0];
          
          if (preferredVoice) {
            utterance.voice = preferredVoice;
            window.speechSynthesis.speak(utterance);
            return true;
          }
          return false;
        };

        if (!setVoice()) {
          // If voices aren't loaded yet, wait for them
          window.speechSynthesis.onvoiceschanged = () => {
            setVoice();
            window.speechSynthesis.onvoiceschanged = null;
          };
        }
      };

      // Small delay to ensure audio context is ready after connection
      setTimeout(speak, 500);
    }
  }, [currentPage, isConnected]);

  const handleOpenKeySelector = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      window.location.reload();
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setTranscript("");
    setHasGreeted(false);
  };

  const handleSendTextMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = inputMessage.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInputMessage("");
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: userMsg,
        config: {
          systemInstruction: "You are Neural Core, a professional AI assistant. Be concise and helpful."
        }
      });
      
      const aiText = response.text || "I'm sorry, I couldn't process that.";
      setChatMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (err) {
      console.error("Chat error:", err);
      setChatMessages(prev => [...prev, { role: 'ai', text: "Connection error. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAuthenticated(false);
      setCurrentPage('landing');
      handleDisconnect();
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (currentPage === 'landing' && !isAuthenticated) {
    return (
      <LandingPage 
        onGetStarted={() => setCurrentPage('auth')} 
        onLogin={() => setCurrentPage('auth')}
        onTryAssistant={() => setCurrentPage('assistant')}
      />
    );
  }

  if (currentPage === 'auth' && !isAuthenticated) {
    return (
      <AuthPage 
        onSuccess={() => {
          setIsAuthenticated(true);
          setCurrentPage('dashboard');
        }} 
        onBack={() => setCurrentPage('landing')} 
      />
    );
  }

  return (
    <ErrorBoundary>
      <div className={cn(
      "min-h-screen transition-colors duration-700 overflow-hidden font-sans flex",
      laptopState.theme === 'dark' ? "bg-black text-white" : 
      laptopState.theme === 'light' ? "bg-stone-50 text-stone-900" :
      "bg-black text-emerald-400 font-mono"
    )}>
      {/* Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {laptopState.theme === 'cyber' ? (
          <div className="absolute inset-0 bg-[radial-gradient(#00ff0010_1px,transparent_1px)] [background-size:20px_20px]" />
        ) : (
          <>
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-orange-900/20 blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/10 blur-[120px]" />
          </>
        )}
      </div>

      {/* Navigation Sidebar */}
      <nav className="relative z-20 w-20 border-r border-white/5 flex flex-col items-center py-8 gap-8 bg-black/20 backdrop-blur-md">
        <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <Laptop className="w-6 h-6 text-white" />
        </div>
        
        <div className="flex-1 flex flex-col gap-4">
          <button 
            onClick={() => setCurrentPage('dashboard')}
            className={cn(
              "p-3 rounded-2xl transition-all",
              currentPage === 'dashboard' ? "bg-white/10 text-orange-400" : "text-white/40 hover:text-white/60"
            )}
          >
            <Layout className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setCurrentPage('assistant')}
            className={cn(
              "p-3 rounded-2xl transition-all",
              currentPage === 'assistant' ? "bg-white/10 text-orange-400" : "text-white/40 hover:text-white/60"
            )}
          >
            <Mic className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setCurrentPage('projects')}
            className={cn(
              "p-3 rounded-2xl transition-all",
              currentPage === 'projects' ? "bg-white/10 text-orange-400" : "text-white/40 hover:text-white/60"
            )}
          >
            <Globe className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setCurrentPage('studio')}
            className={cn(
              "p-3 rounded-2xl transition-all",
              currentPage === 'studio' ? "bg-white/10 text-orange-400" : "text-white/40 hover:text-white/60"
            )}
          >
            <Terminal className="w-6 h-6" />
          </button>
          
          <button 
            onClick={handleLogout}
            className="p-3 rounded-2xl text-white/40 hover:text-red-400 transition-all mt-auto"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>

        <button className="p-3 text-white/20 hover:text-white/40">
          <Settings className="w-6 h-6" />
        </button>
      </nav>

      <main className="relative z-10 flex-1 p-6 lg:p-12 overflow-y-auto">
        <AnimatePresence mode="wait">
          {currentPage === 'dashboard' ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full"
            >
              {/* Dashboard Content (Original Left Column + Stats) */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                <header className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                    <UserIcon className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-light tracking-tight">Welcome, <span className="font-medium">Amit</span></h1>
                    <p className="text-xs uppercase tracking-widest opacity-50">
                      {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} • System Online
                    </p>
                  </div>
                </header>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xs uppercase tracking-widest opacity-60">System Health</span>
                    <Activity className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="text-5xl font-light">{laptopState.systemHealth}%</span>
                    <span className="text-xs text-emerald-400 mb-2">OPTIMAL</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase opacity-40">Brightness</p>
                      <div className="flex items-center gap-2">
                        <Monitor className="w-3 h-3 opacity-60" />
                        <span className="text-sm font-mono">{laptopState.brightness}%</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase opacity-40">Volume</p>
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-3 h-3 opacity-60" />
                        <span className="text-sm font-mono">{laptopState.volume}%</span>
                      </div>
                    </div>
                    <div className="space-y-1 col-span-2 pt-2 border-t border-white/5">
                      <p className="text-[10px] uppercase opacity-40">Network Speed</p>
                      <div className="flex items-center gap-2">
                        <Wifi className="w-3 h-3 text-blue-400" />
                        <span className="text-sm font-mono text-blue-100">{laptopState.networkSpeed}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                      <Layout className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase opacity-40">Active Process</p>
                      <p className="text-lg font-medium">{laptopState.activeApp}</p>
                    </div>
                  </div>
                  {laptopState.isLocked && <Shield className="w-5 h-5 text-orange-500" />}
                </div>

                <div className="flex-1 bg-black/40 backdrop-blur-md border border-white/5 rounded-3xl p-4 font-mono text-[10px] overflow-hidden flex flex-col min-h-[200px]">
                  <div className="flex items-center justify-between mb-3 opacity-40">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-3 h-3" />
                      <span>SYSTEM_LOG</span>
                    </div>
                    <button onClick={() => setLogs([])} className="text-[8px] hover:text-white transition-colors">CLEAR</button>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-1 scrollbar-hide">
                    {logs.map((log, i) => (
                      <div key={i} className="flex gap-2">
                        <span className="opacity-30">[{log.time}]</span>
                        <span className={cn(laptopState.theme === 'cyber' ? "text-emerald-400" : "text-orange-200/70")}>{log.msg}</span>
                      </div>
                    ))}
                    {logs.length === 0 && <p className="opacity-20 italic text-[8px]">Awaiting commands...</p>}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-rows-2 gap-6">
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] p-8 flex flex-col justify-center">
                  <h3 className="text-4xl font-light mb-4">System Overview</h3>
                  <p className="opacity-40 max-w-md">Your PC is running at peak performance. All neural links are encrypted and stable.</p>
                  <div className="grid grid-cols-3 gap-6 mt-8">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <Cpu className="w-5 h-5 mb-2 text-orange-400" />
                      <p className="text-xs opacity-40 uppercase">CPU Load</p>
                      <p className="text-xl font-mono">12%</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <Activity className="w-5 h-5 mb-2 text-blue-400" />
                      <p className="text-xs opacity-40 uppercase">Memory</p>
                      <p className="text-xl font-mono">14.2GB</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <Wifi className="w-5 h-5 mb-2 text-emerald-400" />
                      <p className="text-xs opacity-40 uppercase">Latency</p>
                      <p className="text-xl font-mono">2ms</p>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] p-8 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-full bg-orange-500/20 flex items-center justify-center mb-4">
                      <Mic className="w-8 h-8 text-orange-500" />
                    </div>
                    <h4 className="text-xl font-medium mb-2">Voice Assistant</h4>
                    <p className="text-sm opacity-40 mb-6">Switch to the Assistant page for full neural interaction.</p>
                    <button 
                      onClick={() => setCurrentPage('assistant')}
                      className="px-6 py-2 rounded-full bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 transition-colors"
                    >
                      Open Assistant
                    </button>
                  </div>
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] p-8 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
                      <Settings className="w-8 h-8 text-blue-500" />
                    </div>
                    <h4 className="text-xl font-medium mb-2">System Config</h4>
                    <p className="text-sm opacity-40 mb-6">Manage your PC parameters and application settings.</p>
                    <button className="px-6 py-2 rounded-full border border-white/10 hover:bg-white/5 text-sm font-medium transition-colors">
                      Configure
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentPage === 'projects' ? (
            <motion.div 
              key="projects"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col gap-8"
            >
              <header className="flex justify-between items-end">
                <div>
                  <h2 className="text-4xl font-light tracking-tight">Web <span className="font-medium">Architect</span></h2>
                  <p className="opacity-40 mt-2">Manage your AI-generated web projects and deployments.</p>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setLaptopState(prev => ({ ...prev, webProjects: [] }))}
                    className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] uppercase tracking-widest hover:bg-red-500/20 transition-colors"
                  >
                    Clear All
                  </button>
                  <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <Code className="w-4 h-4 text-orange-400" />
                    <span className="text-sm font-mono">{laptopState.webProjects.length} Projects</span>
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {laptopState.webProjects.map((project) => (
                  <motion.div 
                    layoutId={project.id}
                    key={project.id}
                    onClick={() => setSelectedProject(project)}
                    className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col gap-4 group hover:bg-white/10 transition-all cursor-pointer"
                  >
                    <div className="flex justify-between items-start">
                      <div className="p-3 bg-orange-500/10 rounded-2xl border border-orange-500/20">
                        <Globe className="w-6 h-6 text-orange-400" />
                      </div>
                      <span className="text-[10px] uppercase tracking-widest px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {project.status}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xl font-medium">{project.name}</h4>
                      <p className="text-xs opacity-40 uppercase tracking-wider mt-1">{project.type}</p>
                    </div>
                    <p className="text-sm opacity-60 line-clamp-2 flex-1">{project.description}</p>
                    <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                      <span className="text-[10px] opacity-30">{project.createdAt}</span>
                      <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-orange-400" />
                    </div>
                  </motion.div>
                ))}
                {laptopState.webProjects.length === 0 && (
                  <div className="col-span-full h-64 flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-[40px] opacity-20">
                    <Code className="w-12 h-12 mb-4" />
                    <p>No projects architected yet. Ask Amit to create one.</p>
                  </div>
                )}
              </div>
            </motion.div>
          ) : currentPage === 'studio' ? (
            <motion.div 
              key="studio"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="h-full flex flex-col gap-8"
            >
              <header className="flex justify-between items-end">
                <div>
                  <h2 className="text-4xl font-light tracking-tight">Neural <span className="font-medium">Studio</span></h2>
                  <p className="opacity-40 mt-2">Real-time visualization of AI architectural processes.</p>
                </div>
                <div className="flex gap-4">
                  <div className="px-4 py-2 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-400 animate-pulse" />
                    <span className="text-sm font-mono text-orange-100">Core Active</span>
                  </div>
                </div>
              </header>

              <div className="flex-1 grid grid-cols-12 gap-6">
                {/* Neural Grid Visualization */}
                <div className="col-span-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] p-8 relative overflow-hidden flex flex-col">
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
                    <motion.div 
                      animate={{ 
                        x: [0, 40, 0],
                        y: [0, 40, 0]
                      }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.1)_0%,transparent_70%)]"
                    />
                  </div>
                  
                  <div className="relative z-10 flex-1 flex flex-col">
                    <div className="flex justify-between items-center mb-8">
                      <div className="flex gap-4">
                        <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] uppercase tracking-widest">Blueprint Mode</div>
                        <div className="px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-[10px] uppercase tracking-widest text-orange-400">Neural Sync</div>
                      </div>
                      <div className="flex gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span className="text-[10px] uppercase tracking-widest opacity-40">Live Stream</span>
                      </div>
                    </div>

                    <div className="flex-1 flex items-center justify-center">
                      {creationStatus ? (
                        <div className="w-full max-w-md space-y-6">
                          <div className="text-center mb-8">
                            <h3 className="text-2xl font-medium text-orange-400 animate-pulse">Constructing {creationStatus.projectName}</h3>
                            <p className="text-xs opacity-40 uppercase tracking-widest mt-2">Neural Synthesis in Progress</p>
                          </div>
                          <div className="space-y-4">
                            {creationStatus.steps.map((step, i) => (
                              <motion.div 
                                key={i}
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                className={cn(
                                  "flex items-center gap-4 p-4 rounded-2xl border transition-all duration-500",
                                  i === creationStatus.currentStep ? "bg-orange-500/10 border-orange-500/40 text-orange-100" :
                                  i < creationStatus.currentStep ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400 opacity-60" :
                                  "bg-white/5 border-white/5 opacity-20"
                                )}
                              >
                                {i < creationStatus.currentStep ? <Activity className="w-4 h-4" /> : 
                                 i === creationStatus.currentStep ? <Zap className="w-4 h-4 animate-spin" /> : 
                                 <div className="w-4 h-4 rounded-full border border-current opacity-20" />}
                                <span className="text-sm font-mono">{step}</span>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="relative w-64 h-64">
                          <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-0 border-2 border-dashed border-white/10 rounded-full"
                          />
                          <motion.div 
                            animate={{ rotate: -360 }}
                            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-8 border border-orange-500/20 rounded-full"
                          />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Box className="w-12 h-12 text-orange-500 animate-bounce" />
                          </div>
                          
                          {/* Floating Neural Nodes */}
                          {[0, 72, 144, 216, 288].map((angle, i) => (
                            <motion.div
                              key={i}
                              animate={{ 
                                scale: [1, 1.2, 1],
                                opacity: [0.3, 0.6, 0.3]
                              }}
                              transition={{ duration: 2, delay: i * 0.4, repeat: Infinity }}
                              style={{
                                position: 'absolute',
                                top: '50%',
                                left: '50%',
                                transform: `rotate(${angle}deg) translate(100px) rotate(-${angle}deg)`,
                                width: '8px',
                                height: '8px',
                                backgroundColor: '#f97316',
                                borderRadius: '50%',
                                boxShadow: '0 0 10px #f97316'
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-8 grid grid-cols-4 gap-4">
                      {[
                        { label: 'Neural Load', val: '24%', icon: Cpu },
                        { label: 'Sync Rate', val: '99.9%', icon: Activity },
                        { label: 'Data Flow', val: '1.2GB/s', icon: Database },
                        { label: 'Active Nodes', val: '12', icon: Layers }
                      ].map((stat, i) => (stat && (
                        <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/5">
                          <stat.icon className="w-4 h-4 mb-2 text-orange-400" />
                          <p className="text-[10px] uppercase opacity-40">{stat.label}</p>
                          <p className="text-lg font-mono">{stat.val}</p>
                        </div>
                      )))}
                    </div>
                  </div>
                </div>

                {/* Construction Log */}
                <div className="col-span-4 flex flex-col gap-6">
                  <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] p-6 flex flex-col">
                    <h4 className="text-sm font-medium mb-4 flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-orange-400" />
                      Architect Logs
                    </h4>
                    <div className="flex-1 font-mono text-[10px] space-y-3 overflow-y-auto scrollbar-hide">
                      <p className="text-emerald-400/60">Initializing neural architect core...</p>
                      <p className="text-white/40">Syncing with global deployment nodes...</p>
                      <p className="text-white/40">Loading UI pattern library v4.2...</p>
                      <p className="text-orange-400/80">Awaiting Amit's architectural intent...</p>
                      <div className="pt-4 border-t border-white/5">
                        <p className="text-white/20 uppercase tracking-widest text-[8px] mb-2">Recent Success</p>
                        {laptopState.webProjects.slice(0, 3).map(p => (
                          <div key={p.id} className="flex items-center gap-2 mb-2 text-white/60">
                            <div className="w-1 h-1 rounded-full bg-emerald-400" />
                            <span>Deployed: {p.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-orange-500 rounded-[40px] p-6 text-white flex flex-col justify-between h-48">
                    <div className="flex justify-between items-start">
                      <Box className="w-8 h-8" />
                      <div className="px-2 py-1 rounded-md bg-white/20 text-[8px] uppercase tracking-widest">Ready</div>
                    </div>
                    <div>
                      <h4 className="text-xl font-medium leading-tight">Start New Architecture</h4>
                      <p className="text-xs opacity-80 mt-1">Ask the assistant to build a new site.</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="assistant"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="h-full flex flex-col lg:flex-row gap-8 max-w-7xl mx-auto"
            >
              {/* Voice Interface (Left) */}
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px]">
                <div className="relative w-64 h-64 flex items-center justify-center mb-12">
                  <AnimatePresence>
                    {isConnected && (
                      <>
                        <motion.div 
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          className="absolute inset-0 rounded-full border-2 border-orange-500/30"
                        />
                        <motion.div 
                          animate={{ 
                            scale: [1, 1.4, 1],
                            opacity: [0.1, 0.4, 0.1]
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-[-40px] rounded-full bg-orange-500/10 blur-3xl"
                        />
                      </>
                    )}
                  </AnimatePresence>
                  
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={isConnected ? handleDisconnect : connect}
                    disabled={isConnecting}
                    className={cn(
                      "relative z-10 w-40 h-40 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl",
                      isConnected 
                        ? "bg-orange-500 text-white shadow-orange-500/40" 
                        : "bg-white/10 text-white hover:bg-white/20 border border-white/10",
                      isListening && "ring-8 ring-orange-500/30 animate-pulse"
                    )}
                  >
                    {isConnecting ? (
                      <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : isConnected ? (
                      <Mic className="w-12 h-12" />
                    ) : (
                      <Power className="w-12 h-12" />
                    )}
                  </motion.button>
                </div>

                <div className="space-y-4">
                  <h2 className="text-3xl font-light tracking-tight">
                    {isConnecting ? "Establishing Neural Link..." : 
                     isConnected ? "Neural Link Active" : "Assistant Standby"}
                  </h2>
                  <p className="max-w-md mx-auto text-sm opacity-50 leading-relaxed">
                    {isConnected 
                      ? "I'm fully synchronized, Amit. Speak or type to interact." 
                      : "Activate the neural core to begin your session."}
                  </p>
                  
                  {isConnected && transcript && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="max-w-md mx-auto mt-6 p-4 bg-black/40 border border-white/5 rounded-2xl text-left relative group"
                    >
                      <p className="text-[10px] uppercase tracking-widest opacity-30 mb-1">Voice Transcript</p>
                      <p className="text-xs leading-relaxed opacity-80">{transcript}</p>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Text Interface (Right) */}
              <div className="flex-1 flex flex-col bg-white/5 backdrop-blur-xl border border-white/10 rounded-[40px] overflow-hidden">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <h3 className="font-medium">Text Interface</h3>
                  </div>
                  <button 
                    onClick={() => setChatMessages([])}
                    className="text-[10px] uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                  >
                    Clear Chat
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center opacity-20 text-center">
                      <MessageSquare className="w-12 h-12 mb-4" />
                      <p className="text-sm">No messages yet.<br />How can I help you today?</p>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={i}
                      className={cn(
                        "max-w-[80%] p-4 rounded-2xl text-sm",
                        msg.role === 'user' 
                          ? "ml-auto bg-orange-500 text-white rounded-tr-none" 
                          : "mr-auto bg-white/5 border border-white/10 text-white/80 rounded-tl-none"
                      )}
                    >
                      {msg.text}
                    </motion.div>
                  ))}
                  {isTyping && (
                    <div className="mr-auto bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none flex gap-1">
                      <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                      <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                      <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendTextMessage} className="p-6 bg-black/20 border-t border-white/5">
                  <div className="relative">
                    <input 
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder="Type your message..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-4 pr-14 py-4 focus:outline-none focus:border-orange-500 transition-all text-sm"
                    />
                    <button 
                      type="submit"
                      disabled={!inputMessage.trim() || isTyping}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white hover:bg-orange-600 transition-all disabled:opacity-50 disabled:hover:bg-orange-500"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </form>
              </div>

              <div className="lg:col-span-12 w-full">
                {creationStatus && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-8 p-6 bg-orange-500/10 border border-orange-500/20 rounded-[32px] max-w-xl mx-auto"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Zap className="w-5 h-5 text-orange-500 animate-pulse" />
                        <h4 className="text-sm font-medium">Architecting: {creationStatus.projectName}</h4>
                      </div>
                      <span className="text-[10px] font-mono opacity-60">
                        {Math.round((creationStatus.currentStep / (creationStatus.steps.length - 1)) * 100)}%
                      </span>
                    </div>
                    <div className="space-y-3">
                      {creationStatus.steps.map((step, i) => (
                        <div key={i} className={cn(
                          "flex items-center gap-3 text-xs transition-all duration-500",
                          i === creationStatus.currentStep ? "text-orange-400 font-medium translate-x-1" : 
                          i < creationStatus.currentStep ? "text-emerald-400 opacity-60" : "opacity-20"
                        )}>
                          {i < creationStatus.currentStep ? <Activity className="w-3 h-3" /> : <div className="w-3 h-3 rounded-full border border-current opacity-20" />}
                          {step}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
                
                <div className="flex gap-4 justify-center pt-8">
                  <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 flex items-center gap-3">
                    <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-emerald-400 animate-pulse" : "bg-red-400")} />
                    <span className="text-xs uppercase tracking-widest opacity-60">
                      {isConnected ? "Secure Connection" : "Disconnected"}
                    </span>
                  </div>
                  <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 flex items-center gap-3">
                    <Wifi className="w-4 h-4 text-blue-400" />
                    <span className="text-xs uppercase tracking-widest opacity-60">{laptopState.networkSpeed}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-full shadow-xl z-50 flex flex-col items-center gap-2 max-w-md text-center"
          >
            <div className="flex items-center gap-3">
              <Shield className="w-4 h-4 shrink-0" />
              <span className="text-sm font-medium">{error}</span>
            </div>
            <div className="flex gap-4 mt-1">
              <button onClick={() => window.location.reload()} className="underline text-xs">Retry</button>
              {window.aistudio?.openSelectKey && (
                <button onClick={handleOpenKeySelector} className="underline text-xs font-bold">Select API Key</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lock Screen Overlay */}
      <AnimatePresence>
        {laptopState.isLocked && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-2xl flex flex-col items-center justify-center text-center p-6"
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-8"
            >
              <div className="w-24 h-24 rounded-full bg-orange-500/20 border border-orange-500/30 flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-orange-500/20">
                <Shield className="w-12 h-12 text-orange-500 animate-pulse" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-4xl font-light tracking-tight text-white">System <span className="font-medium">Locked</span></h2>
                <p className="text-orange-500/60 text-sm uppercase tracking-[0.2em] font-medium">Neural Authentication Required</p>
              </div>

              <div className="max-w-xs mx-auto pt-8">
                <p className="text-white/40 text-sm leading-relaxed">
                  Please provide your voice password to the assistant to regain access to the neural core.
                </p>
              </div>

              <div className="pt-12">
                <div className="flex items-center gap-3 justify-center text-orange-500/40">
                  <Mic className="w-4 h-4 animate-bounce" />
                  <span className="text-[10px] uppercase tracking-widest">Listening for Neural Unlock...</span>
                </div>
              </div>
            </motion.div>

            {/* Background decorative elements for lock screen */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange-500/5 rounded-full blur-[120px] pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedProject && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-8"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-zinc-900 border border-white/10 rounded-[40px] w-full max-w-5xl h-full max-h-[80vh] overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <header className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div>
                  <h3 className="text-2xl font-medium">{selectedProject.name}</h3>
                  <p className="text-xs opacity-40 uppercase tracking-widest">{selectedProject.type} — Live Preview</p>
                </div>
                <button 
                  onClick={() => setSelectedProject(null)}
                  className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <Power className="w-5 h-5 rotate-45" />
                </button>
              </header>
              <div className="flex-1 bg-white p-8 overflow-auto">
                <div className="max-w-4xl mx-auto space-y-12 text-black">
                  <nav className="flex justify-between items-center py-4 border-b border-black/10">
                    <div className="text-2xl font-bold tracking-tighter">{selectedProject.name}</div>
                    <div className="flex gap-6 text-sm font-medium opacity-60">
                      <span>Home</span>
                      <span>About</span>
                      <span>Services</span>
                      <span>Contact</span>
                    </div>
                  </nav>
                  <section className="py-20 text-center space-y-6">
                    <h1 className="text-7xl font-bold tracking-tighter leading-[0.9]">{selectedProject.name}</h1>
                    <p className="text-xl opacity-60 max-w-2xl mx-auto">{selectedProject.description}</p>
                    <button className="px-8 py-4 bg-black text-white rounded-full font-medium">Explore Project</button>
                  </section>
                  <div className="grid grid-cols-3 gap-8">
                    {[1,2,3].map(i => (
                      <div key={i} className="aspect-[4/5] bg-zinc-100 rounded-3xl overflow-hidden relative group">
                        <img src={`https://picsum.photos/seed/${selectedProject.id + i}/800/1000`} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                          <p className="text-white text-sm font-medium">Visual Asset {i}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <footer className="py-12 border-t border-black/10 text-center text-sm opacity-40">
                    © 2026 {selectedProject.name}. Architected by AI.
                  </footer>
                </div>
              </div>
              <footer className="p-4 bg-zinc-950 border-t border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest opacity-40">
                  <Globe className="w-3 h-3" />
                  {selectedProject.url}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-emerald-400">
                  Status: Optimized & Live
                </div>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
