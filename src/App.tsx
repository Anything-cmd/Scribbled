import React, { useState, useEffect, useRef } from 'react';
import { 
  Paintbrush, Users, User, BookOpen, Sun, Moon, Sparkles, 
  Database, ImageOff, Trash2, Calendar, FileText, LayoutGrid, ListFilter,
  CheckCircle2, Info, Compass, Gamepad2, Play, Download, SquarePen,
  ChevronLeft, ChevronRight, LogOut, ArrowRight, Volume2, VolumeX
} from 'lucide-react';
import { UserProfile, SavedDrawing, DrawingAction } from './types';
import DrawingCanvas from './components/DrawingCanvas';
import MultiplayerRoom from './components/MultiplayerRoom';
import { getWordDatabase } from './data/words';

const AVATARS = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuD-cu7OYnAssERZWy_cZ1Z8trliHLylmNQsAwI6GKx8lN8fNN3EoC6TmUNwcbQ3H-3SVQJQgc0-YjqG2TU25jfyBCVCm19gtffH7JWvWNbDOonDnVq6ezg5AsBj161ETMboeZG5C6zzvedmLMlexOtlrnP7Et-UEZ2dHv4eSbuttQ6soXkURxp-eNRvShO5L-k8EVJCMr4CfDPbhLFIRZhMtvq08WPNeY_tU0tbrxxUw_r3XXiWoZUCiPrMXPAWJiQkjvhoS_swnimb",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDw3HFrHVi_RsBlIPMq9v-2E3B47BziaJFP5XS1J2-hSpU0Wdg2HL3c6Y1gWOogoa5KmSQOqJAxn8YxuFoI_zA-G6Wrj36VH9n7HzPRTwKHY8-Ajw6Pzl0tJr5aw9KDW8XbJvQQ7VtVC6PXf-aUwpJ_EomWwYI020DHWftsDdFX_2ZXtjKsq7CMNpt_4Q1g6ke0FW6QdRtw3e9rFd1jfIQhRYf-CpLiUWWZ_CIGbB8_ujYjDi-iNdW63qiC87AKnC-yTnXVQEK2-ouU",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBiNfMJ2qoZV6sOTdHb74i91HtD602baeGTzIzPGNVGmq_vTFXJdUBXF7hB8HwvVn92Ox4E1fGlpyolIDtv8Zm3aDuqOnXdbKRPVZKWiIzxsI3NP-rpY4dIEj21Gy2vbWxBQlm8O2FUkTx5vYTNx-bMJXEURGJgfY3wl910lmJHJshNkUy4Evs8FYRk11RdNvn_rA693ovSVJRGroHCei26jGMzrr-sszjOx_2I-UzwnUeQHmXYmTQLkV3DdbCQh661E_-ZgIQsh70z",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCDsQRNE8hC3saGbr-pDOD5kGf294RiTqkZX0W74YR71SRjNNDCfCn7Z8n1wkhhVmFpAtwfUUeCMu_yBH1OYbHdCbFVP5U8lugnZeCA8n_jgkmYcg9I2BsIRLEdpj9pl-lYEN-uut_T2IOAzX_4QwN90OmHQ5_3pNL7hGYHmTqEfHohcirS2dXpku7HTOmi-jvaQjGPYp38XWHvZxgeqMiYbao0w0HiJVfNiyDEZCO8K8sM8d3jymm32RyH5dn6lZb2ugElIn0Zuhaf",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBmJ86lWhT-nyi5J5DWPj0b0UTnnCB13SV4NTMMy-N4etks8wJO_QikcCBcE_7TmOThX-xmSxfHi_Jxv1uhUbH1LDN9HTSzI92ElC8ZCZEkiUkF3-uRr9f-kA5KEonGDgNDaJM5T47UVhgEctR5vHfgStNFw8b9IDAdPwW7peMb5pWbA_Q-olDrdgxbfg0VShnZH6BVHk2_pbnefm-WFHbKBtWi8JZ7L_8ZOl8m34oJhJALqtjVSj2FBAjGult5-6u4tG9drwPzDq_j"
];

const AUDIO_TRACKS = {
  chatter: 'https://archive.org/download/classic-sfx/Classroom%20Chatter.mp3',
  lofi: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  piano: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
};

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'canvas' | 'multiplayer'>('canvas');
  
  // Theme Toggle: true for dark mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const localTheme = localStorage.getItem('scribble_dark_mode');
    return localTheme ? localTheme === 'true' : true; // Default dark is gorgeous
  });

  // Logged-in user profile coordination
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const localUser = localStorage.getItem('scribble_local_user');
    return localUser ? JSON.parse(localUser) : null;
  });

  // Classroom default start window states
  const [isStarted, setIsStarted] = useState(false);
  const [studentName, setStudentName] = useState(() => {
    return localStorage.getItem('scribble_student_name') || '';
  });
  const [avatarIndex, setAvatarIndex] = useState(() => {
    const localUser = localStorage.getItem('scribble_local_user');
    if (localUser) {
      try {
        const u = JSON.parse(localUser);
        const idx = AVATARS.indexOf(u.photoURL);
        return idx >= 0 ? idx : 0;
      } catch (e) {}
    }
    return 0;
  });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Classroom background ambient audio settings
  const [selectedTrack, setSelectedTrack] = useState<'chatter' | 'lofi' | 'piano'>('chatter');
  const [ambientVolume, setAmbientVolume] = useState(0.15);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [showWorkspaceAudioSettings, setShowWorkspaceAudioSettings] = useState(false);

  // Classroom background ambient chatter/kids laughing audio ref
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);

  // Core background ambient music engine
  useEffect(() => {
    // Pause any old audio to prevent overlaps
    if (ambientAudioRef.current) {
      ambientAudioRef.current.pause();
    }

    const trackUrl = AUDIO_TRACKS[selectedTrack];
    const audio = new Audio(trackUrl);
    audio.loop = true;
    audio.volume = ambientVolume;
    ambientAudioRef.current = audio;

    if (soundEnabled) {
      audio.play().catch(() => {
        // Safe catch for browser-blocked autoplay policies
      });
    }

    return () => {
      audio.pause();
    };
  }, [selectedTrack]);

  // Keep volume fully synchronized
  useEffect(() => {
    if (ambientAudioRef.current) {
      ambientAudioRef.current.volume = soundEnabled ? ambientVolume : 0;
    }
  }, [ambientVolume, soundEnabled]);

  // Keep play/pause synchronized with master sound switch
  useEffect(() => {
    if (ambientAudioRef.current) {
      if (soundEnabled) {
        ambientAudioRef.current.play().catch(() => {});
      } else {
        ambientAudioRef.current.pause();
      }
    }
  }, [soundEnabled]);

  // Classroom immersive sound effects player
  const playSound = (type: 'pop' | 'scribble' | 'hover') => {
    if (!soundEnabled) return;
    const urls = {
      pop: 'https://cdn.pixabay.com/audio/2022/03/24/audio_332007871b.mp3',
      scribble: 'https://cdn.pixabay.com/audio/2022/01/18/audio_228c249971.mp3',
      hover: 'https://cdn.pixabay.com/audio/2022/03/10/audio_c352787351.mp3'
    };
    try {
      const audio = new Audio(urls[type]);
      audio.volume = 0.45;
      audio.play().catch(() => {});
    } catch (e) {}
  };

  const handleStartClass = (targetTab: 'canvas' | 'multiplayer') => {
    playSound('scribble');
    const finalName = studentName.trim() || 'DoodleMaster_' + Math.floor(100 + Math.random() * 900);
    const updatedProfile: UserProfile = profile ? {
      ...profile,
      displayName: finalName,
      photoURL: AVATARS[avatarIndex]
    } : {
      uid: 'guest_' + Math.random().toString(36).substring(2, 8),
      displayName: finalName,
      email: null,
      photoURL: AVATARS[avatarIndex],
      createdAt: new Date().toISOString(),
      isAdmin: false,
      stats: { gamesPlayed: 0, drawingsCreated: 0, totalScore: 0, gamesWon: 0, correctGuesses: 0, perfectRounds: 0 },
      achievements: []
    };
    
    setProfile(updatedProfile);
    localStorage.setItem('scribble_local_user', JSON.stringify(updatedProfile));
    localStorage.setItem('scribble_student_name', finalName);
    
    setActiveTab(targetTab);
    setIsStarted(true);
    if (soundEnabled && ambientAudioRef.current) {
      ambientAudioRef.current.play().catch(() => {});
    }
  };

  // Drawing gallery state (Canvas sketches saved by the user)
  const [savedSketches, setSavedSketches] = useState<SavedDrawing[]>(() => {
    const localSketches = localStorage.getItem('scribble_user_sketches');
    return localSketches ? JSON.parse(localSketches) : [];
  });

  // Selected sketch title before save modal state
  const [saveTitle, setSaveTitle] = useState('');
  const [saveCategory, setSaveCategory] = useState('Animals');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [pendingThumbnail, setPendingThumbnail] = useState<string | null>(null);
  const [pendingActions, setPendingActions] = useState<DrawingAction[] | null>(null);

  // Current dictionary items count for stats
  const [wordsCount, setWordsCount] = useState(0);

  useEffect(() => {
    const words = getWordDatabase();
    setWordsCount(words.length);
  }, [activeTab]);

  // Apply visual theme class to root
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('scribble_dark_mode', String(darkMode));
  }, [darkMode]);

  // Handle saved canvases inside local galleries
  const handleTriggerCanvasSave = (thumbnail: string, actions: DrawingAction[]) => {
    setPendingThumbnail(thumbnail);
    setPendingActions(actions);
    setSaveTitle(`My Masterpiece #${savedSketches.length + 1}`);
    setIsSaveModalOpen(true);
  };

  const confirmSaveSketch = () => {
    if (!pendingThumbnail || !pendingActions) return;

    const newSketch: SavedDrawing = {
      id: 'sketch_' + Date.now(),
      title: saveTitle.trim() || 'Untitled Drawing',
      category: saveCategory,
      thumbnail: pendingThumbnail,
      actions: pendingActions,
      stats: {
        layersCount: 1,
        actionsCount: pendingActions.length,
        durationMs: pendingActions.length * 200 // simulated
      },
      createdAt: new Date().toISOString(),
      userId: profile?.uid || 'guest_user',
      userName: profile?.displayName || 'Guest Artist'
    };

    const updated = [newSketch, ...savedSketches];
    setSavedSketches(updated);
    localStorage.setItem('scribble_user_sketches', JSON.stringify(updated));

    // Update user stats achievements triggers
    if (profile) {
      const updatedProfile = {
        ...profile,
        stats: {
          ...profile.stats,
          drawingsCreated: profile.stats.drawingsCreated + 1,
          totalScore: profile.stats.totalScore + 50 // bonus points for creating masterpiece
        },
        achievements: profile.achievements.map((ach) => {
          if (ach.id === 'ac1') {
            return {
              ...ach,
              unlockedAt: new Date().toISOString(),
              progress: 100
            };
          }
          return ach;
        })
      };
      setProfile(updatedProfile);
      localStorage.setItem('scribble_local_user', JSON.stringify(updatedProfile));
    }

    // Reset modals
    setIsSaveModalOpen(false);
    setPendingThumbnail(null);
    setPendingActions(null);
    alert('🎨 Block Saved! Achievement unlocked: "Genesis Painter"');
  };

  const handleDeleteSketch = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Purge sketch permanently from drawing board archive?")) {
      const filtered = savedSketches.filter(s => s.id !== id);
      setSavedSketches(filtered);
      localStorage.setItem('scribble_user_sketches', JSON.stringify(filtered));
    }
  };

  const handleProfileChange = (newProfile: UserProfile | null) => {
    setProfile(newProfile);
    if (!newProfile) {
      localStorage.removeItem('scribble_local_user');
    } else {
      localStorage.setItem('scribble_local_user', JSON.stringify(newProfile));
    }
  };

  return (
    <>
      {!isStarted ? (
        <div 
          id="classroom-start-viewport" 
          onClick={() => {
            if (soundEnabled && ambientAudioRef.current && ambientAudioRef.current.paused) {
              ambientAudioRef.current.play().catch(() => {});
            }
          }}
          className="relative min-h-screen flex flex-col items-center justify-center p-4 overflow-hidden bg-slate-900 text-slate-900 select-none"
        >
          {/* Classroom Chalkboard / Whiteboard Backdrop Image */}
          <div className="absolute inset-0 z-0">
            <img 
              alt="Classroom background" 
              className="w-full h-full object-cover" 
              src="https://lh3.googleusercontent.com/aida/AP1WRLuoD9IDJjZF_-n_eyHYXhL_Nlms22rTf2Z7IK0-QK2DpV6JLWbmlhQVxZH41nkYMBUuzt9zkfgj5u6cZrfF8h-KIORkvbAqla1mJ4U3R8ki-15E-sYhaxgm3fdCu3kvB4t6ipvSCIwzpyxyE-8LP5lOBqM8BSWFt3ijILK_ddy_6T6URecl72-UmllV0zq9y3II5c8xlbaQ5swokwSB8AanFuNUA9eXeFwZUPLvRFnRwxH26noAeNZ6zZ1B"
            />
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/65 backdrop-blur-[1.5px]"></div>
          </div>

          {/* Floating Top Bar for Sound toggle & Theme Switcher on start page */}
          <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center">
            <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-950/90 py-1.5 px-3 rounded-full border-2 border-slate-900 shadow-[3px_3px_0px_rgba(0,0,0,0.9)]">
              <span className="w-5 h-5 rounded-md bg-indigo-600 flex items-center justify-center text-white text-[11px] font-black">S</span>
              <span className="text-xs font-black font-bricolage text-slate-800 dark:text-slate-200">ScribblePro</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                {/* Sound Settings Toggle Button */}
                <button
                  id="lobby-audio-settings-toggle-btn"
                  onClick={() => { setShowAudioSettings(!showAudioSettings); }}
                  className="p-2.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border-2 border-slate-900 text-slate-800 dark:text-amber-400 rounded-xl transition-all shadow-[3px_3px_0px_rgba(0,0,0,0.9)] active:scale-95 flex items-center justify-center cursor-pointer"
                  title="Classroom Audio Controls"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-red-500" />}
                </button>

                {showAudioSettings && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowAudioSettings(false)} />
                    <div className="absolute top-12 right-0 z-50 p-4 bg-white dark:bg-slate-900 border-[3px] border-slate-900 dark:border-slate-850 rounded-2xl shadow-[6px_6px_0px_rgba(0,0,0,0.15)] flex flex-col gap-3 min-w-[280px] text-slate-800 dark:text-slate-100 font-sans">
                      <div className="flex justify-between items-center text-xs font-black uppercase font-bricolage text-slate-700 dark:text-slate-200">
                        <span>Classroom Jukebox</span>
                        <button onClick={() => setShowAudioSettings(false)} className="text-slate-400 hover:text-slate-600 font-extrabold text-xs">✕</button>
                      </div>

                      {/* Master Switch */}
                      <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Background Music</span>
                        <button
                          onClick={() => setSoundEnabled(!soundEnabled)}
                          className={`px-2.5 py-1 text-[10px] font-black rounded-lg border transition-all ${
                            soundEnabled 
                              ? 'bg-emerald-400 text-slate-950 border-slate-900 shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)]' 
                              : 'bg-red-500 text-white border-slate-900'
                          }`}
                        >
                          {soundEnabled ? 'PLAYING' : 'MUTED'}
                        </button>
                      </div>

                      {/* Select Track */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Select Track</span>
                        <div className="grid grid-cols-1 gap-1.5 mt-1">
                          {(['chatter', 'lofi', 'piano'] as const).map(track => (
                            <button
                              key={track}
                              onClick={() => {
                                setSelectedTrack(track);
                                setSoundEnabled(true);
                              }}
                              className={`text-left py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors ${
                                selectedTrack === track && soundEnabled
                                  ? 'bg-amber-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)]' 
                                  : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-850 hover:border-slate-900'
                              }`}
                            >
                              {track === 'chatter' ? '🏫 Classroom Chatter' : track === 'lofi' ? '🎧 Chill Study Lo-Fi beats' : '🎹 Calm Classroom Piano'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Volume Slider */}
                      <div className="flex flex-col gap-1 border-t border-slate-150 dark:border-slate-800 pt-2">
                        <div className="flex justify-between text-[9px] font-bold text-slate-450 dark:text-slate-500 uppercase font-mono">
                          <span>Volume</span>
                          <span>{Math.round(ambientVolume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={ambientVolume * 100}
                          onChange={(e) => setAmbientVolume(parseFloat(e.target.value) / 100)}
                          className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 my-1"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Lobby Theme Toggler */}
              <button
                id="lobby-theme-toggle-btn"
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border-2 border-slate-900 text-slate-700 dark:text-amber-400 rounded-xl transition-all shadow-[3px_3px_0px_rgba(0,0,0,0.9)] active:scale-95 flex items-center justify-center cursor-pointer"
                title={darkMode ? 'Switch to Light Theme' : 'Switch to eye-safe Dark Theme'}
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Main Lobby Setup Notebook Card */}
          <div className="relative w-full max-w-md z-10 my-10">
            
            {/* High-fidelity Paper Clip hanging clean from the top edge */}
            <div className="absolute -top-4.5 left-10 z-30 pointer-events-none select-none">
              <svg width="20" height="48" viewBox="0 0 18 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[1px_2px_1px_rgba(0,0,0,0.15)]">
                <path d="M9 2 C4.5 2 1.5 5 1.5 10 V38 C1.5 42.5 5 46 9.5 46 C14 46 16.5 42.5 16.5 38 V14 C16.5 11 14.5 9 12 9 C9.5 9 7.5 11 7.5 14 V32 C7.5 33.5 8.5 34.5 10 34.5 C11.5 34.5 12.5 33.5 12.5 32 V14" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            {/* Yellow Post-it Note Sticker */}
            <div className="absolute -top-6 -right-4 w-24 h-24 bg-amber-300 sticky-note z-20 flex items-center justify-center p-2.5 border border-amber-400 rotate-6 select-none shadow-md">
              <p className="font-kalam text-slate-800 text-center text-xs font-bold leading-tight">Pop Quiz Today!</p>
            </div>

            {/* Paper notebook card */}
            <div className="relative bg-white text-slate-900 paper-texture pl-12 pr-6 py-8 rounded-2xl border-[3px] border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,0.95)] flex flex-col gap-6 overflow-hidden">
              
              <div className="text-center relative z-10">
                <h1 className="font-bricolage text-2xl font-black text-slate-800 tracking-tight">Classroom</h1>
                <p className="font-space text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Period 1 • Draw Desk</p>
              </div>

              {/* Input: Student Name with Icon and Underline */}
              <div className="flex flex-col gap-2 relative z-10">
                <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase" htmlFor="student-name">
                  Enter Student Name
                </label>
                <div className="relative flex items-center border-b-[2.5px] border-slate-900 pb-1">
                  <span className="absolute left-1 text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    id="student-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    onMouseEnter={() => playSound('hover')}
                    placeholder="e.g. Ivy Henry"
                    maxLength={18}
                    className="w-full bg-transparent border-none focus:ring-0 focus:outline-none pl-7 pr-1 font-sans text-sm font-bold text-slate-800 placeholder-slate-400"
                  />
                </div>
              </div>

              {/* Input: Select ID Container (Perfect unified rounded box from image) */}
              <div className="flex flex-col gap-2 relative z-10">
                <span className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase text-left">
                  Select ID
                </span>
                <div className="flex items-center justify-between bg-slate-50/50 border-[2.5px] border-slate-900 rounded-xl p-2.5 shadow-[2px_2px_0px_rgba(0,0,0,0.15)]">
                  <button
                    onClick={() => {
                      playSound('pop');
                      setAvatarIndex((prev) => (prev - 1 + AVATARS.length) % AVATARS.length);
                    }}
                    className="p-1 hover:bg-slate-200/50 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-slate-800" />
                  </button>

                  <div className="w-14 h-14 rounded-full border-[2.5px] border-slate-900 bg-amber-100 overflow-hidden relative shadow-inner">
                    <img 
                      src={AVATARS[avatarIndex]} 
                      alt="Desk Character Avatar" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <button
                    onClick={() => {
                      playSound('pop');
                      setAvatarIndex((prev) => (prev + 1) % AVATARS.length);
                    }}
                    className="p-1 hover:bg-slate-200/50 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-slate-800" />
                  </button>
                </div>
              </div>

              {/* Input: Subject Dropdown with Icon inside a clean smooth box */}
              <div className="flex flex-col gap-2 relative z-10">
                <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase" htmlFor="subject-category">
                  Subject
                </label>
                <div className="relative flex items-center bg-slate-50/50 border-[2.5px] border-slate-900 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,0.15)]">
                  <span className="absolute left-3.5 text-slate-500 pointer-events-none">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <select
                    id="subject-category"
                    value={selectedCategory}
                    onChange={(e) => { playSound('pop'); setSelectedCategory(e.target.value); }}
                    className="w-full bg-transparent border-none focus:ring-0 focus:outline-none pl-10 pr-8 py-2.5 font-space text-xs font-bold text-slate-800 cursor-pointer appearance-none"
                  >
                    <option value="All">Surprise Lesson Mix (All)</option>
                    <option value="Animals">Zoology (Animals)</option>
                    <option value="Nature">Botany (Nature)</option>
                    <option value="Kitchen">Kitchen Science</option>
                    <option value="Office">Office Admin Skills</option>
                    <option value="School">Classroom Items</option>
                    <option value="Food">Nutrition (Food)</option>
                    <option value="Vehicles">Automobile (Vehicles)</option>
                    <option value="Sports">Physical Education (Sports)</option>
                    <option value="Technology">Technology & Computer Labs</option>
                  </select>
                  {/* Custom select arrow indicator */}
                  <span className="absolute right-3.5 text-slate-500 pointer-events-none">
                    <ChevronRight className="w-4 h-4 transform rotate-90" />
                  </span>
                </div>
              </div>

              {/* Actions CTA buttons */}
              <div className="flex flex-col gap-3 mt-4 relative z-10">
                <button
                  onClick={() => handleStartClass('canvas')}
                  className="sketch-button w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-bricolage font-black text-xs uppercase tracking-wide py-3.5 rounded-xl border-[2.5px] border-slate-900 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current text-slate-950" />
                  START CLASS
                </button>

                <button
                  onClick={() => handleStartClass('multiplayer')}
                  className="w-full bg-white hover:bg-slate-50 text-slate-600 font-bricolage font-extrabold text-xs py-3 rounded-xl border-2 border-dashed border-slate-400 flex items-center justify-center gap-1.5 uppercase tracking-wide transition-colors active:scale-95"
                >
                  <Users className="w-4 h-4 text-slate-500" />
                  Start Private Classes
                </button>
              </div>

              <div className="pt-2 text-center text-[9px] font-semibold text-slate-400 font-space uppercase tracking-widest select-none">
                Scribble Pro v1.2
              </div>

            </div>
          </div>
        </div>
      ) : (
        <div id="scribble-applet-viewport" className="min-h-screen bg-slate-50 dark:bg-[#070b15] text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
      
      {/* 1. Header Bar panel containing title, general stats indicators, theme toggler */}
      <header className="sticky top-0 z-40 bg-white/75 dark:bg-[#070b15]/75 backdrop-blur-md border-b border-slate-200 dark:border-slate-900 px-4 py-3 flex items-center justify-between">
        <div id="brand-identity-cluster" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-lg font-black shadow-lg shadow-indigo-500/25 animate-pulse">
            S
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm font-black tracking-wider text-slate-900 dark:text-white uppercase flex items-center gap-1">
              Scribble Web Workspace
              <span className="text-[9px] font-bold bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 py-0.5 px-2 rounded-full border border-indigo-200 dark:border-indigo-800">
                PRO v1.2
              </span>
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Advanced Canvas layers, replays, custom dictionaries, and multiplayer lobbies</p>
          </div>
        </div>

        {/* Dynamic metrics ticker / Quick theme selectors */}
        <div className="flex items-center gap-5">
          <div className="hidden md:flex items-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-950/50 py-1.5 px-4 rounded-full border border-slate-200/50 dark:border-slate-850/50">
            <div className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-indigo-505" />
              <span>Lexicon: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{wordsCount} words</strong></span>
            </div>
            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-850" />
            <div className="flex items-center gap-1.5">
              <Gamepad2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Gamer account: <strong className="text-indigo-600 dark:text-indigo-400 font-bold truncate max-w-[100px]">{profile?.displayName || 'Guest Artist'}</strong></span>
            </div>
            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-850" />
            <div className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-500" />
              <span>Saved Galleries: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{savedSketches.length} sketches</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Workspace Audio Jukebox Settings */}
            <div className="relative">
              <button
                id="workspace-audio-settings-toggle-btn"
                onClick={() => { setShowWorkspaceAudioSettings(!showWorkspaceAudioSettings); }}
                className="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-slate-700 dark:text-amber-400 transition-colors flex items-center gap-1"
                title="Classroom Audio Controls"
              >
                {soundEnabled ? <Volume2 className="w-4.5 h-4.5 text-emerald-500" /> : <VolumeX className="w-4.5 h-4.5 text-red-500" />}
                <span className="hidden sm:inline text-[10px] font-black uppercase font-mono tracking-wider">Music</span>
              </button>

              {showWorkspaceAudioSettings && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowWorkspaceAudioSettings(false)} />
                  <div className="absolute top-12 right-0 z-50 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col gap-3 min-w-[280px] text-slate-800 dark:text-slate-100 font-sans">
                    <div className="flex justify-between items-center text-xs font-black uppercase font-bricolage text-slate-700 dark:text-slate-200">
                      <span>Classroom Jukebox</span>
                      <button onClick={() => setShowWorkspaceAudioSettings(false)} className="text-slate-400 hover:text-slate-600 font-extrabold text-xs">✕</button>
                    </div>

                    {/* Master Switch */}
                    <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Background Music</span>
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`px-2.5 py-1 text-[10px] font-black rounded-lg border transition-all ${
                          soundEnabled 
                            ? 'bg-emerald-400 text-slate-950 border-slate-900 shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)]' 
                            : 'bg-red-500 text-white border-slate-900'
                        }`}
                      >
                        {soundEnabled ? 'PLAYING' : 'MUTED'}
                      </button>
                    </div>

                    {/* Select Track */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Select Track</span>
                      <div className="grid grid-cols-1 gap-1.5 mt-1">
                        {(['chatter', 'lofi', 'piano'] as const).map(track => (
                          <button
                            key={track}
                            onClick={() => {
                              setSelectedTrack(track);
                              setSoundEnabled(true);
                            }}
                            className={`text-left py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors ${
                              selectedTrack === track && soundEnabled
                                ? 'bg-amber-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)]' 
                                : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-850 hover:border-slate-900'
                            }`}
                          >
                            {track === 'chatter' ? '🏫 Classroom Chatter' : track === 'lofi' ? '🎧 Chill Study Lo-Fi beats' : '🎹 Calm Classroom Piano'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Volume Slider */}
                    <div className="flex flex-col gap-1 border-t border-slate-150 dark:border-slate-800 pt-2">
                      <div className="flex justify-between text-[9px] font-bold text-slate-450 dark:text-slate-500 uppercase font-mono">
                        <span>Volume</span>
                        <span>{Math.round(ambientVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={ambientVolume * 100}
                        onChange={(e) => setAmbientVolume(parseFloat(e.target.value) / 100)}
                        className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 my-1"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              id="theme-toggle-btn"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-slate-700 dark:text-amber-400 transition-colors"
              title={darkMode ? 'Switch to Light Theme' : 'Switch to eye-safe Dark Theme'}
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Primary layout container (Sticky vertical Sidebar Navigation vs Active Workspace) */}
      <div id="workspace-main-area" className="flex flex-col md:flex-row min-h-[calc(100vh-63px)]">
        
        {/* Navigation Sidebar Drawer */}
        <aside id="sidebar-drawer-menu" className="w-full md:w-64 bg-white dark:bg-[#070b15] border-r border-slate-200 dark:border-slate-900 p-4 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 dark:text-slate-500">
              Workspace Navigator
            </div>

            {/* Nav Row Items */}
            <nav className="space-y-1">
              <button
                id="nav-tab-canvas"
                onClick={() => setActiveTab('canvas')}
                className={`w-full flex items-center justify-between p-3 rounded-2xl text-xs font-semibold select-none transition-all ${
                  activeTab === 'canvas' 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:opacity-95' 
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Paintbrush className="w-4 h-4" />
                  <span>Drawing Classes</span>
                </div>
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-tight ${
                  activeTab === 'canvas' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-900 text-slate-500'
                }`}>
                  Live
                </span>
              </button>

              <button
                id="nav-tab-multiplayer"
                onClick={() => setActiveTab('multiplayer')}
                className={`w-full flex items-center justify-between p-3 rounded-2xl text-xs font-semibold select-none transition-all ${
                  activeTab === 'multiplayer' 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:opacity-95' 
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  <span>Multiplayer Guess</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500 text-white rounded font-bold uppercase tracking-tight">
                  Rooms
                </span>
              </button>
            </nav>
          </div>

          {/* Quick guest profile indicator card at the bottom of sidebar */}
          <div className="p-3 bg-slate-50/70 dark:bg-slate-950/50 border border-slate-150 dark:border-slate-850 rounded-2xl flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold overflow-hidden">
                <img 
                  src={profile?.photoURL || AVATARS[avatarIndex]} 
                  alt="Student Avatar" 
                  className="w-8 h-8 rounded-full border-2 border-indigo-500 object-cover bg-amber-100" 
                  referrerPolicy="no-referrer"
                />
                <div className="flex flex-col truncate">
                  <span className="text-[11px] text-slate-900 dark:text-slate-200 font-bold truncate max-w-[100px]">{profile?.displayName || 'Guest Artist'}</span>
                  <span className="text-[9px] text-slate-500 font-medium">Period 1 Student</span>
                </div>
              </div>
              <button
                onClick={() => { playSound('pop'); setIsStarted(false); }}
                className="p-1.5 bg-slate-100 hover:bg-slate-250 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 transition-colors"
                title="Change Character / Setup"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* 3. Main Workspace Tab-Switch Panel switcher */}
        <main id="active-workspace-panel" className="flex-1 p-4 md:p-6 overflow-x-hidden">
          
          {activeTab === 'canvas' && (
            <div id="drawing-tab-view" className="flex flex-col gap-6">
              
              <div className="flex flex-col gap-1.5">
                <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2 font-bricolage">
                  <Paintbrush className="w-5.5 h-5.5 text-indigo-500" />
                  Drawing Classes
                </h2>
                <p className="text-xs text-slate-500 max-w-2xl">Attend class to doodle, scribble, paint and save masterpiece drawings in your school desk archive.</p>
              </div>

              {/* Dynamic canvas component loading */}
              <DrawingCanvas onSave={handleTriggerCanvasSave} />

            </div>
          )}

          {activeTab === 'multiplayer' && (
            <div id="multiplayer-tab-view" className="flex flex-col gap-6">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Gamepad2 className="w-5.5 h-5.5 text-indigo-500" />
                  Scribble Lobbies Arena
                </h2>
                <p className="text-xs text-slate-500 max-w-2xl">Connect privately with friends via real-time lobbies, or trigger offline single-player Simulator rooms to enjoy matches right now!</p>
              </div>

              {/* Embed Multiplayer Module */}
              <MultiplayerRoom 
                currentUser={{
                  uid: profile?.uid || 'guest_' + Math.random().toString(36).substr(2, 5),
                  displayName: profile?.displayName || 'Painter Guest',
                  photoURL: profile?.photoURL || null
                }}
                onBackToDashboard={() => setActiveTab('canvas')}
              />
            </div>
          )}

        </main>
      </div>

      {/* 4. Canvas Masterpieces Save Meta Modal */}
      {isSaveModalOpen && (
        <div id="save-masterpiece-modal-dimmer" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl max-w-md w-full flex flex-col gap-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-900 pb-2.5">
              <span className="p-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <SquarePen className="w-4.5 h-4.5" />
              </span>
              <span className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                Archive canvas Drawing
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Masterpiece Title</label>
                <input
                  id="sketch-save-title"
                  type="text"
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  placeholder="e.g. Majestic Lion"
                  className="border border-slate-201 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Art Category</label>
                <select
                  id="sketch-save-category"
                  value={saveCategory}
                  onChange={(e) => setSaveCategory(e.target.value)}
                  className="border border-slate-201 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2.5 text-xs focus:outline-none"
                >
                  <option value="Animals">Animals</option>
                  <option value="Nature">Nature</option>
                  <option value="Kitchen">Kitchen</option>
                  <option value="Office">Office</option>
                  <option value="School">School</option>
                  <option value="Food">Food</option>
                  <option value="Vehicles">Vehicles</option>
                  <option value="Sports">Sports</option>
                  <option value="Technology">Technology</option>
                  <option value="Custom">Custom Doodles</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2.5 mt-2">
              <button
                id="cancel-save-modal"
                onClick={() => { setIsSaveModalOpen(false); setPendingThumbnail(null); setPendingActions(null); }}
                className="flex-1 py-2 bg-slate-100 dark:bg-slate-900 hover:opacity-85 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                id="confirm-save-modal"
                onClick={confirmSaveSketch}
                className="flex-1 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
              >
                Archive Masterpiece
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
      )}
    </>
  );
}
