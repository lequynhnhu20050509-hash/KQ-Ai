
import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import { 
  Send, Moon, Sun, Menu, X, Check, Loader2, Download, 
  User, Bot, MessageSquare, Trash2, LogOut, Mail, Lock, 
  Grid, ChevronLeft, Settings, Search, Newspaper, 
  Sparkles, LayoutDashboard, Ghost, Copy, Volume2, Mic, 
  Plus, AudioLines, Atom, Calculator, FileText, ClipboardList, 
  CloudSun, Key, HeartPulse, Brain, Zap, Palette, Layers, Wand2,
  Activity, History, ArrowRight, Users, GraduationCap,
  ShieldAlert, Telescope, Binary, Info, ShieldCheck, Heart,
  BarChart3, Database, Shield, ZapOff, HardDrive, RefreshCw, Calendar,
  TrendingUp, UserCheck, UserX, Cpu, BookmarkPlus, 
  Circle, Sparkle, MicOff, Languages, Award, BookOpen, 
  Terminal, Gauge, BarChart as BarChartIcon, FileSearch, Fingerprint, Map as MapIcon, FileBox, 
  PenTool, Timer as TimerIcon, Dices, ListChecks, Share2, Eye, Filter, Table, BookMarked,
  Wind, MapPin, Microscope, Shapes, BookText, Globe, Headset, Server, Activity as ActivityIcon,
  Play, ShieldQuestion, ToggleLeft, ToggleRight, SearchCode, Hash, ActivitySquare, MonitorSmartphone,
  PieChart as PieChartIcon, Laptop, Smartphone, Users2, Unlock, Beaker, Stars, Bookmark,
  TrendingDown, Zap as ZapIcon, AlertCircle, HardDrive as StorageIcon, Signal, Globe2,
  FileCheck, HelpCircle, ShieldEllipsis, Navigation, Library, Clock, StickyNote, PlayCircle, UserPlus,
  Coffee, Music, ExternalLink, Radio, VolumeX, Save, HelpCircle as HelpIcon, FileOutput, 
  MousePointer2, Eraser, Move, Type, LineChart as ChartIcon, MoreVertical, ShieldClose, 
  Presentation, CheckCircle2, AlertTriangle, ChevronRight, HelpCircle as QnaIcon, Crown,
  ActivitySquare as StatusIcon, Network, Globe as WebIcon, Map, Compass, Landmark, Mic as MicOn,
  Book, Languages as LangIcon, FolderOpen, Files, CloudRain, Droplets
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { PERSONAS, DEFAULT_SYSTEM_INSTRUCTION, COPYRIGHT_INFO, QUICK_TEMPLATES } from './constants';
import { Message, UserSession, ChatSession, LibraryItem, CommunityMessage, AccountSchema, SystemLog, SystemConfig, DictionaryDefinition, WeatherData, NewsItem } from './types';
import { generateResponse, generateImage, generateVideo } from './services/geminiService';
import { 
  getSession, logout, saveSession, loginWithPassword, registerAccount, 
  initializeDatabase, loginAsGuest, getCommunityMessages, postCommunityMessage,
  getAllUsers, getSystemLogs, logActivity, toggleUserLock, deleteUser, updateLastActive,
  sendOtp, verifyOtp, getSystemConfig, updateSystemConfig
} from './services/authService';
import { getLocalWeather, fetchWeatherData } from './services/weatherService';
import { getDailyNews } from './services/newsService';
import { speakText, stopSpeech, TTS_VOICES } from './services/ttsService';
import { searchWikipedia } from './services/wikipediaService';
import { searchYoutube } from './services/youtubeService';
import { startLiveSession, stopLiveSession } from './services/liveService';
import { getOxfordDefinition } from './services/dictionaryService';
import Modal from './components/Modal';

// --- Components Helpers ---
const IconResolver = ({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) => {
  const IconComponent = (LucideIcons as any)[name] || LucideIcons.Users;
  return <IconComponent size={size} className={className} />;
};

const BackgroundLiquid = () => (
  <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden opacity-10 dark:opacity-5">
    <div className="liquid-blob animate-blob-slow top-[-10%] left-[-10%] w-[60%] h-[60%] bg-emerald-300/30 blur-[100px]"></div>
    <div className="liquid-blob animate-blob-medium top-[20%] right-[-10%] w-[50%] h-[50%] bg-blue-300/30 blur-[100px]"></div>
    <div className="liquid-blob animate-blob-slow bottom-[-20%] left-[10%] w-[70%] h-[70%] bg-teal-200/30 blur-[100px]"></div>
  </div>
);

export const App = () => {
  // --- States ---
  const [user, setUser] = useState<UserSession | null>(null);
  const [view, setView] = useState<'dash' | 'chat' | 'community' | 'library' | 'admin'>('dash');
  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAnonymousMode, setIsAnonymousMode] = useState(false);
  
  // Onboarding & Tutorial
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [deviceType, setDeviceType] = useState<'pc' | 'mobile' | null>(null);

  // Tools & Chill
  const [isToolboxOpen, setIsToolboxOpen] = useState(false);
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [toolInput, setToolInput] = useState('');
  const [isChillMode, setIsChillMode] = useState(false);
  const [toolLoading, setToolLoading] = useState(false);
  const [dictionaryResult, setDictionaryResult] = useState<DictionaryDefinition | null>(null);
  const [wikiResult, setWikiResult] = useState<string | null>(null);
  const [weatherResult, setWeatherResult] = useState<WeatherData | null>(null);

  // Livemode
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState<{role: string, text: string, id: string}[]>([]);
  const [sessionInstance, setSessionInstance] = useState<any>(null);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);

  // Dashboard Data
  const [weather, setWeather] = useState('');
  const [news, setNews] = useState<NewsItem[]>([]);
  const [isNewsLoading, setIsNewsLoading] = useState(false);
  const [communityMsgs, setCommunityMsgs] = useState<CommunityMessage[]>([]);
  const [commInput, setCommInput] = useState('');
  const [announcement, setAnnouncement] = useState<SystemConfig['announcement'] | null>(null);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);

  // Admin
  const [adminUsers, setAdminUsers] = useState<AccountSchema[]>([]);
  const [adminLogs, setAdminLogs] = useState<SystemLog[]>([]);
  const [maintenance, setMaintenance] = useState(false);
  const [isAdminLoading, setIsAdminLoading] = useState(false);
  const [adminTab, setAdminTab] = useState<'overview' | 'users' | 'logs' | 'config'>('overview');
  const [adminConfig, setAdminConfig] = useState<SystemConfig>({ maintenance: false });

  // Settings
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState('expert');
  const [selectedVoiceId, setSelectedVoiceId] = useState('Kore');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const liveTranscriptRef = useRef<HTMLDivElement>(null);
  const commEndRef = useRef<HTMLDivElement>(null);
  const activeSession = sessions.find(s => s.id === activeSessionId);
  const activePersona = useMemo(() => PERSONAS.find(p => p.id === selectedPersonaId) || PERSONAS[0], [selectedPersonaId]);

  // --- Handlers ---
  const handleChillMode = () => {
    setIsChillMode(prev => !prev);
  };

  const refreshNews = async () => {
    setIsNewsLoading(true);
    try {
      const data = await getDailyNews();
      setNews(data);
    } finally {
      setIsNewsLoading(false);
    }
  };

  // --- Initializers ---
  useEffect(() => {
    const init = async () => {
      await initializeDatabase();
      const s = getSession();
      if (s) {
        setUser(s);
        const hist = localStorage.getItem(`kq_history_${s.email}`);
        if (hist) setSessions(JSON.parse(hist));
        
        const lib = localStorage.getItem(`kq_library_${s.email}`);
        if (lib) setLibraryItems(JSON.parse(lib));

        if (s.role === 'admin') {
          setView('admin');
          fetchAdminData();
        } else {
          setView('dash');
        }
        
        updateLastActive(s.email);
      }
      const pref = localStorage.getItem('kq_device_pref');
      if (pref) setDeviceType(pref as 'pc' | 'mobile'); else setShowOnboarding(true);
      
      getLocalWeather().then(setWeather);
      refreshNews();
      getCommunityMessages().then(setCommunityMsgs);
      getSystemConfig().then(cfg => {
        setMaintenance(cfg.maintenance);
        setAdminConfig(cfg);
        setAnnouncement(cfg.announcement || null);
      });
    };
    init();
  }, [user?.email]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, activeSessionId]);

  useEffect(() => {
    if (liveTranscriptRef.current) {
      liveTranscriptRef.current.scrollTop = liveTranscriptRef.current.scrollHeight;
    }
  }, [liveTranscript]);

  useEffect(() => {
    commEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [communityMsgs]);

  const fetchAdminData = async () => {
    setIsAdminLoading(true);
    try {
      const [u, l, cfg] = await Promise.all([getAllUsers(), getSystemLogs(), getSystemConfig()]);
      setAdminUsers(u);
      setAdminLogs(l);
      setAdminConfig(cfg);
    } finally { setIsAdminLoading(false); }
  };

  // --- Core Handlers ---
  const handleSend = async (txt: string = input, specialType?: string) => {
    if (!txt.trim() || isLoading) return;
    if (user?.role === 'guest' && (activeSession?.messages.length || 0) >= 10) {
      alert("Khách chỉ được dùng tối đa 10 tin nhắn. Vui lòng đăng ký!");
      return;
    }

    let currentSId = activeSessionId;
    if (!currentSId || view !== 'chat') {
      const newId = Date.now().toString();
      const newS: ChatSession = { id: newId, title: txt.slice(0, 30), messages: [], timestamp: Date.now(), personaId: selectedPersonaId };
      setSessions(prev => [newS, ...prev]);
      setActiveSessionId(newId);
      currentSId = newId;
      setView('chat');
    }

    const userM: Message = { id: Date.now().toString(), role: 'user', text: txt, timestamp: Date.now() };
    setSessions(prev => prev.map(s => s.id === currentSId ? { ...s, messages: [...s.messages, userM] } : s));
    setInput('');
    setIsLoading(true);

    try {
      let result = { text: "", imageData: "" };
      const context = sessions.find(s => s.id === currentSId)?.messages || [];
      const promptContext = [...context, userM];

      const customInstruction = `${activePersona.systemInstruction} ${DEFAULT_SYSTEM_INSTRUCTION}`;
      
      let searchPrompt = txt;
      if (specialType === 'geo') {
        searchPrompt = `Tìm kiếm thông tin địa lý, vị trí và những điều lí thú về: ${txt} tại Việt Nam. Hãy cung cấp dữ liệu chính xác kèm theo các sự thật thú vị ít người biết.`;
      }

      const useSearch = specialType === 'search' || specialType === 'geo' || txt.toLowerCase().includes('tìm google') || txt.toLowerCase().includes('là gì');
      
      if (specialType === 'image') {
        result.imageData = await generateImage(txt);
        result.text = "Em đã hoàn thành vẽ hình minh họa cho Thầy Cô!";
      } else if (specialType === 'video') {
        const vidUrl = await generateVideo(txt);
        result.text = vidUrl ? `Em đã tạo video cho Thầy Cô: [Xem video](${vidUrl})` : "Hiện em chưa thể tạo video, Thầy Cô thử lại sau nhé.";
      } else {
        const res = await generateResponse(promptContext, customInstruction + (specialType === 'geo' ? " Bạn là chuyên gia địa lý Việt Nam." : ""), 'gemini-3-flash-preview', useSearch);
        result.text = res.text;
      }

      const modelM: Message = { id: (Date.now() + 1).toString(), role: 'model', text: result.text, timestamp: Date.now(), imageData: result.imageData };
      setSessions(prev => {
        const final = prev.map(s => s.id === currentSId ? { ...s, messages: [...s.messages, modelM] } : s);
        if (user?.email && !isAnonymousMode) {
          localStorage.setItem(`kq_history_${user.email}`, JSON.stringify(final));
        }
        return final;
      });
      if (user?.email) logActivity({ email: isAnonymousMode ? "anonymous@kqai.io" : user.email, action: `Sử dụng AI (${specialType || 'Chat'})`, details: txt.slice(0, 50), type: 'info' });
    } catch (e) { alert("AI bận, thử lại sau!"); } finally { setIsLoading(false); }
  };

  const handlePostCommunity = async () => {
    if (!commInput.trim() || !user) return;
    const msg: CommunityMessage = {
      id: Math.random().toString(36).substring(7),
      userEmail: isAnonymousMode ? "anonymous@kqai.io" : user.email, 
      userName: isAnonymousMode ? 'Người dùng ẩn danh' : (user.name || 'Thầy Cô'), 
      userAvatar: isAnonymousMode ? '👤' : (user.avatar || '👤'),
      text: commInput, timestamp: Date.now()
    };
    setCommunityMsgs(prev => [...prev, msg]);
    setCommInput('');
    await postCommunityMessage(msg);
  };

  const handleToggleAnonymous = () => {
    const nextVal = !isAnonymousMode;
    if (nextVal) {
      if (confirm("Thầy Cô muốn chuyển sang Chế độ ẩn danh? Lịch sử chat trong chế độ này sẽ KHÔNG được lưu lại khi thầy cô đóng trình duyệt.")) {
        setIsAnonymousMode(true);
        const newId = Date.now().toString();
        const newS: ChatSession = { id: newId, title: "Hội thoại ẩn danh", messages: [], timestamp: Date.now(), personaId: selectedPersonaId };
        setSessions(prev => [newS, ...prev]);
        setActiveSessionId(newId);
        setView('chat');
      }
    } else {
      setIsAnonymousMode(false);
    }
  };

  const handleToggleLive = async () => {
    if (sessionInstance) {
      stopLiveSession();
      setSessionInstance(null);
      setIsAiSpeaking(false);
      setLiveTranscript([]);
    } else {
      setIsLiveConnecting(true);
      const s = await startLiveSession(
        setIsAiSpeaking, 
        (err) => { alert(err); setIsLiveConnecting(false); },
        (t) => {
          setLiveTranscript(prev => {
            const last = prev[prev.length - 1];
            if (last && last.role === t.role && !last.id.includes('final')) {
              const updated = [...prev];
              updated[updated.length - 1] = { ...t, id: t.role + Date.now() };
              return updated;
            }
            return [...prev, { ...t, id: t.role + (t.isFinal ? 'final' : '') + Date.now() }].slice(-15);
          });
        }
      );
      if (s) setSessionInstance(s);
      setIsLiveConnecting(false);
    }
  };

  const handleToolAction = async () => {
    if (!toolInput.trim() || toolLoading) return;
    setToolLoading(true);
    setDictionaryResult(null);
    setWikiResult(null);
    setWeatherResult(null);

    try {
      if (selectedTool.id === 'dictionary') {
        const res = await getOxfordDefinition(toolInput);
        setDictionaryResult(res);
      } else if (selectedTool.id === 'wiki') {
        const res = await searchWikipedia(toolInput);
        setWikiResult(res);
      } else if (selectedTool.id === 'weather') {
        const res = await fetchWeatherData(toolInput);
        setWeatherResult(res);
      } else {
        handleSend(toolInput, selectedTool.id);
        setIsToolboxOpen(false);
        setSelectedTool(null);
        setToolInput('');
      }
    } catch (e: any) {
      alert(e.message || "Đã có lỗi xảy ra. Thầy Cô vui lòng thử lại.");
    } finally {
      setToolLoading(false);
    }
  };

  const deleteLibraryItem = (id: string) => {
    if (!confirm("Thầy Cô muốn xóa mục này khỏi thư viện?")) return;
    const updated = libraryItems.filter(i => i.id !== id);
    setLibraryItems(updated);
    if (user?.email) localStorage.setItem(`kq_library_${user.email}`, JSON.stringify(updated));
  };

  // --- Admin Handlers ---
  const handleToggleLockUser = async (email: string) => {
    await toggleUserLock(email);
    fetchAdminData();
    logActivity({ email: user?.email || 'admin', action: 'Lock/Unlock User', details: email, type: 'warning' });
  };

  const handleDeleteUserAccount = async (email: string) => {
    if (confirm(`Thầy Cô chắc chắn muốn xóa tài khoản ${email}?`)) {
      await deleteUser(email);
      fetchAdminData();
      logActivity({ email: user?.email || 'admin', action: 'Delete User', details: email, type: 'error' });
    }
  };

  const handleSaveConfig = async () => {
    setIsAdminLoading(true);
    try {
      await updateSystemConfig(adminConfig);
      alert("Đã cập nhật cấu hình hệ thống!");
      setMaintenance(adminConfig.maintenance);
      setAnnouncement(adminConfig.announcement || null);
      logActivity({ email: user?.email || 'admin', action: 'Update Config', details: 'System settings changed', type: 'success' });
    } finally {
      setIsAdminLoading(false);
    }
  };

  // --- Helpers for News Branding ---
  const getSourceBadgeColor = (source: string) => {
    const s = source.toLowerCase();
    if (s.includes('vnexpress')) return 'bg-red-50 text-red-600 border-red-100';
    if (s.includes('tuổi trẻ')) return 'bg-blue-50 text-blue-600 border-blue-100';
    if (s.includes('thanh niên')) return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    if (s.includes('tiền phong')) return 'bg-orange-50 text-orange-600 border-orange-100';
    return 'bg-slate-50 text-slate-600 border-slate-100';
  };

  // --- Maintenance UI ---
  if (maintenance && user?.role !== 'admin') {
    return (
      <div className="h-screen flex items-center justify-center bg-emerald-50 p-8 text-center">
        <div className="liquid-glass p-12 animate-bloom max-w-md">
           <ShieldAlert size={64} className="mx-auto text-amber-500 mb-6" />
           <h1 className="text-2xl font-black uppercase text-emerald-900 mb-4">Hệ thống Bảo trì</h1>
           <p className="text-sm font-medium text-emerald-700/60 leading-relaxed">KQ-AI đang được nâng cấp để phục vụ Thầy Cô tốt hơn. Vui lòng quay lại sau ít phút.</p>
        </div>
      </div>
    );
  }

  // --- Onboarding ---
  if (showOnboarding) {
    return (
      <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 backdrop-blur-3xl animate-fade-in p-4">
        <div className="liquid-glass p-10 max-w-2xl w-full text-center animate-bloom relative overflow-hidden border-4 border-white shadow-2xl">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl animate-pulse" />
          {onboardingStep === 0 && (
            <div className="space-y-8">
              <Sparkles size={80} className="mx-auto text-emerald-500 animate-float" />
              <h1 className="text-5xl font-black italic uppercase tracking-tighter text-emerald-950">KQ-AI PRO 2026</h1>
              <p className="text-sm font-black uppercase text-emerald-600 tracking-[0.5em]">Tương lai giáo dục Việt Nam</p>
              <div className="grid grid-cols-2 gap-6 mt-12">
                 <button onClick={() => { setDeviceType('pc'); localStorage.setItem('kq_device_pref', 'pc'); setOnboardingStep(1); }} className="p-10 glass-base rounded-[40px] border-4 border-white hover:bg-emerald-500 hover:text-white transition-all group shadow-xl">
                    <Laptop size={48} className="mx-auto mb-4 group-hover:scale-110 transition-transform" />
                    <span className="font-black uppercase text-[10px] tracking-widest">Máy tính / Laptop</span>
                 </button>
                 <button onClick={() => { setDeviceType('mobile'); localStorage.setItem('kq_device_pref', 'mobile'); setOnboardingStep(1); }} className="p-10 glass-base rounded-[40px] border-4 border-white hover:bg-emerald-500 hover:text-white transition-all group shadow-xl">
                    <Smartphone size={48} className="mx-auto mb-4 group-hover:scale-110 transition-transform" />
                    <span className="font-black uppercase text-[10px] tracking-widest">Điện thoại di động</span>
                 </button>
              </div>
            </div>
          )}
          {onboardingStep === 1 && (
            <div className="space-y-8 animate-bloom text-left">
              <h2 className="text-3xl font-black italic uppercase text-emerald-950 tracking-tighter">HDSD & Điều khoản</h2>
              <div className="bg-white/40 p-6 rounded-[30px] h-72 overflow-y-auto custom-scrollbar text-xs font-medium leading-relaxed space-y-4 border-2 border-white shadow-inner">
                 <p>1. 💬 **Chat AI:** Soạn giáo án, đề thi chuẩn BGD 2018 (3 phần trắc nghiệm + tự luận).</p>
                 <p>2. 🛠️ **Toolbox:** Tìm kiếm Google, Wikipedia, tạo Mindmap, giải toán, vẽ đồ thị.</p>
                 <p>3. 🌍 **Địa lý:** Khám phá Việt Nam và tìm kiếm địa điểm chính xác.</p>
                 <p>4. ☕ **Chill Mode:** Không gian tập trung làm việc với âm nhạc và video nhẹ nhàng.</p>
                 <p>5. 🚨 **Nội quy:** Không spam, chửi bới AI, không đăng nội dung nhạy cảm. Vi phạm sẽ bị cấm IP vĩnh viễn.</p>
              </div>
              <button onClick={() => { setShowOnboarding(false); if(!user) setView('chat'); }} className="w-full py-5 bg-emerald-600 text-white rounded-[25px] font-black uppercase text-[11px] tracking-[0.4em] shadow-2xl hover:bg-emerald-700 transition-all">Đồng ý & Bắt đầu</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!user) return <AuthScreen onLoginSuccess={setUser} />;

  return (
    <div className={`flex h-screen w-full overflow-hidden transition-all duration-300 ${darkMode ? 'dark bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      <BackgroundLiquid />
      
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 sidebar-glass transition-all transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 flex flex-col shadow-2xl`}>
        <div className="p-8 flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg"><Bot size={24}/></div>
          <span className="font-black italic text-xl tracking-tighter uppercase">KQ-AI <span className="text-emerald-500">PRO</span></span>
        </div>
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto custom-scrollbar pt-4">
          {[
            { id: 'dash', icon: <LayoutDashboard size={20}/>, label: 'Phòng tin' }, 
            { id: 'chat', icon: isAnonymousMode ? <Ghost size={20}/> : <MessageSquare size={20}/>, label: isAnonymousMode ? 'Chat Ẩn danh' : 'Chat AI' }, 
            { id: 'community', icon: <Users2 size={20}/>, label: 'Cộng đồng' },
            { id: 'library', icon: <Library size={20}/>, label: 'Thư viện' },
          ].map(i => (
            <button key={i.id} onClick={() => { setView(i.id as any); setIsSidebarOpen(false); }} className={`w-full p-4 rounded-2xl flex items-center gap-4 font-black text-[10px] uppercase tracking-widest transition-all ${view === i.id ? 'bg-emerald-500 text-white shadow-lg scale-[1.02]' : 'hover:bg-emerald-500/10 opacity-70'}`}>
              {i.icon} {i.label}
            </button>
          ))}
          {user.role === 'admin' && (
            <button onClick={() => { setView('admin'); fetchAdminData(); }} className={`w-full p-4 rounded-2xl flex items-center gap-4 font-black text-[10px] uppercase tracking-widest transition-all ${view === 'admin' ? 'bg-indigo-600 text-white shadow-lg scale-[1.02]' : 'bg-rose-50 text-rose-500 mt-6'}`}>
              <ShieldCheck size={20}/> QUẢN TRỊ
            </button>
          )}
        </nav>
        <div className="p-4">
          <button onClick={() => setIsSettingsOpen(true)} className={`w-full p-4 glass-base rounded-3xl flex items-center gap-4 border transition-all shadow-md ${isAnonymousMode ? 'bg-slate-800 border-slate-700' : 'border-white/40 hover:scale-[1.02]'}`}>
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-2xl">
              {isAnonymousMode ? <Ghost className="text-slate-600" /> : user.avatar}
            </div>
            <div className="flex-1 text-left">
              <div className="text-[10px] font-black truncate uppercase">{isAnonymousMode ? 'Ẩn danh' : user.name}</div>
              <div className="text-[8px] text-emerald-600 uppercase font-black tracking-widest">{isAnonymousMode ? 'Bảo mật' : 'Tài khoản'}</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        <header className="h-16 flex items-center justify-between px-8 glass-base border-b border-black/5 z-40 backdrop-blur-3xl">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-600"><Menu size={24}/></button>
            <h2 className="text-sm font-black italic uppercase tracking-widest dark:text-emerald-50">
              {isAnonymousMode ? <span className="flex items-center gap-2 text-rose-500"><Ghost size={18}/> CHẾ ĐỘ ẨN DANH</span> : 'STUDIO GIÁO DỤC PRO'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
             <button onClick={() => setDarkMode(!darkMode)} title="Chế độ tối" className="p-3 glass-base rounded-2xl text-emerald-600 hover:scale-110 active:scale-90 transition-all shadow-sm">{darkMode ? <Sun size={20}/> : <Moon size={20}/>}</button>
             <button onClick={() => setIsToolboxOpen(true)} title="Hộp công cụ" className="p-3 glass-base rounded-2xl text-emerald-600 hover:scale-110 active:scale-90 transition-all shadow-sm"><Grid size={20}/></button>
             <button onClick={() => setIsLiveActive(true)} className="p-3 bg-rose-500 text-white rounded-2xl hover:scale-110 shadow-lg active:scale-90 flex items-center gap-2 px-5 animate-pulse-soft">
               <Radio size={18} />
               <span className="text-[10px] font-black uppercase">Live Mode</span>
             </button>
          </div>
        </header>

        {/* Global System Announcement */}
        {announcement && (
          <div className={`px-8 py-2 text-center text-[10px] font-black uppercase tracking-widest animate-fade-in ${
            announcement.level === 'red' ? 'bg-rose-500 text-white' : 
            announcement.level === 'yellow' ? 'bg-amber-500 text-white' : 
            'bg-emerald-500 text-white'
          }`}>
            {announcement.text}
          </div>
        )}

        <div className="flex-1 overflow-hidden relative">
          {/* Dashboard View */}
          {view === 'dash' && (
             <div className="h-full overflow-y-auto p-8 space-y-10 max-w-6xl mx-auto animate-fade-in custom-scrollbar">
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="lg:col-span-2 p-12 liquid-glass rounded-[50px] group relative overflow-hidden glass-shine border-4 border-white shadow-2xl">
                   <h3 className="text-4xl font-black italic tracking-tighter text-emerald-950 dark:text-emerald-50 leading-tight">Chào mừng Thầy Cô đã đến với KQ-AI Pro!</h3>
                   <p className="text-xs font-black text-emerald-600 mt-4 uppercase tracking-[0.4em]">Siêu trợ lý đồng hành cùng giáo dục tương lai</p>
                   <div className="mt-10 flex gap-4">
                      <button onClick={() => setView('chat')} className="px-8 py-3 bg-emerald-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all">Chat ngay</button>
                      <button onClick={handleChillMode} className="px-8 py-3 glass-base text-emerald-600 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-md hover:scale-105 transition-all">KQ-Chill Mode</button>
                   </div>
                 </div>
                 <div className="p-10 glass-base rounded-[40px] border-4 border-white shadow-2xl flex flex-col justify-center text-left">
                    <ReactMarkdown>{weather || "Đang tải thời tiết địa phương..."}</ReactMarkdown>
                 </div>
               </div>

               <div className="space-y-6 pb-20">
                 <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black uppercase flex items-center gap-3 italic tracking-widest dark:text-emerald-50">
                      <Newspaper className="text-emerald-500" size={24}/> ĐIỂM TIN GIÁO DỤC NỔI BẬT
                    </h4>
                    <button onClick={refreshNews} disabled={isNewsLoading} className="p-3 glass-base rounded-2xl hover:bg-emerald-50 transition-all active:scale-90">
                      <RefreshCw size={20} className={isNewsLoading ? "animate-spin text-emerald-500" : "text-slate-400"} />
                    </button>
                 </div>

                 {isNewsLoading && news.length === 0 ? (
                   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                      {[1,2,3].map(i => <div key={i} className="h-72 bg-slate-100 dark:bg-slate-900 rounded-[30px]" />)}
                   </div>
                 ) : (
                   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                     {news.map((n, i) => (
                       <div key={i} className="glass-base rounded-[35px] overflow-hidden border-4 border-white dark:border-white/5 shadow-2xl hover:scale-[1.03] transition-all cursor-pointer group relative flex flex-col h-full stagger-entry">
                         <div className="h-44 bg-slate-200 overflow-hidden relative">
                           <img src={n.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={n.title} />
                           <div className="absolute top-4 left-4">
                             <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase border-2 shadow-lg backdrop-blur-md ${getSourceBadgeColor(n.source)}`}>
                               {n.source}
                             </span>
                           </div>
                         </div>
                         <div className="p-6 text-left flex flex-col flex-1">
                            <h5 className="font-black text-sm mb-3 line-clamp-2 uppercase italic leading-tight dark:text-emerald-50 group-hover:text-emerald-600 transition-colors">{n.title}</h5>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-6 line-clamp-3 leading-relaxed">{n.summary}</p>
                            <div className="mt-auto flex items-center justify-between pt-4 border-t border-black/5 dark:border-white/5">
                               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{n.time}</span>
                               <span className="text-[9px] text-emerald-600 font-black uppercase tracking-widest flex items-center gap-1">Chi tiết <ArrowRight size={10}/></span>
                            </div>
                         </div>
                       </div>
                     ))}
                   </div>
                 )}
               </div>
             </div>
          )}

          {/* Chat View */}
          {view === 'chat' && (
            <div className="h-full flex flex-col max-w-5xl mx-auto w-full animate-fade-in relative px-8">
              {isAnonymousMode && (
                <div className="mt-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 animate-spring-slide">
                  <div className="p-2 bg-rose-500 text-white rounded-lg"><Ghost size={16}/></div>
                  <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">Bạn đang ở Chế độ ẩn danh. Lịch sử này sẽ không được lưu.</p>
                </div>
              )}
              <div className="flex-1 overflow-y-auto p-6 space-y-10 custom-scrollbar pt-10">
                {activeSession?.messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center opacity-30 space-y-8">
                    <Bot size={100} className="text-emerald-500 animate-float" />
                    <p className="text-sm font-black uppercase tracking-[0.5em]">Tư duy sáng tạo - Khởi tạo tri thức</p>
                    <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                      {QUICK_TEMPLATES.map(t => (
                        <button key={t.id} onClick={() => handleSend(t.text)} className="p-6 glass-base rounded-[35px] text-[11px] font-black uppercase hover:bg-emerald-500 hover:text-white text-left border-2 border-white shadow-lg transition-all hover:-translate-y-1">
                          <span className="text-emerald-500 block mb-2">0{t.id}</span> {t.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {activeSession?.messages.map((m) => (
                  <div key={m.id} className={`flex gap-6 ${m.role === 'user' ? 'flex-row-reverse' : ''} stagger-entry items-start`}>
                    <div className="w-12 h-12 rounded-2xl shadow-xl border-2 border-white bg-white flex items-center justify-center text-3xl shrink-0">
                      {m.role === 'user' ? (isAnonymousMode ? '👤' : user?.avatar) : '🤖'}
                    </div>
                    <div className={`p-8 rounded-[40px] max-w-[80%] shadow-2xl border-4 border-white dark:border-white/5 ${m.role === 'user' ? 'bg-emerald-600 text-white rounded-tr-none' : 'liquid-glass text-slate-800 dark:text-slate-100 rounded-tl-none relative text-left'}`}>
                      {m.role === 'model' && (
                        <div className="absolute top-4 right-8 flex gap-2">
                           <button onClick={() => speakText(m.text, selectedVoiceId)} className="p-2 glass-base rounded-full text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"><Volume2 size={18}/></button>
                           <button onClick={() => { navigator.clipboard.writeText(m.text); }} className="p-2 glass-base rounded-full text-slate-400 hover:text-emerald-500 transition-all"><Copy size={18}/></button>
                        </div>
                      )}
                      {m.imageData && <img src={m.imageData} className="w-full rounded-[30px] mb-8 shadow-2xl border-4 border-white" />}
                      <div className="prose prose-sm md:prose-base dark:prose-invert font-medium tracking-tight leading-relaxed"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{m.text}</ReactMarkdown></div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} className="h-10"/>
              </div>
              <footer className="p-10">
                <div className="max-w-4xl mx-auto flex flex-col gap-4">
                  <div className="flex items-center bg-white dark:bg-slate-900 rounded-[40px] px-10 py-4 shadow-2xl border-4 border-emerald-500/10 focus-within:border-emerald-500 transition-all">
                    <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&(e.preventDefault(),handleSend())} className="flex-1 bg-transparent border-none outline-none resize-none max-h-40 py-2 text-lg font-bold placeholder:text-slate-200 tracking-tight dark:text-emerald-50" placeholder="Thầy Cô cần hỗ trợ gì ạ?" rows={1}/>
                    <button onClick={() => handleSend()} className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${input.trim() ? 'bg-emerald-600 text-white shadow-2xl scale-110 active:scale-95' : 'bg-slate-50 text-slate-200'}`}>{isLoading ? <Loader2 className="animate-spin" size={28}/> : <Send size={28}/>}</button>
                  </div>
                  <p className="text-[11px] font-black uppercase text-slate-400 tracking-[0.4em] text-center">KQ-Ai có thể mắc lỗi. Hãy kiểm tra kĩ trước khi sử dụng</p>
                </div>
              </footer>
            </div>
          )}

          {/* Community View */}
          {view === 'community' && (
             <div className="h-full flex flex-col max-w-5xl mx-auto w-full animate-fade-in p-8 overflow-hidden">
               <div className="flex items-center gap-4 mb-8 stagger-entry">
                  <div className="p-4 bg-emerald-500 text-white rounded-2xl shadow-lg"><Users size={28}/></div>
                  <div className="text-left">
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter dark:text-white">Cộng đồng Nhà giáo</h3>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Nơi chia sẻ tâm huyết và kinh nghiệm</p>
                  </div>
               </div>
               <div className="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-4 pb-10">
                 {communityMsgs.length === 0 && (
                   <div className="h-full flex flex-col items-center justify-center opacity-20 space-y-4">
                      <MessageSquare size={80} />
                      <p className="font-black uppercase tracking-widest text-sm">Chưa có chia sẻ nào...</p>
                   </div>
                 )}
                 {communityMsgs.map((m) => (
                   <div key={m.id} className="flex gap-6 items-start text-left stagger-entry">
                     <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-4xl shadow-2xl border-2 border-white shrink-0">{m.userAvatar}</div>
                     <div className="flex-1 min-w-0">
                       <div className="flex items-center gap-4 mb-3 px-1">
                          <span className={`font-black text-[12px] uppercase tracking-widest flex items-center gap-2 ${m.userEmail.includes('admin') ? 'text-amber-600' : 'text-slate-600 dark:text-emerald-50'}`}>
                            {m.userEmail.includes('admin') && <Crown size={18} className="fill-amber-600"/>}
                            {m.userName}
                          </span>
                          <span className="text-[9px] font-bold text-slate-300 uppercase">{new Date(m.timestamp).toLocaleString('vi-VN')}</span>
                       </div>
                       <div className="p-6 glass-base rounded-[35px] rounded-tl-none border-2 border-white shadow-xl text-[14px] font-medium text-slate-700 dark:text-slate-200 break-words leading-relaxed">
                         {m.text}
                       </div>
                     </div>
                   </div>
                 ))}
                 <div ref={commEndRef} />
               </div>
               <footer className="mt-6 glass-base p-8 rounded-[50px] shadow-2xl border-4 border-white backdrop-blur-3xl stagger-entry">
                  <div className="flex gap-5">
                     <input value={commInput} onChange={e=>setCommInput(e.target.value)} onKeyDown={e=>e.key==='Enter' && handlePostCommunity()} className="flex-1 bg-white/50 dark:bg-slate-900/50 px-10 py-5 rounded-[40px] border border-white shadow-inner font-bold text-lg outline-none dark:text-white placeholder:text-slate-200" placeholder="Thầy Cô muốn chia sẻ điều gì?"/>
                     <button onClick={handlePostCommunity} className="w-16 h-16 bg-emerald-600 text-white flex items-center justify-center rounded-[30px] shadow-2xl hover:bg-emerald-700 active:scale-90 transition-all"><Send size={28}/></button>
                  </div>
               </footer>
             </div>
          )}

          {/* Library View */}
          {view === 'library' && (
             <div className="h-full overflow-y-auto p-8 space-y-10 max-w-6xl mx-auto animate-fade-in custom-scrollbar">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-10 stagger-entry">
                  <div className="flex items-center gap-6">
                    <div className="p-5 bg-blue-600 text-white rounded-[32px] shadow-2xl shadow-blue-500/20"><Library size={36}/></div>
                    <div className="text-left">
                      <h3 className="text-4xl font-black italic tracking-tighter text-slate-950 dark:text-white uppercase leading-none">Thư viện của tôi</h3>
                      <p className="text-[11px] font-black text-blue-600 uppercase tracking-[0.4em] mt-3">Kho lưu trữ tài liệu sư phạm cá nhân</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-white/60 dark:bg-slate-900/60 p-1.5 rounded-[25px] border-4 border-white dark:border-white/5 shadow-xl">
                    <button className="px-6 py-2.5 bg-blue-600 text-white rounded-[20px] font-black uppercase text-[10px] tracking-widest flex items-center gap-2 shadow-lg"><Filter size={14}/> Tất cả</button>
                    <button className="px-6 py-2.5 text-slate-400 hover:text-blue-500 font-black uppercase text-[10px] tracking-widest flex items-center gap-2 transition-all"><FileText size={14}/> Giáo án</button>
                    <button className="px-6 py-2.5 text-slate-400 hover:text-blue-500 font-black uppercase text-[10px] tracking-widest flex items-center gap-2 transition-all"><ListChecks size={14}/> Đề thi</button>
                  </div>
                </div>

                {libraryItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-32 opacity-20 space-y-8 stagger-entry">
                     <FolderOpen size={120} className="text-blue-500 animate-float" />
                     <div className="text-center">
                        <p className="text-xl font-black uppercase tracking-[0.3em]">Thư viện hiện đang trống</p>
                        <p className="text-sm font-bold mt-2">Thầy Cô có thể lưu lại các nội dung từ mục Chat AI.</p>
                     </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-20">
                    {libraryItems.map((item) => (
                      <div key={item.id} className="p-8 glass-base rounded-[40px] border-4 border-white dark:border-white/5 shadow-2xl relative group hover:translate-y-[-5px] transition-all text-left flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                           <div className={`p-4 rounded-2xl shadow-inner ${
                             item.type === 'exam' ? 'bg-amber-50 text-amber-600' : 
                             item.type === 'lesson' ? 'bg-emerald-50 text-emerald-600' : 
                             'bg-blue-50 text-blue-600'
                           }`}>
                             {item.type === 'exam' ? <ListChecks size={32}/> : item.type === 'lesson' ? <FileText size={32}/> : <Files size={32}/>}
                           </div>
                           <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => deleteLibraryItem(item.id)} className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-md"><Trash2 size={18}/></button>
                           </div>
                        </div>
                        <h5 className="text-lg font-black uppercase italic dark:text-white leading-tight mb-4 line-clamp-2">{item.name}</h5>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">{new Date(item.timestamp).toLocaleDateString('vi-VN')}</p>
                        <div className="mt-auto flex gap-3">
                           <button className="flex-1 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-blue-600 hover:text-white transition-all shadow-md"><Eye size={16}/> Xem nhanh</button>
                           <button className="w-12 h-12 glass-base rounded-2xl flex items-center justify-center text-slate-400 hover:text-blue-500 transition-all border border-black/5"><Download size={20}/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
             </div>
          )}

          {/* Fully Restored Admin View 3.0 */}
          {view === 'admin' && (
            <div className="h-full overflow-hidden flex flex-col animate-fade-in p-6 bg-slate-50 dark:bg-slate-950">
               {/* Enhanced Admin Header */}
               <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-8">
                  <div className="flex items-center gap-6 stagger-entry">
                    <div className="p-5 bg-indigo-600 text-white rounded-[32px] shadow-2xl shadow-indigo-500/20 animate-float"><ShieldCheck size={44}/></div>
                    <div className="text-left">
                      <h3 className="text-4xl font-black italic tracking-tighter text-slate-950 dark:text-white uppercase leading-none">Admin Control 3.0</h3>
                      <p className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.4em] mt-3">Quản trị toàn diện hệ sinh thái KQ-AI</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5 bg-white/60 dark:bg-slate-900/60 p-1.5 rounded-[30px] border-4 border-white dark:border-white/5 shadow-2xl backdrop-blur-xl stagger-entry">
                     {[
                        { id: 'overview', icon: <PieChartIcon size={16}/>, label: 'Analytics' },
                        { id: 'users', icon: <Users size={16}/>, label: 'Teachers' },
                        { id: 'logs', icon: <Activity size={16}/>, label: 'Logs' },
                        { id: 'config', icon: <Settings size={16}/>, label: 'Config' }
                     ].map((t) => (
                        <button 
                          key={t.id} 
                          onClick={() => setAdminTab(t.id as any)} 
                          className={`px-5 py-2.5 rounded-[22px] font-black uppercase text-[10px] tracking-widest flex items-center gap-2.5 transition-all ${adminTab === t.id ? 'bg-indigo-600 text-white shadow-xl scale-105' : 'text-slate-400 hover:bg-white dark:hover:bg-slate-800'}`}
                        >
                          {t.icon} {t.label}
                        </button>
                     ))}
                  </div>
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar pb-10 space-y-8 px-2">
                  {isAdminLoading && (
                    <div className="h-64 flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600" size={48}/></div>
                  )}

                  {!isAdminLoading && adminTab === 'overview' && (
                    <div className="animate-bloom space-y-8">
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                          {[
                            { label: 'ACTIVE USERS', value: adminUsers.filter(u => Date.now() - (u.lastActive || 0) < 86400000).length, sub: `Of ${adminUsers.length} total`, icon: <Users2 size={24}/>, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                            { label: 'CHAT SESSIONS', value: adminUsers.reduce((acc, u) => acc + (u.visits || 0), 0), sub: 'Total interactions', icon: <MessageSquare size={24}/>, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
                            { label: 'API STATUS', value: 'HEALTHY', sub: 'Latency: 118ms', icon: <ActivityIcon size={24}/>, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                            { label: 'SYSTEM LOAD', value: '14%', sub: 'Resources: Optimized', icon: <HardDrive size={24}/>, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' }
                          ].map((s, i) => (
                            <div key={i} className="p-8 glass-base rounded-[40px] border-4 border-white dark:border-white/5 shadow-2xl text-left relative overflow-hidden group hover:translate-y-[-4px] transition-all">
                               <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                                  {React.cloneElement(s.icon as React.ReactElement<any>, { size: 100 })}
                               </div>
                               <div className={`w-14 h-14 ${s.bg} ${s.color} rounded-2xl flex items-center justify-center mb-6 shadow-inner`}>{s.icon}</div>
                               <div className="text-4xl font-black italic tracking-tighter dark:text-white uppercase">{s.value}</div>
                               <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest mt-2">{s.label}</div>
                               <div className="text-[9px] font-bold text-slate-400/60 mt-1 uppercase tracking-widest">{s.sub}</div>
                            </div>
                          ))}
                       </div>
                       
                       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                          <div className="lg:col-span-2 p-10 glass-base rounded-[50px] border-4 border-white dark:border-white/5 shadow-2xl min-h-[400px]">
                             <div className="flex items-center justify-between mb-10">
                                <h4 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-3"><ChartIcon size={20} className="text-indigo-600"/> ACCESS TRENDS (WEEKLY)</h4>
                             </div>
                             <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                   <AreaChart data={[
                                      { name: 'Mon', val: 2400 }, { name: 'Tue', val: 3200 }, { name: 'Wed', val: 2800 },
                                      { name: 'Thu', val: 4100 }, { name: 'Fri', val: 3900 }, { name: 'Sat', val: 5800 },
                                      { name: 'Sun', val: 6200 }
                                   ]}>
                                      <defs>
                                        <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                        </linearGradient>
                                      </defs>
                                      <XAxis dataKey="name" fontSize={10} fontWeight="bold" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                                      <YAxis hide />
                                      <Tooltip 
                                        contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                      />
                                      <Area type="monotone" dataKey="val" stroke="#4f46e5" fillOpacity={1} fill="url(#colorVal)" strokeWidth={5} animationDuration={2000} />
                                   </AreaChart>
                                </ResponsiveContainer>
                             </div>
                          </div>
                          
                          <div className="p-10 glass-base rounded-[50px] border-4 border-white dark:border-white/5 shadow-2xl min-h-[400px]">
                             <h4 className="text-xs font-black uppercase tracking-[0.2em] mb-10 flex items-center gap-3"><PieChartIcon size={20} className="text-amber-500"/> FEATURE ADOPTION</h4>
                             <div className="h-[250px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                   <PieChart>
                                      <Pie
                                        data={[
                                          { name: 'AI Chat', value: 45 },
                                          { name: 'Geo Explorer', value: 20 },
                                          { name: 'Lesson Planning', value: 25 },
                                          { name: 'Other Tools', value: 10 }
                                        ]}
                                        cx="50%" cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={8}
                                        dataKey="value"
                                      >
                                        <Cell fill="#6366f1" />
                                        <Cell fill="#f59e0b" />
                                        <Cell fill="#10b981" />
                                        <Cell fill="#94a3b8" />
                                      </Pie>
                                      <Tooltip />
                                   </PieChart>
                                </ResponsiveContainer>
                             </div>
                             <div className="grid grid-cols-2 gap-4 mt-6">
                                {[
                                  { label: 'Chat', color: 'bg-indigo-500' },
                                  { label: 'Geo', color: 'bg-amber-500' },
                                  { label: 'Lesson', color: 'bg-emerald-500' },
                                  { label: 'Tools', color: 'bg-slate-400' }
                                ].map((l, i) => (
                                  <div key={i} className="flex items-center gap-2">
                                     <div className={`w-2 h-2 rounded-full ${l.color}`} />
                                     <span className="text-[9px] font-black uppercase text-slate-400">{l.label}</span>
                                  </div>
                                ))}
                             </div>
                          </div>
                       </div>
                    </div>
                  )}

                  {!isAdminLoading && adminTab === 'users' && (
                    <div className="animate-bloom space-y-6">
                       <div className="glass-base rounded-[40px] border-4 border-white dark:border-white/5 shadow-2xl overflow-hidden">
                          <table className="w-full text-left border-collapse">
                             <thead>
                                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-black/5">
                                   <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Teacher Info</th>
                                   <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                                   <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Analytics</th>
                                   <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                                </tr>
                             </thead>
                             <tbody>
                                {adminUsers.map(u => (
                                  <tr key={u.email} className="border-b border-black/5 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                                     <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                           <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-black/5">{u.avatar}</div>
                                           <div>
                                              <div className="text-sm font-black dark:text-white uppercase italic">{u.name}</div>
                                              <div className="text-[10px] text-slate-400 font-bold tracking-tight">{u.email}</div>
                                           </div>
                                        </div>
                                     </td>
                                     <td className="px-8 py-6">
                                        {u.isLocked ? (
                                          <span className="px-4 py-1.5 bg-rose-50 text-rose-500 rounded-full text-[9px] font-black uppercase border border-rose-100">Bị khóa</span>
                                        ) : (
                                          <span className="px-4 py-1.5 bg-emerald-50 text-emerald-500 rounded-full text-[9px] font-black uppercase border border-emerald-100">Hoạt động</span>
                                        )}
                                        <div className="text-[8px] text-slate-300 font-bold mt-2 uppercase">GIA NHẬP: {new Date(u.joined).toLocaleDateString()}</div>
                                     </td>
                                     <td className="px-8 py-6">
                                        <div className="flex flex-col gap-1">
                                           <div className="text-[10px] font-black text-slate-500">Lượt truy cập: {u.visits}</div>
                                           <div className="text-[10px] font-black text-slate-500">Cảnh báo: {u.warningCount}</div>
                                        </div>
                                     </td>
                                     <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end gap-2">
                                           <button onClick={() => handleToggleLockUser(u.email)} className={`p-3 rounded-xl transition-all shadow-md ${u.isLocked ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white' : 'bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white'}`}>
                                              {u.isLocked ? <Unlock size={18}/> : <Lock size={18}/>}
                                           </button>
                                           <button onClick={() => handleDeleteUserAccount(u.email)} className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-md">
                                              <Trash2 size={18}/>
                                           </button>
                                        </div>
                                     </td>
                                  </tr>
                                ))}
                             </tbody>
                          </table>
                       </div>
                    </div>
                  )}

                  {!isAdminLoading && adminTab === 'logs' && (
                    <div className="animate-bloom space-y-4">
                       {adminLogs.map(l => (
                         <div key={l.id} className="p-6 glass-base rounded-[30px] border-2 border-white dark:border-white/5 flex items-center justify-between shadow-xl">
                            <div className="flex items-center gap-5">
                               <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
                                 l.type === 'info' ? 'bg-blue-500' : 
                                 l.type === 'warning' ? 'bg-amber-500' : 
                                 l.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'
                               }`}>
                                  {l.type === 'info' ? <Info size={20}/> : <AlertCircle size={20}/>}
                               </div>
                               <div>
                                  <div className="text-[10px] font-black uppercase text-slate-400 mb-1">{new Date(l.timestamp).toLocaleString()} • {l.email}</div>
                                  <div className="text-sm font-bold text-slate-700 dark:text-emerald-50">{l.action}: <span className="font-medium text-slate-400">{l.details}</span></div>
                               </div>
                            </div>
                            <span className={`text-[8px] font-black uppercase px-3 py-1 rounded-lg ${
                              l.type === 'error' ? 'bg-rose-50 text-rose-500' : 'bg-slate-50 text-slate-400'
                            }`}>{l.type}</span>
                         </div>
                       ))}
                    </div>
                  )}

                  {!isAdminLoading && adminTab === 'config' && (
                    <div className="animate-bloom max-w-2xl mx-auto space-y-10 py-10">
                       <div className="p-10 glass-base rounded-[50px] border-4 border-white dark:border-white/5 shadow-2xl space-y-10">
                          <div className="flex items-center justify-between">
                             <div>
                                <h5 className="text-lg font-black uppercase italic dark:text-white">Chế độ Bảo trì</h5>
                                <p className="text-[10px] font-bold text-slate-400 mt-1">Khi bật, chỉ admin mới có thể truy cập hệ thống.</p>
                             </div>
                             <button 
                               onClick={() => setAdminConfig(prev => ({...prev, maintenance: !prev.maintenance}))}
                               className={`w-16 h-8 rounded-full p-1 transition-all flex items-center ${adminConfig.maintenance ? 'bg-rose-500' : 'bg-slate-200'}`}
                             >
                                <div className={`w-6 h-6 bg-white rounded-full transition-all transform ${adminConfig.maintenance ? 'translate-x-8' : 'translate-x-0'} shadow-md`} />
                             </button>
                          </div>

                          <div className="space-y-6">
                             <h5 className="text-lg font-black uppercase italic dark:text-white">Thông báo Hệ thống</h5>
                             <div className="space-y-4">
                                <textarea 
                                  value={adminConfig.announcement?.text || ''} 
                                  onChange={e => setAdminConfig(prev => ({...prev, announcement: {...(prev.announcement || {text: '', level: 'green'}), text: e.target.value}}))}
                                  placeholder="Nội dung thông báo toàn cục..."
                                  className="w-full p-6 glass-base rounded-[30px] border-2 border-black/5 outline-none font-bold text-sm min-h-[120px] dark:text-white"
                                />
                                <div className="flex gap-4">
                                   {(['green', 'yellow', 'red'] as any[]).map(lvl => (
                                     <button 
                                       key={lvl}
                                       onClick={() => setAdminConfig(prev => ({...prev, announcement: {...(prev.announcement || {text: '', level: 'green'}), level: lvl}}))}
                                       className={`flex-1 py-3 rounded-2xl font-black uppercase text-[9px] border-4 transition-all ${
                                         adminConfig.announcement?.level === lvl ? 'border-indigo-500 shadow-xl scale-105' : 'border-transparent opacity-50'
                                       } ${lvl === 'green' ? 'bg-emerald-500 text-white' : lvl === 'yellow' ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'}`}
                                     >
                                        {lvl} Level
                                     </button>
                                   ))}
                                </div>
                             </div>
                          </div>

                          <button onClick={handleSaveConfig} className="w-full py-6 bg-indigo-600 text-white rounded-[35px] font-black uppercase tracking-[0.4em] text-[12px] shadow-2xl hover:bg-indigo-700 active:scale-95 transition-all">Lưu cấu hình</button>
                       </div>
                    </div>
                  )}
               </div>
            </div>
          )}
        </div>
      </main>

      {/* Toolbox Modal */}
      <Modal isOpen={isToolboxOpen} onClose={() => { setIsToolboxOpen(false); setSelectedTool(null); setToolInput(''); setDictionaryResult(null); setWikiResult(null); setWeatherResult(null); }} title="Studio Sư phạm Pro" maxWidth="max-w-6xl">
        {!selectedTool ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 p-6 animate-bloom">
            {[
              { id: 'lesson', name: 'Soạn giáo án', icon: 'FileText', placeholder: 'Tên bài giảng, khối lớp...' },
              { id: 'matrix', name: 'Soạn ma trận', icon: 'Table', placeholder: 'Nội dung ôn tập...' },
              { id: 'exam', name: 'Soạn đề thi', icon: 'ListChecks', placeholder: 'Chủ đề và thời gian thi...' },
              { id: 'dictionary', name: 'Từ điển Oxford', icon: 'Book', placeholder: 'Nhập từ tiếng Anh cần tra cứu...' },
              { id: 'wiki', name: 'Wikipedia', icon: 'SearchCode', placeholder: 'Nhập nội dung cần tra cứu Wikipedia...' },
              { id: 'weather', name: 'Dự báo Thời tiết', icon: 'CloudSun', placeholder: 'Nhập tên thành phố (Vd: Hà Nội, Hồ Chí Minh)...' },
              { id: 'geo', name: 'Địa lý Việt Nam', icon: 'Map', placeholder: 'Nhập địa danh hoặc chủ đề địa lý VN...' },
              { id: 'search', name: 'Tìm Google', icon: 'Search', placeholder: 'Thông tin cần tìm...' },
              { id: 'math', name: 'Giải Toán', icon: 'Calculator', placeholder: 'Nhập bài toán cần giải...' },
              { id: 'image', name: 'Vẽ ảnh AI', icon: 'Palette', placeholder: 'Mô tả hình ảnh...' },
              { id: 'chill', name: 'KQ-Chill', icon: 'Coffee', isSpecial: true, action: handleChillMode },
              { id: 'whiteboard', name: 'Bảng trắng', icon: 'PenTool', isSpecial: true, action: () => setSelectedTool({ id: 'whiteboard', name: 'Bảng trắng AI' }) },
              { id: 'timer', name: 'Hẹn giờ', icon: 'TimerIcon', isSpecial: true, action: () => setSelectedTool({ id: 'timer', name: 'Hẹn giờ Sư phạm' }) },
            ].map((t: any) => (
              <button key={t.id} onClick={() => { if(t.isSpecial) t.action(); else setSelectedTool(t); }} className="flex flex-col items-center p-12 rounded-[60px] glass-base border-2 border-white dark:border-white/5 shadow-2xl hover:scale-105 transition-all group relative overflow-hidden">
                <div className="absolute inset-0 bg-emerald-500 opacity-0 group-hover:opacity-5 transition-opacity" />
                <div className="mb-8 p-6 rounded-[35px] bg-emerald-50 dark:bg-emerald-950 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-inner">
                  <IconResolver name={t.icon} size={48} />
                </div>
                <span className="text-[13px] font-black uppercase tracking-widest text-center leading-tight dark:text-emerald-50">{t.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="p-6 space-y-10 animate-fade-in max-w-4xl mx-auto w-full">
            <div className="flex items-center gap-6 mb-10">
               <button onClick={() => { setSelectedTool(null); setToolInput(''); setDictionaryResult(null); setWikiResult(null); setWeatherResult(null); }} className="p-5 glass-base rounded-[25px] hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"><ChevronLeft size={28}/></button>
               <div className="text-4xl font-black italic uppercase tracking-tighter text-emerald-950 dark:text-emerald-50">{selectedTool.name}</div>
            </div>
            
            {selectedTool.id === 'whiteboard' ? <Whiteboard /> : 
             selectedTool.id === 'timer' ? <ClassroomTimer /> : (
              <div className="space-y-10 text-left">
                <div className="flex gap-4">
                  <input autoFocus value={toolInput} onChange={e => setToolInput(e.target.value)} onKeyDown={e=>e.key==='Enter' && handleToolAction()} placeholder={selectedTool.placeholder} className="flex-1 p-8 glass-base rounded-[35px] border-4 border-white dark:border-white/5 shadow-inner font-bold text-xl outline-none dark:text-emerald-50 focus:border-emerald-500 transition-all" />
                  <button onClick={handleToolAction} disabled={toolLoading} className="w-20 h-20 bg-emerald-600 text-white rounded-[30px] shadow-2xl flex items-center justify-center hover:bg-emerald-700 transition-all active:scale-90">
                    {toolLoading ? <Loader2 className="animate-spin" size={32} /> : <Search size={32} />}
                  </button>
                </div>

                {weatherResult && (
                  <div className="animate-bloom liquid-glass p-12 border-4 border-white dark:border-white/5 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-10 opacity-10">
                       <CloudSun size={200} className="text-amber-500" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-6 mb-10">
                        <img src={`https://openweathermap.org/img/wn/${weatherResult.icon}@4x.png`} className="w-32 h-32 drop-shadow-2xl" alt="weather-icon" />
                        <div>
                           <h4 className="text-6xl font-black italic uppercase tracking-tighter text-emerald-950 dark:text-white">{weatherResult.city}</h4>
                           <p className="text-xl font-black text-emerald-600 uppercase tracking-[0.3em] mt-2">{weatherResult.description}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                         <div className="p-8 bg-white/40 dark:bg-black/20 rounded-[40px] border-2 border-white dark:border-white/5 shadow-inner">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Nhiệt độ hiện tại</p>
                            <div className="text-7xl font-black italic tracking-tighter dark:text-white">{weatherResult.temp}°<span className="text-emerald-500">C</span></div>
                            <p className="text-[11px] font-bold text-slate-500 mt-2">Cảm giác như {weatherResult.feelsLike}°C</p>
                         </div>
                         <div className="p-8 bg-white/40 dark:bg-black/20 rounded-[40px] border-2 border-white dark:border-white/5 shadow-inner flex flex-col justify-center">
                            <div className="flex items-center gap-4 mb-4">
                               <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center"><Droplets size={24}/></div>
                               <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Độ ẩm</p>
                            </div>
                            <div className="text-5xl font-black italic dark:text-white">{weatherResult.humidity}<span className="text-blue-500">%</span></div>
                         </div>
                         <div className="p-8 bg-white/40 dark:bg-black/20 rounded-[40px] border-2 border-white dark:border-white/5 shadow-inner flex flex-col justify-center">
                            <div className="flex items-center gap-4 mb-4">
                               <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center"><Wind size={24}/></div>
                               <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tốc độ gió</p>
                            </div>
                            <div className="text-5xl font-black italic dark:text-white">{weatherResult.windSpeed}<span className="text-slate-400 text-2xl ml-2">m/s</span></div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {dictionaryResult && (
                  <div className="animate-bloom liquid-glass p-10 border-4 border-white dark:border-white/5 shadow-2xl space-y-6">
                    <div className="flex items-center justify-between border-b border-black/5 pb-6">
                      <div className="text-left">
                        <h4 className="text-5xl font-black italic uppercase tracking-tighter text-indigo-600 leading-none">{dictionaryResult.word}</h4>
                        <div className="flex items-center gap-4 mt-4">
                          <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full font-mono text-sm font-bold border border-indigo-100">{dictionaryResult.phonetic}</span>
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest italic">{dictionaryResult.partOfSpeech}</span>
                        </div>
                      </div>
                      <button onClick={() => speakText(dictionaryResult.word, 'Kore')} className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:scale-110 active:scale-90 transition-all">
                        <Volume2 size={32} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                      <div className="space-y-4">
                        <h6 className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><Book size={14}/> English Definition</h6>
                        <p className="text-lg font-medium text-slate-800 dark:text-slate-200 leading-relaxed italic">"{dictionaryResult.definition}"</p>
                        <h6 className="text-[10px] font-black uppercase text-emerald-600 tracking-widest flex items-center gap-2 mt-6"><LangIcon size={14}/> Nghĩa tiếng Việt</h6>
                        <p className="text-xl font-black text-emerald-950 dark:text-emerald-50 leading-tight">{dictionaryResult.vietnamese}</p>
                      </div>
                      <div className="space-y-4 bg-slate-50 dark:bg-black/20 p-6 rounded-[35px] border-2 border-white dark:border-white/5">
                        <h6 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Academic Example</h6>
                        <p className="text-sm font-bold text-slate-600 dark:text-slate-400 leading-relaxed">"{dictionaryResult.example}"</p>
                      </div>
                    </div>
                  </div>
                )}
                {wikiResult && (
                  <div className="animate-bloom liquid-glass p-10 border-4 border-white dark:border-white/5 shadow-2xl text-left">
                     <div className="prose prose-sm dark:prose-invert max-w-none font-medium leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{wikiResult}</ReactMarkdown>
                     </div>
                  </div>
                )}
                {!dictionaryResult && !wikiResult && !weatherResult && !['whiteboard', 'timer'].includes(selectedTool.id) && (
                  <div className="stagger-entry">
                    <textarea value={toolInput} onChange={e => setToolInput(e.target.value)} placeholder={selectedTool.placeholder} className="w-full p-10 glass-base rounded-[50px] border-4 border-white dark:border-white/5 shadow-inner font-bold text-xl outline-none min-h-[250px] dark:text-emerald-50 focus:border-emerald-500 transition-all leading-relaxed" />
                    <button onClick={handleToolAction} className="w-full py-7 mt-8 bg-emerald-600 text-white rounded-[35px] font-black uppercase tracking-[0.4em] text-[15px] shadow-2xl hover:bg-emerald-700 active:scale-95 transition-all">Triển khai Studio</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Settings Modal */}
      <Modal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} title="Hệ thống Điều hành Pro" maxWidth="max-w-3xl">
         <div className="space-y-10 text-left">
            <div className="flex items-center gap-10 p-12 glass-base rounded-[60px] border-4 border-white dark:border-white/5 shadow-2xl relative overflow-hidden group">
               <div className="text-7xl bg-white dark:bg-slate-800 rounded-[35px] p-5 shadow-inner animate-float">
                  {isAnonymousMode ? <Ghost size={64} className="text-slate-400" /> : user?.avatar}
               </div>
               <div className="relative z-10">
                  <div className="text-3xl font-black uppercase tracking-tighter dark:text-white leading-none">{isAnonymousMode ? 'Người dùng ẩn danh' : user?.name}</div>
                  <div className="text-[11px] font-bold text-slate-400 mt-4 tracking-widest">{isAnonymousMode ? 'Thông tin được bảo vệ' : user?.email}</div>
                  <div className="flex gap-3 mt-6">
                    <span className="px-5 py-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full text-[10px] font-black uppercase border-2 border-emerald-100 dark:border-emerald-900/50">Phiên bản 1.0.0</span>
                    <span className="px-5 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full text-[10px] font-black uppercase border-2 border-indigo-100 dark:border-indigo-900/50">{user?.role}</span>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
               <div className="space-y-4">
                  <h5 className="text-[12px] font-black uppercase tracking-[0.4em] text-emerald-600 flex items-center gap-3"><Brain size={20}/> Cá tính AI</h5>
                  <div className="grid grid-cols-1 gap-3">
                    {PERSONAS.map(p => (
                      <button key={p.id} onClick={() => setSelectedPersonaId(p.id)} className={`p-6 rounded-[30px] text-left transition-all border-4 flex items-center gap-5 ${selectedPersonaId === p.id ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-xl scale-105' : 'border-white dark:border-white/5 glass-base opacity-70 hover:opacity-100'}`}>
                        <span className="text-4xl">{p.icon}</span>
                        <div>
                          <div className="text-[12px] font-black uppercase dark:text-white leading-none">{p.name}</div>
                          <div className="text-[9px] font-bold text-slate-400 mt-2">{p.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
               </div>
               <div className="space-y-6">
                  <div className="space-y-4">
                    <h5 className="text-[12px] font-black uppercase tracking-[0.4em] text-rose-600 flex items-center gap-3"><ShieldCheck size={20}/> Bảo mật nâng cao</h5>
                    <div onClick={handleToggleAnonymous} className={`p-6 rounded-[30px] text-left cursor-pointer transition-all border-4 flex items-center justify-between ${isAnonymousMode ? 'border-rose-500 bg-rose-50 dark:bg-rose-900/20 shadow-xl' : 'border-white dark:border-white/5 glass-base opacity-70 hover:opacity-100'}`}>
                       <div className="flex items-center gap-4">
                          <Ghost size={32} className={isAnonymousMode ? 'text-rose-600' : 'text-slate-400'} />
                          <div>
                            <div className="text-[12px] font-black uppercase dark:text-white leading-none">Chế độ ẩn danh</div>
                            <div className="text-[9px] font-bold text-slate-400 mt-2">Không lưu lịch sử chat</div>
                          </div>
                       </div>
                       <div className={`w-12 h-6 rounded-full p-1 transition-all ${isAnonymousMode ? 'bg-rose-500' : 'bg-slate-200'}`}>
                          <div className={`w-4 h-4 bg-white rounded-full transition-all transform ${isAnonymousMode ? 'translate-x-6' : 'translate-x-0'}`} />
                       </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h5 className="text-[12px] font-black uppercase tracking-[0.4em] text-emerald-600 flex items-center gap-3"><Mic size={20}/> Giọng đọc TTS</h5>
                    <div className="grid grid-cols-1 gap-3">
                      {TTS_VOICES.map(v => (
                        <button key={v.id} onClick={() => setSelectedVoiceId(v.id)} className={`p-6 rounded-[30px] text-left transition-all border-4 flex items-center gap-5 ${selectedVoiceId === v.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-xl scale-105' : 'border-white dark:border-white/5 glass-base opacity-70 hover:opacity-100'}`}>
                          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-blue-500 shadow-inner"><Mic size={24}/></div>
                          <div>
                            <div className="text-[12px] font-black uppercase dark:text-white leading-none">{v.name}</div>
                            <div className="text-[9px] font-bold text-slate-400 mt-2">{v.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
               </div>
            </div>

            <div className="pt-10 flex gap-6">
               <button onClick={() => { logout(); window.location.reload(); }} className="flex-1 py-6 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-[35px] font-black uppercase text-[12px] tracking-[0.3em] flex items-center justify-center gap-4 hover:bg-rose-100 transition-all shadow-xl"><LogOut size={24}/> Đăng xuất</button>
               <button onClick={() => setIsSettingsOpen(false)} className="flex-1 py-6 bg-emerald-600 text-white rounded-[35px] font-black uppercase text-[12px] tracking-[0.3em] shadow-2xl active:scale-95 transition-all">Lưu & Đóng</button>
            </div>
         </div>
      </Modal>

      {/* Chill Mode Player */}
      {isChillMode && (
        <div className="fixed inset-0 z-[200] bg-black animate-fade-in flex flex-col">
          <div className="absolute top-10 right-10 z-[210] flex gap-4">
             <button onClick={() => setIsChillMode(false)} className="p-5 bg-white/10 hover:bg-white/30 text-white rounded-full backdrop-blur-3xl transition-all shadow-2xl border-2 border-white/20"><X size={36}/></button>
          </div>
          <video autoPlay loop className="w-full h-full object-cover opacity-70">
            <source src="https://files.catbox.moe/a59z52.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
          <div className="absolute bottom-20 left-20 text-left animate-bloom">
             <h2 className="text-white text-6xl font-black italic uppercase tracking-tighter mb-6">KQ-Chill for Education</h2>
             <p className="text-emerald-400 text-sm font-black uppercase tracking-[0.6em]">TẬP TRUNG - SÁNG TẠO - THÀNH CÔNG</p>
          </div>
        </div>
      )}

      {/* Live Mode Modal */}
      {isLiveActive && (
        <div className="fixed inset-0 z-[250] bg-white dark:bg-slate-950 animate-bloom flex flex-col">
          <header className="p-10 flex items-center justify-between border-b border-black/5 dark:border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-6">
               <div className={`w-14 h-14 ${sessionInstance ? 'bg-rose-500' : 'bg-slate-400'} text-white rounded-3xl flex items-center justify-center shadow-2xl transition-all duration-700 ${isAiSpeaking ? 'animate-pulse scale-110' : ''}`}>
                 {isLiveConnecting ? <Loader2 size={32} className="animate-spin" /> : <Radio size={32}/>}
               </div>
               <div className="text-left">
                 <h2 className="text-3xl font-black italic uppercase tracking-tighter dark:text-white leading-none">KQ-AI Live</h2>
                 <p className={`text-[10px] font-black uppercase tracking-widest mt-3 ${sessionInstance ? 'text-emerald-500' : 'text-slate-400'}`}>
                   {sessionInstance ? 'ĐANG KẾT NỐI' : isLiveConnecting ? 'ĐANG KHỞI TẠO...' : 'CHƯA KẾT NỐI'}
                 </p>
               </div>
            </div>
            <button onClick={() => { setIsLiveActive(false); handleToggleLive(); }} className="p-5 glass-base rounded-full hover:bg-rose-500 hover:text-white transition-all"><X size={32}/></button>
          </header>
          <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-12 space-y-12 overflow-hidden relative">
             <div className="relative flex items-center justify-center h-64 w-full">
                <div className={`absolute w-72 h-72 rounded-full blur-[80px] transition-all duration-1000 ${isAiSpeaking ? 'bg-rose-400/20 scale-125' : 'bg-emerald-400/10 scale-100'}`} />
                <div className={`w-64 h-64 rounded-full flex items-center justify-center transition-all duration-700 relative z-10 ${isAiSpeaking ? 'bg-emerald-500/10 scale-110' : 'bg-slate-50 dark:bg-slate-900 scale-100 border-4 border-dashed border-slate-200 dark:border-slate-800'}`}>
                   <Bot size={120} className={`transition-all duration-700 ${isAiSpeaking ? 'text-emerald-500 scale-125 rotate-12' : 'text-slate-200'}`} />
                   {isAiSpeaking && <div className="absolute inset-0 border-8 border-emerald-500/30 rounded-full animate-ping" />}
                </div>
             </div>
             <div ref={liveTranscriptRef} className="max-w-4xl w-full flex-1 glass-base rounded-[60px] shadow-2xl border-4 border-white dark:border-white/5 p-10 overflow-y-auto custom-scrollbar flex flex-col gap-6">
                {liveTranscript.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-30">
                     <MicOn size={48} className={isLiveConnecting ? 'animate-bounce' : ''} />
                     <p className="font-black uppercase text-xl tracking-[0.3em]">Hệ thoại thời gian thực cùng trợ lý giáo dục</p>
                  </div>
                ) : (
                  liveTranscript.map((t) => (
                    <div key={t.id} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'} animate-spring-slide`}>
                       <span className="text-[9px] font-black uppercase text-slate-400 mb-2 px-2 tracking-widest">{t.role === 'user' ? (isAnonymousMode ? 'Người dùng ẩn danh' : 'Thầy Cô') : 'KQ-Ai'}</span>
                       <div className={`p-6 rounded-[35px] max-w-[90%] font-bold text-lg leading-relaxed shadow-lg ${t.role === 'user' ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-emerald-50 rounded-tl-none border-2 border-slate-50 dark:border-slate-700'}`}>
                          {t.text}
                       </div>
                    </div>
                  ))
                )}
             </div>
             <div className="flex items-center gap-8 pb-10">
                <button onClick={handleToggleLive} disabled={isLiveConnecting} className={`group flex items-center gap-5 px-14 py-7 rounded-[40px] font-black uppercase text-sm tracking-[0.5em] shadow-2xl transition-all active:scale-95 ${sessionInstance ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'}`}>
                   {isLiveConnecting ? <Loader2 className="animate-spin" size={24} /> : (sessionInstance ? <MicOff size={24} /> : <MicOn size={24} />)}
                   {sessionInstance ? 'Kết thúc cuộc gọi' : isLiveConnecting ? 'Đang kết nối...' : 'Bắt đầu hội thoại'}
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- AUTH SCREEN ---
const AuthScreen = ({ onLoginSuccess }: { onLoginSuccess: (user: UserSession) => void }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState('Nữ');
  const [age, setAge] = useState(30);
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const s = await loginWithPassword(email, password);
        saveSession(s); 
        onLoginSuccess(s);
      } else if (mode === 'register') {
        if (step === 1) { await sendOtp(email); setStep(2); }
        else { await verifyOtp(email, otp); const s = await registerAccount(email, password, name, gender, age); saveSession(s); onLoginSuccess(s); }
      }
    } catch (err: any) { alert(err.message); } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
      <BackgroundLiquid />
      <div className="liquid-glass p-12 rounded-[60px] max-w-sm w-full text-center animate-bloom glass-shine border-4 border-white shadow-2xl relative">
        <div className="w-20 h-20 bg-emerald-500 rounded-3xl mx-auto mb-10 flex items-center justify-center text-white shadow-2xl animate-float border-2 border-white"><Bot size={44}/></div>
        <h2 className="text-4xl font-black italic uppercase tracking-tighter mb-12 text-emerald-950 dark:text-white leading-none">KQ-AI <span className="text-emerald-500">PRO</span></h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {mode === 'register' && step === 1 && (
            <>
              <input type="text" placeholder="Họ tên Thầy Cô..." value={name} onChange={e => setName(e.target.value)} className="w-full px-8 py-5 glass-base rounded-3xl font-black text-sm outline-none border-4 border-transparent focus:border-emerald-500 transition-all shadow-inner" required />
              <div className="flex gap-4">
                 <select value={gender} onChange={e=>setGender(e.target.value)} className="flex-1 px-6 py-5 glass-base rounded-3xl font-black text-sm outline-none border-4 border-transparent focus:border-emerald-500">
                    <option>Nữ</option><option>Nam</option>
                 </select>
                 <input type="number" value={age} onChange={e=>setAge(parseInt(e.target.value))} className="w-24 px-6 py-5 glass-base rounded-3xl font-black text-sm outline-none border-4 border-transparent focus:border-emerald-500" />
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <input type="email" placeholder="Email đăng nhập..." value={email} onChange={e => setEmail(e.target.value)} className="w-full px-8 py-5 glass-base rounded-3xl font-black text-sm outline-none border-4 border-transparent focus:border-emerald-500 transition-all shadow-inner" required />
              <input type="password" placeholder="Mật khẩu..." value={password} onChange={e => setPassword(e.target.value)} className="w-full px-8 py-5 glass-base rounded-3xl font-black text-sm outline-none border-4 border-transparent focus:border-emerald-500 transition-all shadow-inner" required />
            </>
          )}
          {step === 2 && (
             <div className="space-y-4">
                <p className="text-[11px] font-black uppercase text-emerald-600 tracking-widest">Nhập mã OTP từ Email</p>
                <input type="text" placeholder="● ● ● ● ● ●" value={otp} onChange={e => setOtp(e.target.value)} className="w-full px-8 py-5 glass-base rounded-3xl font-black text-2xl text-center tracking-[0.5em] outline-none border-4 border-emerald-500" required />
             </div>
          )}
          <button type="submit" disabled={loading} className="w-full py-6 bg-emerald-600 text-white rounded-[30px] font-black uppercase text-[12px] tracking-[0.4em] shadow-2xl flex items-center justify-center gap-4 hover:bg-emerald-700 active:scale-95 transition-all">
            {loading ? <Loader2 className="animate-spin" size={24}/> : (mode === 'login' ? 'Vào Studio Pro' : (step === 1 ? 'Tiếp tục' : 'Xác thực ngay'))}
          </button>
        </form>

        <div className="mt-12 flex flex-col gap-6">
          <div className="flex justify-center items-center px-4">
             <button onClick={() => { setMode(mode==='login'?'register':'login'); setStep(1); }} className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-emerald-500 transition-colors">{mode === 'login' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
          </div>
          <button onClick={() => onLoginSuccess(loginAsGuest())} className="w-full py-5 border-4 border-emerald-500/10 text-emerald-600 rounded-[30px] font-black uppercase text-[11px] tracking-loose hover:bg-emerald-50 transition-all">Dùng thử (Guest Mode)</button>
        </div>
      </div>
    </div>
  );
};

// --- Specialized Tools Components ---
const Whiteboard = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#10b981');
  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;
    ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
  };
  return (
    <div className="flex flex-col gap-8 animate-bloom">
      <div className="flex items-center justify-between glass-base p-6 rounded-[40px] border-4 border-white dark:border-white/5 shadow-2xl">
        <div className="flex gap-4">
          {['#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#0f172a'].map(c => (
            <button key={c} onClick={() => setColor(c)} className={`w-12 h-12 rounded-full border-4 transition-transform ${color === c ? 'border-emerald-500 scale-125 shadow-2xl' : 'border-white dark:border-slate-700'}`} style={{ backgroundColor: c }} />
          ))}
        </div>
        <button onClick={() => canvasRef.current?.getContext('2d')?.clearRect(0,0,3000,1500)} className="p-5 bg-rose-50 dark:bg-rose-900/20 text-rose-500 rounded-2xl shadow-md active:scale-90 transition-all hover:bg-rose-500 hover:text-white"><Trash2 size={28}/></button>
      </div>
      <canvas ref={canvasRef} width={3000} height={1500} onMouseDown={()=>setIsDrawing(true)} onMouseMove={draw} onMouseUp={()=>{setIsDrawing(false); canvasRef.current?.getContext('2d')?.beginPath();}} onTouchStart={()=>setIsDrawing(true)} onTouchMove={draw} onTouchEnd={()=>{setIsDrawing(false); canvasRef.current?.getContext('2d')?.beginPath();}} className="w-full bg-white dark:bg-slate-900 rounded-[50px] border-8 border-white dark:border-white/5 shadow-2xl cursor-crosshair h-[500px] md:h-[700px]" />
    </div>
  );
};

const ClassroomTimer = () => {
  const [s, setS] = useState(0);
  const [active, setActive] = useState(false);
  useEffect(() => {
    let i: any; if (active && s > 0) i = setInterval(() => setS(v => v - 1), 1000);
    else if (s === 0 && active) { setActive(false); alert("Hết giờ làm bài!"); }
    return () => clearInterval(i);
  }, [active, s]);
  return (
    <div className="text-center space-y-12 py-16 animate-bloom">
      <div className="text-[12rem] font-black italic text-emerald-600 font-mono drop-shadow-2xl leading-none">{Math.floor(s/60).toString().padStart(2,'0')}:{(s%60).toString().padStart(2,'0')}</div>
      <div className="flex justify-center gap-8">
        {!active && s === 0 ? (
          <div className="flex gap-6 items-center">
            <input type="number" placeholder="Phút" className="w-40 px-10 py-5 glass-base rounded-[30px] text-4xl font-black text-center border-4 border-white dark:border-white/5 dark:bg-slate-800" id="tmInput" />
            <button onClick={() => { const v=parseInt((document.getElementById('tmInput') as any).value)*60; if(v>0){setS(v);setActive(true);} }} className="px-16 py-6 bg-emerald-600 text-white rounded-[30px] font-black uppercase text-[15px] tracking-widest shadow-2xl active:scale-95 transition-all">Bắt đầu</button>
          </div>
        ) : (
          <div className="flex gap-6">
             <button onClick={() => setActive(!active)} className="px-16 py-6 bg-amber-500 text-white rounded-[30px] font-black uppercase text-[15px] tracking-widest shadow-xl active:scale-95 transition-all">{active?'Tạm dừng':'Tiếp tục'}</button>
             <button onClick={() => { setS(0); setActive(false); }} className="px-16 py-6 bg-rose-600 text-white rounded-[30px] font-black uppercase text-[15px] tracking-widest shadow-xl active:scale-95 transition-all">Kết thúc</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
