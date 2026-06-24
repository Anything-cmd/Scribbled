import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Trophy, MessageSquare, Timer, Copy, Play, ArrowRight, 
  Settings, Volume2, VolumeX, ShieldAlert, Sparkles, Send, Ban, 
  Crown, Check, UserPlus, Info, CheckCircle2, AlertCircle, RefreshCcw
} from 'lucide-react';
import { 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot, 
  updateDoc, 
  arrayUnion, 
  deleteDoc, 
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { firestore, handleFirestoreError, OperationType } from '../lib/firebase';
import { GameRoom, Player, ChatMessage, WordCategory, DrawingAction, RoomSettings } from '../types';
import { getRandomWord, generateWordHint, getWordDatabase } from '../data/words';
import DrawingCanvas from './DrawingCanvas';

const PRESET_COLORS = [
  '#000000', '#ffffff', '#7f7f7f', '#c3c3c3', '#880015', '#b5e61d', 
  '#ed1c24', '#ffaec9', '#ff7f27', '#ffc90e', '#fff200', '#efe4b0', 
  '#22b14c', '#b97a57', '#00a2e8', '#99d9ea', '#3f48cc', '#7092be', 
  '#a349a4', '#c8bfe7'
];

// Native Synthesized Sound Alerts using standard browser Web Audio API
const playSoundAlert = (type: 'correct' | 'join' | 'tick' | 'start') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'join') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(329.63, ctx.currentTime); // E4
      osc.frequency.setValueAtTime(440.00, ctx.currentTime + 0.1); // A4
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'tick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'start') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    }
  } catch (err) {
    // Audio Context blocked or not supported
  }
};

interface MultiplayerRoomProps {
  currentUser: {
    uid: string;
    displayName: string;
    photoURL: string | null;
  };
  onBackToDashboard: () => void;
}

export default function MultiplayerRoom({ currentUser, onBackToDashboard }: MultiplayerRoomProps) {
  // Lobbies Navigation State
  const [activeRoomCode, setActiveRoomCode] = useState<string>('');
  const [isInRoom, setIsInRoom] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Local/Interactive Game Room Data
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Settings to configure for dynamic creations
  const [settings, setSettings] = useState<RoomSettings>({
    maxPlayers: 8,
    roundsCount: 3,
    drawTimeLimit: 80,
    category: 'All',
    customWordsOnly: false,
    language: 'English'
  });

  // Local Canvas Actions
  const [localCanvasActions, setLocalCanvasActions] = useState<DrawingAction[]>([]);

  // Simulation feature (bot players and offline play fallback)
  const [simulationActive, setSimulationActive] = useState<boolean>(false);

  // Reference for unsubscribing Firestore hooks
  const roomUnsubscribeRef = useRef<(() => void) | null>(null);
  const msgUnsubscribeRef = useRef<(() => void) | null>(null);

  // Clean listener arrays on unmount
  useEffect(() => {
    return () => {
      if (roomUnsubscribeRef.current) {
        roomUnsubscribeRef.current();
      }
      if (msgUnsubscribeRef.current) {
        msgUnsubscribeRef.current();
      }
    };
  }, []);

  // Timer loop for countdown
  useEffect(() => {
    if (!isInRoom || !room || room.status === 'waiting' || room.status === 'game_over') return;

    // Timer trigger setup
    const interval = setInterval(() => {
      if (room.timerLeft <= 1) {
        clearInterval(interval);
        if (room.hostId === currentUser.uid) {
          handleTimeExpired();
        }
      } else {
        // Tick sound
        if (soundEnabled && room.timerLeft <= 10) {
          playSoundAlert('tick');
        }
        // Host manages timing counters in Firestore
        if (room.hostId === currentUser.uid) {
          updateRoomFirestore({ timerLeft: room.timerLeft - 1 });
        } else {
          // Sync with local countdown mirror
          setRoom(prev => prev ? { ...prev, timerLeft: prev.timerLeft - 1 } : null);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isInRoom, room?.status, room?.timerLeft, room?.currentDrawingUser]);

  // Handle active drawing updates from Firebase
  const handleCanvasActionsChange = (actions: DrawingAction[]) => {
    if (!room || room.status !== 'drawing') return;
    
    // Only syncing client writes when active drawer is yourself!
    if (room.currentDrawingUser === currentUser.uid) {
      setLocalCanvasActions(actions);
      // Debounce or directly save to Firestore state
      const serialized = JSON.stringify(actions);
      updateRoomFirestore({ canvasState: serialized });
    }
  };

  // Firestore update helper
  const updateRoomFirestore = async (updates: Partial<GameRoom>) => {
    if (!room || simulationActive) {
      // Offline Simulation Update
      setRoom(prev => {
        if (!prev) return null;
        const newPlayers = updates.players ? { ...prev.players, ...updates.players } : prev.players;
        return { ...prev, ...updates, players: newPlayers };
      });
      return;
    }
    try {
      console.log("[Scribble DB Log] Updating room in Firestore:", updates);
      // Mirror state changes instantly to local device to avoid lags / delay
      setRoom(prev => prev ? { ...prev, ...updates } : null);

      const roomRef = doc(firestore, 'rooms', room.id);
      await Promise.race([
        updateDoc(roomRef, updates),
        new Promise((_, r) => setTimeout(() => r(new Error('Firestore update operation timed out')), 4000))
      ]);
    } catch (e) {
      console.error("[Scribble DB Log] Firestore database room update failed: ", e);
      handleFirestoreError(e, OperationType.UPDATE, `rooms/${room.id}`);
    }
  };

  // Setup / database document creation
  const handleCreateRoom = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    // Generate code and guarantee uniqueness if online
    let code = Math.random().toString(36).substring(2, 8).toUpperCase();
    try {
      console.log("[Scribble DB Log] Verifying room code uniqueness for code:", code);
      const q = query(collection(firestore, 'rooms'), where('roomCode', '==', code));
      const snap = await Promise.race([
        getDocs(q),
        new Promise<never>((_, r) => setTimeout(() => r(new Error('Unique check timed out')), 2000))
      ]);
      if (snap && !snap.empty) {
        code = Math.random().toString(36).substring(2, 8).toUpperCase();
        console.log("[Scribble DB Log] Code collided! Generated secondary code:", code);
      }
    } catch (e) {
      console.warn("[Scribble DB Log] Uniqueness check skipped or timed out, proceeding with:", code, e);
    }

    // Setup initial self properties as Host
    const primaryPlayer: Player = {
      uid: currentUser.uid,
      name: currentUser.displayName || 'Host artist',
      photoURL: currentUser.photoURL,
      score: 0,
      isHost: true,
      isReady: true,
      isDrawing: false,
      hasGuessedCorrectly: false
    };

    const newRoom: GameRoom = {
      id: `room_${code}`,
      roomCode: code,
      status: 'waiting',
      settings,
      currentRound: 1,
      currentDrawingUser: null,
      currentWord: null,
      currentWordHint: null,
      timerLeft: settings.drawTimeLimit,
      players: { [currentUser.uid]: primaryPlayer },
      canvasState: null,
      createdAt: new Date().toISOString(),
      hostId: currentUser.uid
    };

    console.log("[Scribble DB Log] Creating room document:", newRoom.id, "with settings:", settings);

    try {
      // 1. Save room to Firestore with 4.5 seconds cutoff timeout
      const writePromise = setDoc(doc(firestore, 'rooms', newRoom.id), newRoom);
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Connection or permission check timed out on Scribble Servers')), 4500)
      );

      await Promise.race([writePromise, timeoutPromise]);
      console.log("[Scribble DB Log] Successfully stored room matching code:", code);

      // 2. Set up Firestore Real-time Listener
      subscribeToRoom(newRoom.id);
      
      setRoom(newRoom);
      setSimulationActive(false);
      setIsInRoom(true);
      if (soundEnabled) playSoundAlert('join');
    } catch (err: any) {
      console.error("[Scribble DB Log] Failed to register multiplayer room on Firestore:", err);
      
      // Structure and trigger exact error diagnostic payload conforms with security rules
      const detailedErr = handleFirestoreError(err, OperationType.CREATE, `rooms/${newRoom.id}`);
      setErrorMessage(`Match creation failed: ${err.message || err}. You can boot in Offline Sandbox Simulation mode!`);
    } finally {
      setIsLoading(false);
    }
  };

  // Join Existing Lobby System
  const handleJoinRoom = async (codeToSearch?: string) => {
    const code = (codeToSearch || activeRoomCode).trim().toUpperCase();
    if (!code) {
      setErrorMessage('Please type a valid 6-character Lobby Room Code.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    console.log("[Scribble DB Log] User initiating Join operation for Lobby Code:", code);

    try {
      // Query room doc from Firestore with timeout
      const q = query(collection(firestore, 'rooms'), where('roomCode', '==', code));
      const querySnap = await Promise.race([
        getDocs(q),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Matchmaking servers took too long to respond')), 4500))
      ]);

      if (!querySnap || querySnap.empty) {
        console.log("[Scribble DB Log] No online matches found for code:", code);
        setErrorMessage(`Lobby code ${code} not found. Ensure typing is correct!`);
        setIsLoading(false);
        return;
      }

      const roomDoc = querySnap.docs[0];
      const roomData = roomDoc.data() as GameRoom;

      if (Object.keys(roomData.players).length >= roomData.settings.maxPlayers) {
        console.log("[Scribble DB Log] Joining blocked. Lobby already at max limits:", roomData.settings.maxPlayers);
        setErrorMessage('This Scribble Room lobby is already packed!');
        setIsLoading(false);
        return;
      }

      // Add self in the players array
      const updatedPlayers = { ...roomData.players };
      updatedPlayers[currentUser.uid] = {
        uid: currentUser.uid,
        name: currentUser.displayName || 'Scribbler',
        photoURL: currentUser.photoURL,
        score: 0,
        isHost: false,
        isReady: true,
        isDrawing: false,
        hasGuessedCorrectly: false
      };

      console.log("[Scribble DB Log] Writing player update to server for room ID:", roomDoc.id);

      // Push updates
      await Promise.race([
        updateDoc(doc(firestore, 'rooms', roomDoc.id), { players: updatedPlayers }),
        new Promise((_, r) => setTimeout(() => r(new Error('Updating room players timed out')), 4000))
      ]);

      // Start listener
      subscribeToRoom(roomDoc.id);
      setSimulationActive(false);
      setIsInRoom(true);
      if (soundEnabled) playSoundAlert('join');

      // Add Join message to the dynamic Firestore chat board
      try {
        const joinMsg: ChatMessage = {
          id: 'msg_sys_join_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          userId: 'system',
          userName: 'Scribble System ⚙️',
          text: `${currentUser.displayName || 'Player'} joined the Scribble board!`,
          timestamp: Date.now(),
          isSystem: true,
          isCorrectGuess: false
        };
        await setDoc(doc(firestore, `rooms/${roomDoc.id}/messages`, joinMsg.id), joinMsg);
      } catch (chatErr) {
        // Chat notification failed but game join successful, continue peacefully
        console.warn("[Scribble DB Log] system join notification failed:", chatErr);
      }

    } catch (err: any) {
      console.error("[Scribble DB Log] Error joining room:", err);
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${code}`);
      setErrorMessage(`Joining Room failed: ${err.message || err}. Launching local sandbox simulation!`);
      launchLocalBoardFallback(code);
    } finally {
      setIsLoading(false);
    }
  };

  // Launch offline local game if Firebase network limits happen
  const launchLocalBoardFallback = (code: string) => {
    const fallbackPlayer: Player = {
      uid: currentUser.uid,
      name: currentUser.displayName || 'Painter',
      photoURL: currentUser.photoURL,
      score: 0,
      isHost: true,
      isReady: true,
      isDrawing: false,
      hasGuessedCorrectly: false
    };

    // Add bot guessers so player can guess or draw to bots automatically!
    const bots: Record<string, Player> = {
      [currentUser.uid]: fallbackPlayer,
      'b_scotty': { uid: 'b_scotty', name: '✏️ DrawBot Scotty', photoURL: null, score: 30, isHost: false, isReady: true, isDrawing: false, hasGuessedCorrectly: false },
      'b_pixel': { uid: 'b_pixel', name: '🎨 Artsy Pixel', photoURL: null, score: 10, isHost: false, isReady: true, isDrawing: false, hasGuessedCorrectly: false },
      'b_charlie': { uid: 'b_charlie', name: '🐱 Master Purr', photoURL: null, score: 75, isHost: false, isReady: true, isDrawing: false, hasGuessedCorrectly: false }
    };

    const localRoom: GameRoom = {
      id: `local_room_${code}`,
      roomCode: code,
      status: 'waiting',
      settings,
      currentRound: 1,
      currentDrawingUser: null,
      currentWord: null,
      currentWordHint: null,
      timerLeft: settings.drawTimeLimit,
      players: bots,
      canvasState: null,
      createdAt: new Date().toISOString(),
      hostId: currentUser.uid
    };

    setSimulationActive(true);
    setRoom(localRoom);
    setIsInRoom(true);
    setIsLoading(false);
  };

  // Real-time Firestore document updates receiver
  const subscribeToRoom = (roomId: string) => {
    // Unsubscribe previous rooms listener
    if (roomUnsubscribeRef.current) {
      roomUnsubscribeRef.current();
    }
    // Unsubscribe previous messages listener
    if (msgUnsubscribeRef.current) {
      msgUnsubscribeRef.current();
    }

    console.log("[Scribble DB Log] Subscribing to Room doc snapshot:", roomId);
    roomUnsubscribeRef.current = onSnapshot(doc(firestore, 'rooms', roomId), (snapshots) => {
      if (snapshots.exists()) {
        const data = snapshots.data() as GameRoom;
        setRoom(data);

        // Sync drawing canvas if some other player is drawing
        if (data.currentDrawingUser !== currentUser.uid && data.canvasState) {
          try {
            const parsedActions = JSON.parse(data.canvasState) as DrawingAction[];
            setLocalCanvasActions(parsedActions);
          } catch (e) {
            // failed deserializing
          }
        }
      }
    }, (err) => {
      console.error("[Scribble DB Log] Real-time Room snapshot listen failed: ", err);
      handleFirestoreError(err, OperationType.GET, `rooms/${roomId}`);
    });

    // Sync messages
    console.log("[Scribble DB Log] Subscribing to messages subcollection for Room ID:", roomId);
    const msgQuery = collection(firestore, `rooms/${roomId}/messages`);
    msgUnsubscribeRef.current = onSnapshot(msgQuery, (snaps) => {
      const messages: ChatMessage[] = [];
      snaps.forEach(docSnap => {
        messages.push(docSnap.data() as ChatMessage);
      });
      // Sort by time
      messages.sort((a, b) => a.timestamp - b.timestamp);
      setChatMessages(messages);
    }, (err) => {
      console.error("[Scribble DB Log] Real-time Messages subcollection snapshot listen failed: ", err);
      handleFirestoreError(err, OperationType.GET, `rooms/${roomId}/messages`);
    });
  };

  // Send message to firestore chat list or offline list
  const sendChatMessage = async (txt: string) => {
    if (!txt.trim() || !room) return;

    const text = txt.trim();
    const isHostAndSelf = room.currentDrawingUser === currentUser.uid;

    // Block answers if drawer is trying to chat the solution!
    if (isHostAndSelf && room.currentWord && text.toLowerCase().includes(room.currentWord.toLowerCase())) {
      alert("Hosts can't spoil the solution in general chat!");
      return;
    }

    // Guess resolution check
    let guessedCorrect = false;
    if (room.status === 'drawing' && room.currentWord) {
      if (text.toLowerCase() === room.currentWord.toLowerCase() && !room.players[currentUser.uid].hasGuessedCorrectly) {
        guessedCorrect = true;
      }
    }

    const newMsg: ChatMessage = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      userId: currentUser.uid,
      userName: currentUser.displayName || 'Scribbler',
      text: guessedCorrect ? '🎉 GUESSED THE SECRET WORD! 🎉' : text,
      timestamp: Date.now(),
      isSystem: guessedCorrect,
      isCorrectGuess: guessedCorrect
    };

    if (simulationActive) {
      setChatMessages(prev => [...prev, newMsg]);
      if (guessedCorrect) {
        handlePlayerCorrectGuess(currentUser.uid);
      }
      // Bot Answers simulation trigger!
      if (!guessedCorrect && Math.random() > 0.6) {
        triggerBotGuessMessage();
      }
    } else {
      // Save message to Firebase
      try {
        const msgRef = doc(firestore, `rooms/${room.id}/messages`, newMsg.id);
        await setDoc(msgRef, newMsg);

        if (guessedCorrect) {
          // Update player score and hasGuessed flag in room document
          const updatedPlayers = { ...room.players };
          updatedPlayers[currentUser.uid].hasGuessedCorrectly = true;
          // Calculate score based on timer
          const timeBonus = Math.max(10, Math.round(room.timerLeft * 2.5));
          updatedPlayers[currentUser.uid].score += 150 + timeBonus;

          await updateDoc(doc(firestore, 'rooms', room.id), {
            players: updatedPlayers
          });

          // Play triumph ding
          if (soundEnabled) playSoundAlert('correct');
        }
      } catch (e) {
        console.error("Saving chat message to Firebase failed: ", e);
      }
    }

    setCurrentGuess('');
  };

  // Support bot replies for offline simulator play
  const triggerBotGuessMessage = () => {
    if (!room) return;
    const botsList = Object.keys(room.players).filter(id => id !== currentUser.uid);
    if (botsList.length === 0) return;

    const randomBotId = botsList[Math.floor(Math.random() * botsList.length)];
    const bot = room.players[randomBotId];

    // Wrong guess words list
    const funnyGuesses = ["Hmm dog?", "a truck?", "Looks like spaghetti!", "A giant banana??", "Maybe a tree?", "No idea!", "Is it round?"];
    const textMsg = funnyGuesses[Math.floor(Math.random() * funnyGuesses.length)];

    const botMsg: ChatMessage = {
      id: 'msg_bot_' + Date.now(),
      userId: randomBotId,
      userName: bot.name,
      text: textMsg,
      timestamp: Date.now() + 100,
      isSystem: false,
      isCorrectGuess: false
    };

    setTimeout(() => {
      setChatMessages(prev => [...prev, botMsg]);
    }, 1200);
  };

  // Bot guesses correctly simulator
  const handlePlayerCorrectGuess = (uid: string) => {
    if (!room) return;
    
    const updatedPlayers = { ...room.players };
    updatedPlayers[uid].hasGuessedCorrectly = true;
    updatedPlayers[uid].score += 200;

    // Check if everyone has guessed correctly
    const guessersCount = Object.keys(updatedPlayers).filter(id => id !== room.currentDrawingUser).length;
    const correctGuessersCount = Object.keys(updatedPlayers).filter(id => id !== room.currentDrawingUser && updatedPlayers[id].hasGuessedCorrectly).length;

    updateRoomFirestore({ players: updatedPlayers });

    if (correctGuessersCount === guessersCount) {
      // Transition to round over immediately
      handleRoundOverTransition();
    }
    if (soundEnabled) playSoundAlert('correct');
  };

  const addChatMessageSystem = (text: string) => {
    const sysMsg: ChatMessage = {
      id: 'msg_sys_' + Date.now(),
      userId: 'system',
      userName: 'Scribble System ⚙️',
      text,
      timestamp: Date.now(),
      isSystem: true,
      isCorrectGuess: false
    };
    setChatMessages(prev => [...prev, sysMsg]);
  };

  // Start Lobbies Game logic
  const handleStartGame = () => {
    if (soundEnabled) playSoundAlert('start');
    setupRoundTurn();
  };

  // Handle Round Turns selection
  const setupRoundTurn = () => {
    if (!room) return;

    // Pick active Drawer player
    const playerIds = Object.keys(room.players);
    // Drawers are ordered or randomized. Let's pick standard index or random.
    const randDrawIdx = Math.floor(Math.random() * playerIds.length);
    const activeDrawerId = playerIds[randDrawIdx];

    // Pick a secret word from database
    const selectedWordObj = getRandomWord(room.settings.category);
    const secretWord = selectedWordObj.word;
    const hint = generateWordHint(secretWord, 0.25);

    // Reset guessed status for all players, make sure drawer state is set
    const updatedPlayers = { ...room.players };
    playerIds.forEach(id => {
      updatedPlayers[id].hasGuessedCorrectly = false;
      updatedPlayers[id].isDrawing = (id === activeDrawerId);
    });

    setLocalCanvasActions([]); // reset local canvas vectors
    
    // Push update to state
    updateRoomFirestore({
      status: 'drawing',
      currentDrawingUser: activeDrawerId,
      currentWord: secretWord,
      currentWordHint: hint,
      timerLeft: room.settings.drawTimeLimit,
      canvasState: null,
      players: updatedPlayers
    });

    // Chat system announcement
    addChatMessageSystem(`Round ${room.currentRound} has launched! ${updatedPlayers[activeDrawerId].name} is drawing to the boards.`);

    // If simulation is active and drawer is not yourself, trigger bot draws simulation!
    if (simulationActive && activeDrawerId !== currentUser.uid) {
      triggerBotDrawingSimulation(secretWord);
    }
  };

  // Bot drawing solver for simulation
  const triggerBotDrawingSimulation = (word: string) => {
    // We add drawing actions sequentially over time to simulate active painting!
    setTimeout(() => {
      const sampleDrawingActions: DrawingAction[] = Array.from({ length: 15 }, (_, index) => ({
        id: `bot_act_${index}`,
        tool: 'brush',
        color: PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)],
        size: 8,
        opacity: 1,
        points: [
          { x: 100 + index * 40, y: 150 + Math.sin(index) * 80 },
          { x: 140 + index * 40, y: 180 + Math.cos(index) * 60 }
        ],
        layerId: 'l_base',
        timestamp: Date.now()
      }));

      // Draw sequence
      let currentIdx = 0;
      const drawTimer = setInterval(() => {
        if (!isInRoom || currentIdx >= sampleDrawingActions.length) {
          clearInterval(drawTimer);
          // Let bot guessers guess correctly random seconds before end!
          triggerBotScoreGuesserFinish();
          return;
        }
        setLocalCanvasActions(prev => [...prev, sampleDrawingActions[currentIdx]]);
        currentIdx++;
      }, 1000);
    }, 2000);
  };

  const triggerBotScoreGuesserFinish = () => {
    if (!room) return;
    const userGuessers = Object.keys(room.players).filter(id => id !== room.currentDrawingUser);
    if (userGuessers.length === 0) return;

    // Simulate standard correct guess
    setTimeout(() => {
      const luckyGuesser = userGuessers[Math.floor(Math.random() * userGuessers.length)];
      if (luckyGuesser !== currentUser.uid) {
        handlePlayerCorrectGuess(luckyGuesser);
        addChatMessageSystem(`🎉 ${room.players[luckyGuesser].name} guessed the word correctly!`);
      }
    }, 5000);
  };

  // Timer runout triggered
  const handleTimeExpired = () => {
    handleRoundOverTransition();
  };

  const handleRoundOverTransition = () => {
    if (!room) return;

    const isGameOver = room.currentRound >= room.settings.roundsCount;
    const nextStatus = isGameOver ? 'game_over' : 'round_over';

    updateRoomFirestore({
      status: nextStatus,
      timerLeft: 10 // 10 seconds break before next setup
    });

    addChatMessageSystem(`Time is UP! The secret word was: "${room.currentWord}".`);
  };

  // Launch Next Turn
  const handleNextRound = () => {
    if (!room) return;
    updateRoomFirestore({
      currentRound: room.currentRound + 1,
      status: 'waiting'
    });
    // Set up automatically
    setTimeout(() => {
      setupRoundTurn();
    }, 100);
  };

  // Close / quit room Lobby
  const handleQuitRoom = async () => {
    if (window.confirm("Are you sure you want to abandon the current room?")) {
      if (roomUnsubscribeRef.current) {
        roomUnsubscribeRef.current();
      }

      if (!simulationActive && room) {
        // Remove self from player record list
        try {
          const roomRef = doc(firestore, 'rooms', room.id);
          const snap = await getDoc(roomRef);
          if (snap.exists()) {
            const data = snap.data() as GameRoom;
            const updatedPlayers = { ...data.players };
            delete updatedPlayers[currentUser.uid];

            if (Object.keys(updatedPlayers).length === 0) {
              // Delete complete lobby since empty
              await deleteDoc(roomRef);
            } else {
              // Set host to someone else if self was host
              let newHostId = data.hostId;
              if (data.hostId === currentUser.uid) {
                newHostId = Object.keys(updatedPlayers)[0];
                updatedPlayers[newHostId].isHost = true;
              }
              await updateDoc(roomRef, {
                players: updatedPlayers,
                hostId: newHostId
              });
            }
          }
        } catch (e) {
          // Ignore removal error
        }
      }

      setIsInRoom(false);
      setRoom(null);
      setChatMessages([]);
      setSimulationActive(false);
      onBackToDashboard();
    }
  };

  // Share invite code helper
  const copyInviteCode = () => {
    if (!room) return;
    navigator.clipboard.writeText(room.roomCode);
    alert(`Lobby invite Code copied: ${room.roomCode}`);
  };

  return (
    <div id="multiplayer-room-view" className="flex flex-col h-full gap-4 max-w-7xl mx-auto px-2 md:px-4">
      
      {!isInRoom ? (
        /* ================= LOBBIES SELECTION PAGE ================= */
        <div className="relative w-full rounded-3xl overflow-hidden min-h-[620px] flex flex-col items-center justify-center p-4 md:p-8 shadow-2xl border-2 border-slate-300 dark:border-slate-800">
          
          {/* Classroom Chalkboard / Whiteboard Backdrop Image */}
          <div className="absolute inset-0 z-0">
            <img 
              alt="Classroom background" 
              className="w-full h-full object-cover select-none" 
              src="https://lh3.googleusercontent.com/aida/AP1WRLuoD9IDJjZF_-n_eyHYXhL_Nlms22rTf2Z7IK0-QK2DpV6JLWbmlhQVxZH41nkYMBUuzt9zkfgj5u6cZrfF8h-KIORkvbAqla1mJ4U3R8ki-15E-sYhaxgm3fdCu3kvB4t6ipvSCIwzpyxyE-8LP5lOBqM8BSWFt3ijILK_ddy_6T6URecl72-UmllV0zq9y3II5c8xlbaQ5swokwSB8AanFuNUA9eXeFwZUPLvRFnRwxH26noAeNZ6zZ1B"
            />
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/65 backdrop-blur-[1.5px]"></div>
          </div>

          <div className="relative z-10 w-full max-w-5xl flex flex-col gap-6">
            
            {errorMessage && (
              <div id="lobby-error-banner" className="p-4 bg-red-50/95 border-2 border-red-500 text-red-900 rounded-2xl text-xs flex flex-wrap items-center justify-between gap-3 shadow-lg animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-extrabold font-bricolage text-slate-950 uppercase tracking-wide">Pop Quiz Alert!</span>
                    <span className="font-medium text-slate-800">{errorMessage}</span>
                  </div>
                </div>
                <button
                  type="button"
                  id="force-bot-mode-btn"
                  onClick={() => {
                    setErrorMessage('');
                    const fallbackCode = Math.random().toString(36).substring(2, 8).toUpperCase();
                    launchLocalBoardFallback(fallbackCode);
                  }}
                  className="py-2 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-extrabold tracking-wider uppercase transition-all shadow-[2px_2px_0px_rgba(0,0,0,0.85)] hover:translate-y-[-1px]"
                >
                  Start Practice Class
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch w-full">
              
              {/* Create Lobbies Panel - Left Notebook Sheet */}
              <div className="relative bg-white text-slate-900 paper-texture pl-12 pr-6 py-8 rounded-2xl border-[3px] border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,0.95)] flex flex-col gap-6 overflow-hidden">
                
                {/* Paper Clip Decoration */}
                <div className="absolute top-2.5 left-6 z-10 transform -rotate-12 pointer-events-none select-none">
                  <div className="w-3.5 h-10 border-2 border-slate-500 rounded-full bg-slate-200 shadow-sm opacity-90"></div>
                </div>

                {/* Yellow Post-it Note Sticker */}
                <div className="absolute -top-3 -right-3 w-20 h-20 bg-amber-300 sticky-note z-10 flex items-center justify-center p-2 border border-amber-400 -rotate-6 select-none">
                  <p className="font-kalam text-slate-800 text-center text-[10px] leading-tight font-bold">Pop Quiz Today!</p>
                </div>

                <div className="flex items-center gap-3 border-b-2 border-slate-200 pb-3">
                  <span className="p-2 bg-indigo-50 border-2 border-slate-800 text-slate-800 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,0.9)]">
                    <Users className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-extrabold font-bricolage text-slate-800 tracking-tight">Create Private Custom Match</h2>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-space">Period 1 • Draw Desk</p>
                  </div>
                </div>

                <div className="space-y-4 flex-1">
                  
                  {/* Row 1 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase flex items-center gap-1" htmlFor="set-rounds">
                        <span>Rounds Count</span>
                      </label>
                      <select
                        id="set-rounds"
                        value={settings.roundsCount}
                        onChange={(e) => setSettings({ ...settings, roundsCount: parseInt(e.target.value) })}
                        className="border-b-[2.5px] border-slate-900 border-t-0 border-l-0 border-r-0 bg-transparent text-slate-800 rounded-none p-1.5 text-xs font-bold focus:outline-none focus:ring-0 focus:border-indigo-600 font-space cursor-pointer"
                      >
                        {[2, 3, 5, 8, 10].map(v => <option key={v} value={v}>{v} Rounds</option>)}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase" htmlFor="set-draw-limit">
                        Timer Limit
                      </label>
                      <select
                        id="set-draw-limit"
                        value={settings.drawTimeLimit}
                        onChange={(e) => setSettings({ ...settings, drawTimeLimit: parseInt(e.target.value) })}
                        className="border-b-[2.5px] border-slate-900 border-t-0 border-l-0 border-r-0 bg-transparent text-slate-800 rounded-none p-1.5 text-xs font-bold focus:outline-none focus:ring-0 focus:border-indigo-600 font-space cursor-pointer"
                      >
                        {[40, 60, 80, 100, 120, 185].map(v => <option key={v} value={v}>{v} Seconds</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase" htmlFor="set-category">
                        Word Subject
                      </label>
                      <select
                        id="set-category"
                        value={settings.category}
                        onChange={(e) => setSettings({ ...settings, category: e.target.value as any })}
                        className="border-b-[2.5px] border-slate-900 border-t-0 border-l-0 border-r-0 bg-transparent text-slate-800 rounded-none p-1.5 text-xs font-bold focus:outline-none focus:ring-0 focus:border-indigo-600 font-space cursor-pointer"
                      >
                        <option value="All">All Categories Mix</option>
                        <option value="Animals">Animals</option>
                        <option value="Nature">Nature</option>
                        <option value="Kitchen">Kitchen</option>
                        <option value="Office">Office</option>
                        <option value="School">School</option>
                        <option value="Food">Food</option>
                        <option value="Vehicles">Vehicles</option>
                        <option value="Sports">Sports</option>
                        <option value="Technology">Technology</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-space text-[11px] text-slate-700 font-extrabold tracking-tight uppercase" htmlFor="set-max-players">
                        Class size (max)
                      </label>
                      <select
                        id="set-max-players"
                        value={settings.maxPlayers}
                        onChange={(e) => setSettings({ ...settings, maxPlayers: parseInt(e.target.value) })}
                        className="border-b-[2.5px] border-slate-900 border-t-0 border-l-0 border-r-0 bg-transparent text-slate-800 rounded-none p-1.5 text-xs font-bold focus:outline-none focus:ring-0 focus:border-indigo-600 font-space cursor-pointer"
                      >
                        {[4, 6, 8, 12, 16].map(v => <option key={v} value={v}>{v} Students</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  id="submit-create-lobby"
                  onClick={handleCreateRoom}
                  disabled={isLoading}
                  className="w-full mt-4 py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bricolage font-black text-xs uppercase tracking-wider py-3 rounded-xl border-[2.5px] border-slate-900 transition-all active:scale-95 flex items-center justify-center gap-1.5 sketch-button disabled:opacity-45"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {isLoading ? 'Booting Setup...' : 'START CLASS LOBBY'}
                </button>
              </div>

              {/* Join lobbies panel - Right Notebook Sheet */}
              <div className="relative bg-white text-slate-900 paper-texture pl-12 pr-6 py-8 rounded-2xl border-[3px] border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,0.95)] flex flex-col gap-6 overflow-hidden">
                
                {/* Paper Clip Decoration */}
                <div className="absolute top-2.5 left-6 z-10 transform rotate-12 pointer-events-none select-none">
                  <div className="w-3.5 h-10 border-2 border-slate-500 rounded-full bg-slate-200 shadow-sm opacity-90"></div>
                </div>

                {/* Pink Post-it Note Sticker */}
                <div className="absolute -top-3 -right-3 w-20 h-20 bg-rose-300 sticky-note z-10 flex items-center justify-center p-2 border border-rose-400 rotate-6 select-none">
                  <p className="font-kalam text-slate-800 text-center text-[10px] leading-tight font-bold">Homework due!</p>
                </div>

                <div className="flex flex-col gap-1 border-b-2 border-slate-200 pb-3">
                  <h3 className="text-lg font-extrabold font-bricolage text-slate-800 tracking-tight">Join Existing Board</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-space">Enter room code from classmates</p>
                </div>

                <div className="flex flex-col gap-5 flex-1 justify-center">
                  <div className="flex items-center gap-2">
                    <input
                      id="join-code-input"
                      type="text"
                      maxLength={6}
                      value={activeRoomCode}
                      onChange={(e) => setActiveRoomCode(e.target.value)}
                      placeholder="INVITE CODE"
                      className="flex-1 uppercase font-space tracking-widest text-center border-b-[2.5px] border-slate-900 border-t-0 border-l-0 border-r-0 bg-transparent text-slate-800 p-2.5 text-base font-extrabold focus:outline-none focus:border-indigo-600 placeholder-slate-400"
                    />
                    <button
                      id="submit-join-lobby"
                      onClick={() => handleJoinRoom()}
                      disabled={isLoading}
                      className="sketch-button py-3 px-5 rounded-xl bg-slate-900 text-white font-bricolage text-xs font-extrabold hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-1 border-2 border-slate-950 disabled:opacity-40"
                    >
                      Join
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  
                  <div className="p-3.5 bg-yellow-50/50 border-[2px] border-dashed border-amber-300 rounded-xl text-[11px] text-slate-600 space-y-1.5 shadow-sm">
                    <div className="font-extrabold text-slate-800 flex items-center gap-1 font-bricolage">
                      💡 No friends online right now?
                    </div>
                    <div className="font-medium text-slate-600 leading-relaxed font-sans">
                      Write random strings like <span className="font-space font-extrabold text-indigo-600 bg-slate-100 px-1 py-0.5 rounded border border-slate-200">SOLO12</span> to trigger instant Simulator mode with bot players. Play offline straight away!
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-center text-[10px] font-semibold text-slate-400 font-space uppercase tracking-widest">
                  Scribble Pro v1.2
                </div>
              </div>

            </div>
          </div>
        </div>
      ) : (
        /* ================= MATCH ACTIVE SCREEN ================= */
        <div className="flex flex-col gap-4">
          
          {/* Header Bar stats */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-md">
            <div className="flex items-center gap-3">
              <span className="font-bold text-xs uppercase tracking-wide bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 py-1 px-3 rounded-full">
                CODE: {room?.roomCode}
              </span>
              <button
                id="copy-code-btn"
                onClick={copyInviteCode}
                title="Copy Invite Link"
                className="p-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>
              
              {simulationActive && (
                <span className="text-[10px] font-bold bg-amber-500 text-white rounded px-2 py-0.5 animate-pulse">
                  SIMULATION ACTIVE (OFFLINE)
                </span>
              )}
            </div>

            {/* Game session state indicator */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Timer className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Time Left:</span>
                <span className={`text-sm font-bold font-mono px-2 py-0.5 rounded ${
                  room && room.timerLeft <= 10 ? 'bg-red-100 text-red-600 font-bold animate-bounce' : 'text-slate-800 dark:text-slate-250'
                }`}>
                  {room?.timerLeft}s
                </span>
              </div>

              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Round <span className="font-bold text-indigo-600">{room?.currentRound}</span> of {room?.settings.roundsCount}
              </div>

              <button
                id="quit-match-btn"
                onClick={handleQuitRoom}
                className="py-1 px-3 text-[10px] text-red-500 font-bold border border-red-200 hover:bg-red-50 rounded-lg transition-colors"
              >
                Leave Lobby
              </button>
            </div>
          </div>

          {/* Core Gameboard Interface Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            
            {/* L: Scoreboard List (3 Cols) */}
            <div className="col-span-1 xl:col-span-3 flex flex-col gap-3 bg-white dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-xl min-h-[300px]">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-2 mb-1">
                <div className="flex items-center gap-1 text-sm font-bold text-slate-800 dark:text-white">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Scribble Scoreboard
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  {room ? Object.keys(room.players).length : 0} players
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {room && (Object.values(room.players) as Player[])
                  .sort((a,b) => b.score - a.score)
                  .map((p, index) => (
                    <div 
                      key={p.uid}
                      id={`player-card-${p.uid}`}
                      className={`flex items-center justify-between p-2 rounded-xl border transition-all ${
                        p.uid === currentUser.uid 
                          ? 'bg-indigo-50/50 border-indigo-200 dark:bg-indigo-950/20 dark:border-indigo-800' 
                          : 'bg-transparent border-slate-100 dark:border-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`text-xs font-black w-5 h-5 flex items-center justify-center rounded-full ${
                          index === 0 ? 'bg-amber-150 text-amber-600 font-black' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}>
                          {index + 1}
                        </span>
                        
                        {/* Avatar */}
                        <div className="w-7 h-7 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden flex items-center justify-center">
                          {p.photoURL ? (
                            <img src={p.photoURL} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-slate-600">
                              {p.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col truncate">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 truncate">
                            {p.name}
                            {p.isHost && <Crown className="w-3 h-3 text-amber-500 flex-shrink-0" />}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {p.isDrawing ? '🎨 DRAWING NOW' : p.hasGuessedCorrectly ? '✅ Guessed Answer' : 'Waiting...'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="text-xs font-bold font-mono text-indigo-650 dark:text-indigo-450">
                          {p.score} pts
                        </span>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Host Rules Panel controls */}
              {room?.hostId === currentUser.uid && room.status === 'waiting' && (
                <div className="mt-auto border-t border-slate-100 dark:border-slate-900 pt-3 flex flex-col gap-2">
                  <div className="text-[11px] font-bold text-indigo-600 flex items-center gap-1 uppercase">
                    <Crown className="w-3.5 h-3.5" />
                    Host Game Panel
                  </div>
                  <button
                    id="trigger-start-match"
                    onClick={handleStartGame}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition-transform hover:scale-[1.02]"
                  >
                    Start Scribble Match!
                  </button>
                </div>
              )}
            </div>

            {/* M: Active Drawing Area (6 Cols) */}
            <div className="col-span-1 xl:col-span-6 flex flex-col gap-3">
              
              {/* Turn word notification / selector */}
              <div className="p-3 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-2xl flex items-center justify-between shadow-md">
                <div className="flex flex-col">
                  {room?.status === 'waiting' ? (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">Waiting Room</span>
                      <span className="text-xs font-semibold">Ready yourself! Waiting for host to launch matchmaking...</span>
                    </>
                  ) : room?.currentDrawingUser === currentUser.uid ? (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-200">YOU ARE DRAWING!</span>
                      <span className="text-sm font-black tracking-wide">
                        DRAW THIS WORD: <span className="bg-yellow-400 text-slate-900 rounded px-2.5 py-0.5 uppercase decoration-transparent">{room?.currentWord}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-100">GUESS THE WORD!</span>
                      <span className="text-sm font-mono tracking-widest font-black uppercase text-white">
                        HINT: {room?.currentWordHint}
                      </span>
                    </>
                  )}
                </div>

                {room?.status === 'round_over' && (
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-200">ROUND FINISHED!</span>
                    <div className="text-xs">Correct word was: <span className="underline font-bold text-yellow-300">{room?.currentWord}</span></div>
                  </div>
                )}
              </div>

              {/* Advanced Canvas component linkage */}
              <div className="flex-1">
                <DrawingCanvas 
                  externalActions={localCanvasActions}
                  onActionsChange={handleCanvasActionsChange}
                  isLocked={room?.currentDrawingUser !== currentUser.uid || room?.status !== 'drawing'}
                />
              </div>

              {/* Round over / game over screen overlay */}
              {room && (room.status === 'round_over' || room.status === 'game_over') && (
                <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col gap-3 items-center text-center shadow-2xl">
                  {room.status === 'game_over' ? (
                    <>
                      <Trophy className="w-10 h-10 text-yellow-400" />
                      <h3 className="text-lg font-black uppercase tracking-wider text-yellow-400">Game Over!</h3>
                      <p className="text-xs max-w-sm">Congratulations to the ultimate artist! Match completed successfully.</p>
                      
                      <div className="grid grid-cols-3 gap-4 pt-1 w-full max-w-sm border-t border-slate-800 mt-2">
                        {(Object.values(room.players) as Player[])
                          .sort((a,b) => b.score - a.score)
                          .slice(0, 3)
                          .map((p, idx) => (
                            <div key={p.uid} className="flex flex-col items-center">
                              <span className="text-xs font-bold text-slate-400">Position {idx + 1}</span>
                              <span className="text-xs font-bold font-mono text-indigo-400">{p.name}</span>
                              <span className="text-xs font-black font-semibold text-white">{p.score} pts</span>
                            </div>
                          ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                      <h4 className="text-sm font-bold">Round Over! Next round is prepping...</h4>
                      <p className="text-xs">The word was indeed <span className="font-bold underline text-yellow-400">{room.currentWord}</span>!</p>
                      
                      {room.hostId === currentUser.uid && (
                        <button
                          id="trigger-next-round"
                          onClick={handleNextRound}
                          className="mt-2 py-1.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-transform active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Launch Next Round
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* R: Real-time Guessing Chat Panel (3 Cols) */}
            <div className="col-span-1 xl:col-span-3 flex flex-col h-[520px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-xl overflow-hidden">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-150 dark:border-slate-900 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">
                  Live Guess Chat
                </span>
              </div>

              {/* Chat messages view */}
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4 text-slate-400 gap-1 mt-4">
                    <Info className="w-6 h-6 text-slate-300" />
                    <span className="text-[10px] uppercase font-bold">No guesses yet</span>
                    <span className="text-[10px]">Type below to start brainstorming the word!</span>
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div 
                      key={msg.id}
                      className={`p-2 rounded-xl text-xs max-w-[90%] ${
                        msg.isCorrectGuess 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 self-center text-center font-bold tracking-tight'
                          : msg.isSystem 
                          ? 'bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400 self-center text-center font-mono italic text-[10px]' 
                          : msg.userId === currentUser.uid 
                          ? 'bg-indigo-600 text-white self-end rounded-tr-none' 
                          : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 self-start rounded-tl-none'
                      }`}
                    >
                      {(!msg.isSystem && msg.userId !== currentUser.uid) && (
                        <div className="text-[9px] font-black opacity-75 mb-0.5 font-mono">{msg.userName}</div>
                      )}
                      <div>{msg.text}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Message Typing Panel */}
              <div className="p-2 border-t border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-950">
                <form 
                  onSubmit={(e) => { e.preventDefault(); sendChatMessage(currentGuess); }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    id="text-guess-box"
                    type="text"
                    disabled={room?.players[currentUser.uid].hasGuessedCorrectly || room?.currentDrawingUser === currentUser.uid || room?.status !== 'drawing'}
                    value={currentGuess}
                    onChange={(e) => setCurrentGuess(e.target.value)}
                    placeholder={
                      room?.currentDrawingUser === currentUser.uid 
                        ? "You are drawing! Don't spoil it" 
                        : room?.players[currentUser.uid].hasGuessedCorrectly 
                        ? "Correct answer guessed! 🎉" 
                        : "Type your code guess here"
                    }
                    className="flex-1 text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                  />
                  <button
                    id="submit-send-guess"
                    disabled={!currentGuess.trim() || room?.players[currentUser.uid].hasGuessedCorrectly || room?.currentDrawingUser === currentUser.uid}
                    type="submit"
                    className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
