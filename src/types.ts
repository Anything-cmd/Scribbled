/**
 * Shared types and interfaces for the Scribble Web App
 */

// User Profile & Statistics
export interface UserStats {
  gamesPlayed: number;
  gamesWon: number;
  totalScore: number;
  drawingsCreated: number;
  correctGuesses: number;
  perfectRounds: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: string | null; // Date string or null if locked
  icon: string; // Lucide icon identifier
  progress: number; // 0 to 100
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  createdAt: string;
  isAdmin: boolean;
  stats: UserStats;
  achievements: Achievement[];
}

// Word Database & Categories
export type WordCategory = 
  | 'Animals'
  | 'Nature'
  | 'Kitchen'
  | 'Office'
  | 'School'
  | 'Food'
  | 'Vehicles'
  | 'Sports'
  | 'Technology'
  | 'Custom';

export interface WordItem {
  id: string;
  word: string;
  category: WordCategory;
  difficulty: 'easy' | 'medium' | 'hard';
  description?: string;
  createdBy?: string; // UID of user or "system"
}

// Advanced HTML5 Canvas Layer & Drawing Actions
export interface CanvasLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0 to 1
  canvasData?: string; // Data URL of the layer's image state
}

export interface DrawingPoint {
  x: number;
  y: number;
  pressure?: number;
}

export interface DrawingAction {
  id: string;
  tool: 'pencil' | 'brush' | 'marker' | 'highlighter' | 'eraser' | 'bucket' | 'shape' | 'text';
  color: string;
  size: number;
  opacity: number;
  points: DrawingPoint[];
  shapeType?: 'rectangle' | 'circle' | 'line' | 'triangle';
  text?: string;
  textPosition?: { x: number; y: number };
  layerId: string;
  timestamp: number;
}

export interface SavedDrawing {
  id: string;
  title: string;
  category: string;
  thumbnail: string; // Base64 png data URL
  actions: DrawingAction[];
  stats?: {
    layersCount: number;
    actionsCount: number;
    durationMs: number;
  };
  createdAt: string;
  userId: string;
  userName: string;
}

// Multiplayer Lobbies & Gamestate
export interface Player {
  uid: string;
  name: string;
  photoURL: string | null;
  score: number;
  isHost: boolean;
  isReady: boolean;
  isDrawing: boolean;
  hasGuessedCorrectly: boolean;
  lastGuessTime?: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
  isSystem: boolean;
  isCorrectGuess: boolean;
}

export type LobbyState = 'waiting' | 'selecting_word' | 'drawing' | 'round_over' | 'game_over';

export interface RoomSettings {
  maxPlayers: number;
  roundsCount: number;
  drawTimeLimit: number; // in seconds
  category: WordCategory | 'All';
  customWordsOnly: boolean;
  language: string;
}

export interface GameRoom {
  id: string;
  roomCode: string;
  status: LobbyState;
  settings: RoomSettings;
  currentRound: number;
  currentDrawingUser: string | null; // UID
  currentWord: string | null;
  currentWordHint: string | null; // e.g. "a _ _ _ l e"
  timerLeft: number;
  players: Record<string, Player>; // Map of UID -> Player
  canvasState: string | null; // compressed snapshot or latest action timestamp
  createdAt: string;
  hostId: string;
}
