import Peer, { type DataConnection } from 'peerjs';
import {
  applyAction,
  computeBotAction,
  createInitialGameState,
  isAiControlled,
  sanitizeStateForPlayer,
} from '../game/engine';
import {
  MAX_PLAYERS,
  PLAYER_COLORS,
  type ChatMessage,
  type ClientToHostMessage,
  type GameMode,
  type GameState,
  type HostToClientMessage,
  type LobbyPlayer,
  type PlayerAction,
  type PlayerColorId,
  type RoomState,
} from '../game/types';

const PEER_PREFIX = 'risiko-cagliari-v1-';
const PLAYER_ID_STORAGE_KEY = 'risiko_cagliari_player_id';
const PLAYER_NAME_STORAGE_KEY = 'risiko_cagliari_player_name';
const ACTIVE_SESSION_STORAGE_KEY = 'risiko_cagliari_active_tab_session_v1';

const PING_INTERVAL_MS = 6_000;
const PONG_TIMEOUT_MS = 35_000;
const HOST_STALE_SWEEP_MS = 15_000;
const HOST_STALE_TIMEOUT_MS = 60_000;
const RECONNECT_BACKOFF_MS = [1200, 2200, 3500, 5000, 7500];
const MAX_CHAT_MESSAGES = 40;

interface PersistedTabSession {
  version: 1;
  kind: 'online-host' | 'online-client' | 'local';
  roomCode: string;
  myName: string;
  mode: GameMode;
  lobbyPlayers: LobbyPlayer[];
  gameState: GameState | null;
  remoteRoom: RoomState | null;
  chatMessages?: ChatMessage[];
  savedAt: number;
}

function isPageReloadNavigation(): boolean {
  try {
    const entries = performance.getEntriesByType?.('navigation');
    if (entries && entries.length > 0) {
      const nav = entries[0] as PerformanceNavigationTiming;
      return nav.type === 'reload';
    }
    const legacy = (performance as Performance & { navigation?: { type?: number } }).navigation;
    if (legacy && typeof legacy.type === 'number') {
      return legacy.type === 1;
    }
  } catch {
    // ignore
  }
  return false;
}

const STUN_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ],
};

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const id = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem(PLAYER_ID_STORAGE_KEY, id);
    return id;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
  } catch {
    // ignore storage failures
  }
}

export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface SessionSnapshot {
  kind: 'online-host' | 'online-client' | 'local';
  status: ConnectionStatus;
  error: string | null;
  myPlayerId: string;
  room: RoomState | null;
  restoredFromReload: boolean;
}

type Listener = (snapshot: SessionSnapshot) => void;

interface ClientConnEntry {
  conn: DataConnection;
  playerId: string | null;
  lastSeen: number;
}

const BOT_NAMES = [
  'Bot Casteddu',
  'Bot Poetto',
  'Bot Bastione',
  'Bot Sella',
  'Bot Nuraghe',
  'Bot Fenicottero',
];

export class RoomManager {
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  // Keyed by exact DataConnection instance (not conn.peer) to prevent reconnect race conditions!
  private clientConns = new Map<DataConnection, ClientConnEntry>();

  private kind: 'online-host' | 'online-client' | 'local' = 'local';
  private status: ConnectionStatus = 'idle';
  private error: string | null = null;
  private myPlayerId: string = getOrCreatePlayerId();
  private myName = '';
  private roomCode = '';
  private mode: GameMode = 'missions';
  private lobbyPlayers: LobbyPlayer[] = [];
  private gameState: GameState | null = null;
  private remoteRoom: RoomState | null = null;
  private chatMessages: ChatMessage[] = [];
  private nextChatId = 1;
  private restoredFromReload = false;

  private botTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private hostRetryTimer: number | null = null;
  private keepaliveTimer: number | null = null;
  private hostSweepTimer: number | null = null;
  private reconnectAttempt = 0;
  private lastHostActivityAt = 0;
  private listeners = new Set<Listener>();
  private visibilityHandler: (() => void) | null = null;
  private onlineHandler: (() => void) | null = null;
  private pageHideHandler: (() => void) | null = null;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private persistTabSession(): void {
    if (!this.roomCode) return;
    try {
      const payload: PersistedTabSession = {
        version: 1,
        kind: this.kind,
        roomCode: this.roomCode,
        myName: this.myName,
        mode: this.mode,
        lobbyPlayers: this.lobbyPlayers,
        gameState: this.gameState,
        remoteRoom: this.remoteRoom,
        chatMessages: this.chatMessages,
        savedAt: Date.now(),
      };
      sessionStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota/privacy errors
    }
  }

  private clearPersistedTabSession(): void {
    try {
      sessionStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  /** Restore active match/room ONLY on F5 / browser reload in the same tab (never when opening the link fresh) */
  tryRestoreOnReload(): boolean {
    if (!isPageReloadNavigation()) {
      this.clearPersistedTabSession();
      return false;
    }

    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    } catch {
      return false;
    }
    if (!raw) return false;

    try {
      const saved = JSON.parse(raw) as PersistedTabSession;
      if (!saved || saved.version !== 1 || !saved.roomCode) {
        this.clearPersistedTabSession();
        return false;
      }

      this.restoredFromReload = true;
      const savedChat = Array.isArray(saved.chatMessages) ? saved.chatMessages.slice(-MAX_CHAT_MESSAGES) : [];
      this.chatMessages = savedChat;
      this.nextChatId = savedChat.reduce((max, m) => Math.max(max, m.id), 0) + 1;

      if (saved.kind === 'local' && saved.gameState) {
        this.cleanupNetwork();
        this.kind = 'local';
        this.roomCode = saved.roomCode;
        this.myName = saved.myName || getSavedPlayerName() || 'Comandante';
        this.mode = saved.mode || 'missions';
        this.lobbyPlayers = Array.isArray(saved.lobbyPlayers) ? saved.lobbyPlayers : [];
        this.gameState = saved.gameState;
        this.remoteRoom = null;
        this.status = 'connected';
        this.error = null;
        this.broadcastState();
        return true;
      }

      if (saved.kind === 'online-host') {
        const restoredLobby = (saved.lobbyPlayers || []).map((p) => ({
          ...p,
          connected: p.isHost || p.isBot ? true : false,
        }));
        const restoredGame: GameState | null = saved.gameState
          ? {
              ...saved.gameState,
              players: saved.gameState.players.map((p) => ({
                ...p,
                connected: p.isHost || p.isBot ? true : false,
              })),
            }
          : null;

        this.hostOnlineRoom(
          saved.myName || getSavedPlayerName() || 'Giocatore 1',
          saved.mode || 'missions',
          saved.roomCode,
          0,
          { lobbyPlayers: restoredLobby, gameState: restoredGame, chatMessages: savedChat },
        );
        return true;
      }

      if (saved.kind === 'online-client') {
        this.joinOnlineRoom(
          saved.roomCode,
          saved.myName || getSavedPlayerName() || 'Giocatore',
          saved.remoteRoom,
        );
        return true;
      }
    } catch {
      this.clearPersistedTabSession();
    }
    return false;
  }

  private getLocalViewerId(): string {
    if (!this.gameState) return this.myPlayerId;
    const active = this.gameState.players[this.gameState.currentPlayerIndex];
    if (active && !isAiControlled(active)) return active.id;
    const firstHuman = this.gameState.players.find((p) => !isAiControlled(p));
    return firstHuman ? firstHuman.id : this.myPlayerId;
  }

  getSnapshot(): SessionSnapshot {
    const effectiveViewerId = this.kind === 'local' ? this.getLocalViewerId() : this.myPlayerId;
    let room: RoomState | null = null;
    if (this.kind === 'online-client') {
      room = this.remoteRoom;
    } else if (this.roomCode) {
      room = this.buildRoomStateFor(effectiveViewerId);
    }

    return {
      kind: this.kind,
      status: this.status,
      error: this.error,
      myPlayerId: effectiveViewerId,
      room,
      restoredFromReload: this.restoredFromReload,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private nextAvailableColor(): PlayerColorId {
    const used = new Set(this.lobbyPlayers.map((p) => p.color));
    const free = PLAYER_COLORS.find((c) => !used.has(c.id));
    return free ? free.id : PLAYER_COLORS[0].id;
  }

  private buildRoomStateFor(viewerPlayerId: string | null): RoomState {
    return {
      roomCode: this.roomCode,
      status: this.gameState ? 'playing' : 'lobby',
      mode: this.mode,
      lobbyPlayers: this.lobbyPlayers.map((p) => ({ ...p })),
      game: this.gameState ? sanitizeStateForPlayer(this.gameState, viewerPlayerId) : null,
      chat: this.chatMessages.map((m) => ({ ...m })),
    };
  }

  private broadcastState(): void {
    this.persistTabSession();
    if (this.kind === 'online-host') {
      const now = Date.now();
      for (const entry of this.clientConns.values()) {
        if (entry.conn.open && entry.playerId) {
          const msg: HostToClientMessage = {
            type: 'STATE',
            room: this.buildRoomStateFor(entry.playerId),
          };
          try {
            entry.conn.send(msg);
            entry.lastSeen = now;
          } catch {
            // ignore broken pipe; close/sweep will handle
          }
        }
      }
    }
    this.emit();
    this.scheduleBotTurnIfNeeded();
  }

  private clearBotTimer(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }

  private scheduleBotTurnIfNeeded(): void {
    this.clearBotTimer();
    if (this.kind === 'online-client' || !this.gameState || this.gameState.phase === 'GAME_OVER') {
      return;
    }
    const current = this.gameState.players[this.gameState.currentPlayerIndex];
    if (!current || !isAiControlled(current) || current.eliminated) return;

    // Pace bot turns so human players clearly see dice roll and reinforcement animations
    const now = Date.now();
    const recentCombat =
      this.gameState.lastCombat && now - this.gameState.lastCombat.timestamp < 2_500;
    const recentReinforce =
      this.gameState.lastReinforce && now - this.gameState.lastReinforce.timestamp < 1_500;
    const delayMs = recentCombat
      ? 2_350
      : recentReinforce || this.gameState.phase === 'REINFORCE'
        ? 1_200
        : this.gameState.phase === 'ATTACK'
          ? 1_150
          : 780;

    this.botTimer = window.setTimeout(() => {
      if (!this.gameState) return;
      const cur = this.gameState.players[this.gameState.currentPlayerIndex];
      if (!cur || !isAiControlled(cur) || cur.eliminated) return;
      const action = computeBotAction(this.gameState);
      if (!action) return;

      const res = applyAction(this.gameState, cur.id, action);
      if (!res.error) {
        this.gameState = res.state;
        this.broadcastState();
        return;
      }

      // Defensive anti-deadlock fallback so an AI turn can never get stuck retrying an invalid action
      const fallbackAction: PlayerAction = this.gameState.pendingConquest
        ? { type: 'CONQUEST_MOVE', amount: this.gameState.pendingConquest.minMove }
        : this.gameState.phase === 'ATTACK'
          ? { type: 'END_ATTACK_PHASE' }
          : { type: 'END_TURN' };
      const fallbackRes = applyAction(this.gameState, cur.id, fallbackAction);
      if (!fallbackRes.error) {
        this.gameState = fallbackRes.state;
        this.broadcastState();
      }
    }, delayMs);
  }

  private cleanupNetwork(): void {
    this.clearBotTimer();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.hostRetryTimer !== null) {
      window.clearTimeout(this.hostRetryTimer);
      this.hostRetryTimer = null;
    }
    if (this.keepaliveTimer !== null) {
      window.clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
    if (this.hostSweepTimer !== null) {
      window.clearInterval(this.hostSweepTimer);
      this.hostSweepTimer = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.onlineHandler) {
      window.removeEventListener('online', this.onlineHandler);
      this.onlineHandler = null;
    }
    if (this.pageHideHandler) {
      window.removeEventListener('pagehide', this.pageHideHandler);
      this.pageHideHandler = null;
    }
    this.reconnectAttempt = 0;
    try {
      this.hostConn?.close();
    } catch {
      // ignore
    }
    this.hostConn = null;
    for (const entry of this.clientConns.values()) {
      try {
        entry.conn.close();
      } catch {
        // ignore
      }
    }
    this.clientConns.clear();
    this.peer?.destroy();
    this.peer = null;
  }

  /** Clean up sockets/timers on component unmount WITHOUT clearing reload sessionStorage */
  dispose(): void {
    this.cleanupNetwork();
  }

  /** Explicit user exit from room/match (clears saved F5 session) */
  leaveRoom(): void {
    this.cleanupNetwork();
    this.clearPersistedTabSession();
    this.restoredFromReload = false;
    this.roomCode = '';
    this.lobbyPlayers = [];
    this.gameState = null;
    this.remoteRoom = null;
    this.chatMessages = [];
    this.nextChatId = 1;
    this.status = 'idle';
    this.error = null;
    this.emit();
  }

  private appendChatFromPlayer(playerId: string, rawText: string): void {
    const clean = rawText.trim().slice(0, 160);
    if (!clean) return;
    const gamePlayer = this.gameState?.players.find((p) => p.id === playerId);
    const lobbyPlayer = this.lobbyPlayers.find((p) => p.id === playerId);
    const playerName = gamePlayer?.name ?? lobbyPlayer?.name ?? this.myName ?? 'Giocatore';
    const playerColor: PlayerColorId = gamePlayer?.color ?? lobbyPlayer?.color ?? 'rosso';
    this.chatMessages = [
      ...this.chatMessages,
      {
        id: this.nextChatId++,
        playerId,
        playerName,
        playerColor,
        text: clean,
        timestamp: Date.now(),
      },
    ].slice(-MAX_CHAT_MESSAGES);
    this.broadcastState();
  }

  private hasActiveConnectionFor(playerId: string): boolean {
    for (const entry of this.clientConns.values()) {
      if (entry.playerId === playerId && entry.conn.open) {
        return true;
      }
    }
    return false;
  }

  private handleClientDisconnect(conn: DataConnection): void {
    const entry = this.clientConns.get(conn);
    if (!entry) return;
    this.clientConns.delete(conn);
    if (entry.playerId && !this.hasActiveConnectionFor(entry.playerId)) {
      this.markPlayerConnection(entry.playerId, false);
    }
  }

  private appendSystemLog(text: string): void {
    if (!this.gameState) return;
    this.gameState = {
      ...this.gameState,
      log: [
        {
          id: this.gameState.nextEventId,
          text,
          tone: 'system' as const,
          timestamp: Date.now(),
        },
        ...this.gameState.log,
      ].slice(0, 20),
      nextEventId: this.gameState.nextEventId + 1,
    };
  }

  // === HOST ONLINE ROOM ===
  hostOnlineRoom(
    playerName: string,
    mode: GameMode = 'missions',
    forcedCode?: string,
    retryCount = 0,
    restored?: { lobbyPlayers: LobbyPlayer[]; gameState: GameState | null; chatMessages?: ChatMessage[] },
  ): void {
    this.cleanupNetwork();
    const cleanName = playerName.trim().slice(0, 18) || 'Giocatore 1';
    savePlayerName(cleanName);

    this.kind = 'online-host';
    this.myName = cleanName;
    this.mode = mode;
    this.roomCode = (forcedCode || generateRoomCode()).toUpperCase();
    this.gameState = restored ? restored.gameState : null;
    this.remoteRoom = null;
    if (restored?.chatMessages) {
      this.chatMessages = restored.chatMessages.slice(-MAX_CHAT_MESSAGES);
      this.nextChatId = this.chatMessages.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    } else if (!restored) {
      this.chatMessages = [];
      this.nextChatId = 1;
    }
    this.status = restored ? 'reconnecting' : 'connecting';
    this.error = null;
    this.lobbyPlayers =
      restored && restored.lobbyPlayers.length > 0
        ? restored.lobbyPlayers
        : [
            {
              id: this.myPlayerId,
              name: cleanName,
              color: 'rosso',
              isBot: false,
              isHost: true,
              connected: true,
              ready: true,
            },
          ];
    if (!restored) {
      this.restoredFromReload = false;
    }
    this.persistTabSession();
    this.emit();

    const peerId = `${PEER_PREFIX}${this.roomCode}`;
    const peer = new Peer(peerId, {
      debug: 0,
      config: STUN_CONFIG,
    });
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.status = 'connected';
      this.error = null;
      this.emit();
      this.scheduleBotTurnIfNeeded();
    });

    peer.on('connection', (conn) => {
      if (this.peer !== peer) return;
      this.clientConns.set(conn, { conn, playerId: null, lastSeen: Date.now() });

      conn.on('data', (raw) => {
        const entry = this.clientConns.get(conn);
        if (entry) entry.lastSeen = Date.now();
        this.handleClientMessage(conn, raw as ClientToHostMessage);
      });

      conn.on('close', () => {
        this.handleClientDisconnect(conn);
      });

      conn.on('error', () => {
        if (!conn.open) {
          this.handleClientDisconnect(conn);
        }
      });
    });

    peer.on('disconnected', () => {
      if (this.peer === peer && !peer.destroyed) {
        const hasLiveChannels = Array.from(this.clientConns.values()).some((e) => e.conn.open);
        if (!hasLiveChannels && !this.gameState) {
          this.status = 'reconnecting';
          this.emit();
        }
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      }
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id') {
        // When restoring after Host F5, PeerJS cloud may take ~1-2s to release the previous peer ID:
        // retry claiming the exact same room code without dropping the restored match!
        if (forcedCode && retryCount < 6) {
          this.status = 'reconnecting';
          this.emit();
          const snapLobby = this.lobbyPlayers.map((p) => ({ ...p }));
          const snapGame = this.gameState;
          const snapChat = this.chatMessages.map((m) => ({ ...m }));
          this.hostRetryTimer = window.setTimeout(() => {
            this.hostRetryTimer = null;
            this.hostOnlineRoom(cleanName, mode, forcedCode, retryCount + 1, {
              lobbyPlayers: snapLobby,
              gameState: snapGame,
              chatMessages: snapChat,
            });
          }, 1200);
          return;
        }
        if (!forcedCode && retryCount < 3) {
          this.hostOnlineRoom(cleanName, mode, undefined, retryCount + 1);
          return;
        }
      }
      this.status = 'error';
      this.error =
        err.type === 'network' || err.type === 'server-error'
          ? 'Connessione al server P2P non riuscita. Verifica internet e riprova.'
          : `Errore stanza: ${err.message || err.type}`;
      this.emit();
    });

    // Periodic sweep on host to detect silent 4G/5G NAT drops
    this.hostSweepTimer = window.setInterval(() => {
      const now = Date.now();
      for (const [conn, entry] of Array.from(this.clientConns.entries())) {
        if (!conn.open || now - entry.lastSeen > HOST_STALE_TIMEOUT_MS) {
          this.handleClientDisconnect(conn);
          try {
            conn.close();
          } catch {
            // ignore
          }
        }
      }
    }, HOST_STALE_SWEEP_MS);

    // Release PeerJS signaling ID immediately on F5/reload so the reloaded Host tab reclaims it cleanly
    this.pageHideHandler = () => {
      this.persistTabSession();
      try {
        this.peer?.destroy();
      } catch {
        // ignore
      }
    };
    window.addEventListener('pagehide', this.pageHideHandler);

    const tryHostReconnect = () => {
      if (this.peer && this.peer.disconnected && !this.peer.destroyed) {
        try {
          this.peer.reconnect();
        } catch {
          // ignore
        }
      }
    };

    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible') {
        tryHostReconnect();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    this.onlineHandler = () => {
      tryHostReconnect();
    };
    window.addEventListener('online', this.onlineHandler);
  }

  private markPlayerConnection(playerId: string, connected: boolean): void {
    const lp = this.lobbyPlayers.find((p) => p.id === playerId);
    let changed = false;
    if (lp && lp.connected !== connected) {
      lp.connected = connected;
      changed = true;
    }
    if (this.gameState) {
      const gp = this.gameState.players.find((p) => p.id === playerId);
      if (gp && gp.connected !== connected) {
        gp.connected = connected;
        changed = true;
      }
    }
    if (changed) {
      this.broadcastState();
    }
  }

  private sendError(conn: DataConnection, message: string): void {
    if (!conn.open) return;
    const msg: HostToClientMessage = { type: 'ERROR', message };
    try {
      conn.send(msg);
    } catch {
      // ignore
    }
  }

  private handleClientMessage(conn: DataConnection, msg: ClientToHostMessage): void {
    if (!msg || typeof msg !== 'object') return;
    const entry = this.clientConns.get(conn);
    if (!entry) return;

    if (msg.type === 'PING') {
      if (conn.open) {
        try {
          conn.send({ type: 'PONG' } satisfies HostToClientMessage);
        } catch {
          // ignore
        }
      }
      return;
    }

    if (msg.type === 'JOIN') {
      // Close and remove any stale connection for this same playerId BEFORE binding the new one
      for (const [otherConn, otherEntry] of Array.from(this.clientConns.entries())) {
        if (otherConn !== conn && otherEntry.playerId === msg.playerId) {
          this.clientConns.delete(otherConn);
          try {
            otherConn.close();
          } catch {
            // ignore
          }
        }
      }
      entry.playerId = msg.playerId;

      const existing = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (existing) {
        existing.connected = true;
        if (!this.gameState && msg.name.trim()) {
          existing.name = msg.name.trim().slice(0, 18);
        }
        if (this.gameState) {
          const gp = this.gameState.players.find((p) => p.id === msg.playerId);
          if (gp) {
            gp.connected = true;
            if (gp.botTakeover) {
              gp.botTakeover = false;
              this.appendSystemLog(`👤 ${gp.name} si è riconnesso e riprende il controllo.`);
            }
          }
        }
        this.broadcastState();
        return;
      }

      if (this.gameState) {
        this.sendError(conn, 'Partita già iniziata: non ci sono posti liberi.');
        return;
      }

      if (this.lobbyPlayers.length >= MAX_PLAYERS) {
        // Replace a bot if present, otherwise full
        const botIdx = this.lobbyPlayers.findIndex((p) => p.isBot);
        if (botIdx >= 0) {
          this.lobbyPlayers.splice(botIdx, 1);
        } else {
          this.sendError(conn, `La stanza è già piena (massimo ${MAX_PLAYERS} giocatori).`);
          return;
        }
      }

      this.lobbyPlayers.push({
        id: msg.playerId,
        name: msg.name.trim().slice(0, 18) || `Giocatore ${this.lobbyPlayers.length + 1}`,
        color: this.nextAvailableColor(),
        isBot: false,
        isHost: false,
        connected: true,
        ready: true,
      });
      this.broadcastState();
      return;
    }

    // Verify sender owns this DataConnection for all subsequent commands
    if (!entry.playerId || entry.playerId !== msg.playerId) {
      return;
    }

    if (msg.type === 'SET_COLOR') {
      if (this.gameState) return;
      if (!PLAYER_COLORS.some((c) => c.id === msg.color)) return;
      const target = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (!target) return;
      const occupant = this.lobbyPlayers.find((p) => p.color === msg.color && p.id !== msg.playerId);
      if (occupant) {
        this.sendError(conn, `Il colore è già stato scelto da ${occupant.name}.`);
        return;
      }
      target.color = msg.color;
      this.broadcastState();
      return;
    }

    if (msg.type === 'TOGGLE_READY') {
      if (this.gameState) return;
      const target = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (target && !target.isHost) {
        target.ready = !target.ready;
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'CHAT') {
      this.appendChatFromPlayer(msg.playerId, msg.text);
      return;
    }

    if (msg.type === 'ACTION') {
      if (!this.gameState) return;
      const gp = this.gameState.players.find((p) => p.id === msg.playerId);
      if (gp?.botTakeover) {
        this.sendError(conn, "L'host ha attivato temporaneamente il Bot IA sul tuo posto.");
        return;
      }
      const res = applyAction(this.gameState, msg.playerId, msg.action);
      if (res.error) {
        this.sendError(conn, res.error);
        return;
      }
      this.gameState = res.state;
      this.broadcastState();
    }
  }

  // === JOIN ONLINE ROOM (CLIENT) ===
  joinOnlineRoom(rawCode: string, playerName: string, initialRemoteRoom: RoomState | null = null): void {
    this.cleanupNetwork();
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code.length < 4) {
      this.status = 'error';
      this.error = 'Inserisci un codice stanza valido di 4 caratteri.';
      this.emit();
      return;
    }
    const cleanName = playerName.trim().slice(0, 18) || 'Giocatore';
    savePlayerName(cleanName);

    this.kind = 'online-client';
    this.myName = cleanName;
    this.roomCode = code;
    this.remoteRoom = initialRemoteRoom;
    this.status = initialRemoteRoom ? 'reconnecting' : 'connecting';
    this.error = null;
    this.reconnectAttempt = 0;
    if (!initialRemoteRoom) {
      this.restoredFromReload = false;
    }
    this.persistTabSession();
    this.emit();

    const peer = new Peer({
      debug: 0,
      config: STUN_CONFIG,
    });
    this.peer = peer;

    const scheduleReconnect = () => {
      if (this.kind !== 'online-client' || !this.roomCode || this.peer !== peer) return;
      if (this.reconnectTimer !== null) return;
      const delay =
        RECONNECT_BACKOFF_MS[Math.min(this.reconnectAttempt, RECONNECT_BACKOFF_MS.length - 1)];
      this.reconnectAttempt += 1;
      this.status = 'reconnecting';
      this.emit();
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        connectToHost();
      }, delay);
    };

    const connectToHost = () => {
      if (this.peer !== peer || peer.destroyed || this.kind !== 'online-client' || !this.roomCode) {
        return;
      }
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (peer.disconnected) {
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
        scheduleReconnect();
        return;
      }

      // Close stale previous hostConn before opening a fresh channel
      if (this.hostConn) {
        const prev = this.hostConn;
        this.hostConn = null;
        try {
          prev.close();
        } catch {
          // ignore
        }
      }

      const conn = peer.connect(`${PEER_PREFIX}${this.roomCode}`, {
        reliable: true,
        serialization: 'json',
      });
      this.hostConn = conn;

      const timeoutId = window.setTimeout(() => {
        if (this.hostConn !== conn) return;
        if (this.status === 'connecting' && !this.remoteRoom) {
          this.status = 'error';
          this.error = `Impossibile raggiungere la stanza ${this.roomCode}. Controlla che l'host sia online e il codice sia corretto.`;
          this.emit();
        } else if (!conn.open) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          scheduleReconnect();
        }
      }, 12_000);

      conn.on('open', () => {
        if (this.hostConn !== conn) return;
        window.clearTimeout(timeoutId);
        this.reconnectAttempt = 0;
        this.lastHostActivityAt = Date.now();
        this.status = 'connected';
        this.error = null;
        conn.send({
          type: 'JOIN',
          playerId: this.myPlayerId,
          name: this.myName,
        } satisfies ClientToHostMessage);
        this.emit();
      });

      conn.on('data', (raw) => {
        if (this.hostConn !== conn) return;
        this.lastHostActivityAt = Date.now();
        const msg = raw as HostToClientMessage;
        if (msg.type === 'PONG') {
          return;
        }
        if (msg.type === 'STATE') {
          this.remoteRoom = msg.room;
          this.status = 'connected';
          this.error = null;
          this.persistTabSession();
          this.emit();
        } else if (msg.type === 'ERROR') {
          this.error = msg.message;
          this.emit();
        }
      });

      conn.on('close', () => {
        window.clearTimeout(timeoutId);
        if (this.hostConn !== conn) return;
        this.hostConn = null;
        scheduleReconnect();
      });

      conn.on('error', () => {
        window.clearTimeout(timeoutId);
        if (this.hostConn !== conn) return;
        // Do not tear down an open WebRTC channel on transient non-fatal warnings
        if (conn.open) return;
        if (this.status === 'connecting' && !this.remoteRoom) {
          this.status = 'error';
          this.error = `Stanza ${this.roomCode} non trovata o non raggiungibile.`;
          this.emit();
        } else {
          scheduleReconnect();
        }
      });
    };

    // Active client keepalive PING/PONG to prevent 4G/5G CGNAT idle drops
    this.keepaliveTimer = window.setInterval(() => {
      if (this.kind !== 'online-client' || this.peer !== peer) return;
      const conn = this.hostConn;
      if (conn && conn.open) {
        if (
          this.lastHostActivityAt > 0 &&
          Date.now() - this.lastHostActivityAt > PONG_TIMEOUT_MS
        ) {
          // Channel is a silent zombie: force clean reconnect
          this.hostConn = null;
          try {
            conn.close();
          } catch {
            // ignore
          }
          scheduleReconnect();
          return;
        }
        try {
          conn.send({ type: 'PING', playerId: this.myPlayerId } satisfies ClientToHostMessage);
        } catch {
          scheduleReconnect();
        }
      }
    }, PING_INTERVAL_MS);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      connectToHost();
    });

    peer.on('disconnected', () => {
      if (this.peer === peer && !peer.destroyed) {
        // If our direct LAN/WebRTC DataChannel to the host is still open, keep playing smoothly
        // and only reconnect the signaling WebSocket silently in the background!
        if (!this.hostConn?.open) {
          this.status = 'reconnecting';
          this.emit();
        }
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      }
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'peer-unavailable' && !this.remoteRoom) {
        this.status = 'error';
        this.error = `Nessuna stanza attiva con codice ${this.roomCode}. Verifica il codice con chi ha creato la partita.`;
        this.emit();
      } else if (!this.remoteRoom) {
        this.status = 'error';
        this.error = `Errore di rete P2P: ${err.message || err.type}`;
        this.emit();
      } else {
        scheduleReconnect();
      }
    });

    const probeOrReconnect = () => {
      if (this.kind !== 'online-client' || this.peer !== peer) return;
      if (this.hostConn && this.hostConn.open) {
        try {
          this.hostConn.send({
            type: 'PING',
            playerId: this.myPlayerId,
          } satisfies ClientToHostMessage);
        } catch {
          connectToHost();
        }
      } else {
        this.reconnectAttempt = 0;
        this.status = 'reconnecting';
        this.emit();
        connectToHost();
      }
    };

    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible') {
        probeOrReconnect();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    this.onlineHandler = () => {
      probeOrReconnect();
    };
    window.addEventListener('online', this.onlineHandler);

    this.pageHideHandler = () => {
      this.persistTabSession();
      try {
        this.hostConn?.close();
        this.peer?.destroy();
      } catch {
        // ignore
      }
    };
    window.addEventListener('pagehide', this.pageHideHandler);
  }

  retryReconnect(): void {
    if (this.kind === 'online-client' && this.roomCode) {
      this.joinOnlineRoom(this.roomCode, this.myName || 'Giocatore', this.remoteRoom);
    } else if (this.kind === 'online-host' && this.peer && this.peer.disconnected && !this.peer.destroyed) {
      try {
        this.peer.reconnect();
      } catch {
        // ignore
      }
    }
  }

  // === LOCAL / PASS-AND-PLAY OR VS BOT ===
  startLocalLobby(playerName: string, humanCount: number, botCount: number, mode: GameMode): void {
    this.cleanupNetwork();
    const cleanName = playerName.trim().slice(0, 18) || 'Comandante 1';
    savePlayerName(cleanName);

    this.kind = 'local';
    this.myName = cleanName;
    this.roomCode = 'LOCALE';
    this.mode = mode;
    this.status = 'connected';
    this.error = null;
    this.remoteRoom = null;
    this.chatMessages = [];
    this.nextChatId = 1;
    this.restoredFromReload = false;

    const totalHumans = Math.max(1, Math.min(MAX_PLAYERS, humanCount));
    const totalBots = Math.max(0, Math.min(MAX_PLAYERS - totalHumans, botCount));

    const players: LobbyPlayer[] = [];
    for (let i = 0; i < totalHumans; i++) {
      players.push({
        id: i === 0 ? this.myPlayerId : `local_p_${i + 1}`,
        name: i === 0 ? cleanName : `Giocatore ${i + 1}`,
        color: PLAYER_COLORS[players.length].id,
        isBot: false,
        isHost: i === 0,
        connected: true,
        ready: true,
      });
    }
    for (let b = 0; b < totalBots; b++) {
      players.push({
        id: `bot_${b + 1}`,
        name: BOT_NAMES[b % BOT_NAMES.length],
        color: PLAYER_COLORS[players.length].id,
        isBot: true,
        isHost: false,
        connected: true,
        ready: true,
      });
    }

    this.lobbyPlayers = players;
    this.gameState = createInitialGameState(this.lobbyPlayers, this.mode);
    this.broadcastState();
  }

  // === LOBBY CONTROLS ===
  setGameMode(mode: GameMode): void {
    if (this.kind === 'online-client' || this.gameState) return;
    this.mode = mode;
    this.broadcastState();
  }

  addBot(): void {
    if (this.kind === 'online-client' || this.gameState) return;
    if (this.lobbyPlayers.length >= MAX_PLAYERS) return;
    const botIndex = this.lobbyPlayers.filter((p) => p.isBot).length;
    this.lobbyPlayers.push({
      id: `bot_${Date.now()}_${botIndex}`,
      name: BOT_NAMES[botIndex % BOT_NAMES.length],
      color: this.nextAvailableColor(),
      isBot: true,
      isHost: false,
      connected: true,
      ready: true,
    });
    this.broadcastState();
  }

  removePlayer(playerId: string): void {
    if (this.kind === 'online-client' || this.gameState) return;
    if (playerId === this.myPlayerId) return;
    this.lobbyPlayers = this.lobbyPlayers.filter((p) => p.id !== playerId);
    for (const [conn, entry] of Array.from(this.clientConns.entries())) {
      if (entry.playerId === playerId) {
        this.sendError(conn, "Sei stato rimosso dalla stanza dall'host.");
        this.clientConns.delete(conn);
        try {
          conn.close();
        } catch {
          // ignore
        }
      }
    }
    this.broadcastState();
  }

  selectColor(color: PlayerColorId): void {
    if (this.kind === 'online-client') {
      const taken = this.remoteRoom?.lobbyPlayers.find(
        (p) => p.color === color && p.id !== this.myPlayerId,
      );
      if (taken) {
        this.error = `Il colore è già stato scelto da ${taken.name}.`;
        this.emit();
        return;
      }
      this.hostConn?.send({
        type: 'SET_COLOR',
        playerId: this.myPlayerId,
        color,
      } satisfies ClientToHostMessage);
      return;
    }
    if (this.gameState) return;
    const target = this.lobbyPlayers.find((p) => p.id === this.myPlayerId);
    if (!target) return;
    const occupant = this.lobbyPlayers.find((p) => p.color === color && p.id !== this.myPlayerId);
    if (occupant) {
      this.error = `Il colore è già stato scelto da ${occupant.name}.`;
      this.emit();
      return;
    }
    this.error = null;
    target.color = color;
    this.broadcastState();
  }

  startGame(): void {
    if (this.kind === 'online-client') return;
    if (this.lobbyPlayers.length < 2) {
      this.error = 'Servono almeno 2 giocatori (puoi aggiungere anche un Bot).';
      this.emit();
      return;
    }
    this.error = null;
    this.gameState = createInitialGameState(this.lobbyPlayers, this.mode);
    this.broadcastState();
  }

  restartGame(): void {
    if (this.kind === 'online-client') return;
    this.error = null;
    this.gameState = createInitialGameState(this.lobbyPlayers, this.mode);
    this.broadcastState();
  }

  // Host can toggle temporary Bot AI takeover for any disconnected/AFK human player so a 4p match never deadlocks
  togglePlayerBotTakeover(playerId: string): void {
    if (this.kind === 'online-client' || !this.gameState || this.gameState.phase === 'GAME_OVER') {
      return;
    }
    if (this.kind === 'online-host' && playerId === this.myPlayerId) return;
    const target = this.gameState.players.find((p) => p.id === playerId);
    if (!target || target.isBot || target.eliminated) return;

    const nextVal = !target.botTakeover;
    target.botTakeover = nextVal;
    this.appendSystemLog(
      nextVal
        ? `🤖 L'host ha attivato il Bot IA al posto di ${target.name}.`
        : `👤 ${target.name} riprende il controllo umano delle sue armate.`,
    );
    this.broadcastState();
  }

  // === GAMEPLAY ACTION DISPATCH ===
  dispatchAction(action: PlayerAction): void {
    this.error = null;
    if (this.kind === 'online-client') {
      if (!this.hostConn || !this.hostConn.open) {
        this.error = 'Connessione persa con l’host. Riconnessione in corso...';
        this.emit();
        return;
      }
      this.hostConn.send({
        type: 'ACTION',
        playerId: this.myPlayerId,
        action,
      } satisfies ClientToHostMessage);
      return;
    }

    if (!this.gameState) return;
    const actorId =
      this.kind === 'local'
        ? this.gameState.players[this.gameState.currentPlayerIndex]?.id
        : this.myPlayerId;
    if (!actorId) return;

    const res = applyAction(this.gameState, actorId, action);
    if (res.error) {
      this.error = res.error;
      this.emit();
      return;
    }
    this.gameState = res.state;
    this.broadcastState();
  }

  // === ROOM CHAT ===
  sendChatMessage(text: string): void {
    const clean = text.trim().slice(0, 160);
    if (!clean) return;
    if (this.kind === 'online-client') {
      if (!this.hostConn || !this.hostConn.open) {
        this.error = 'Connessione persa con l’host. Impossibile inviare in chat.';
        this.emit();
        return;
      }
      this.hostConn.send({
        type: 'CHAT',
        playerId: this.myPlayerId,
        text: clean,
      } satisfies ClientToHostMessage);
      return;
    }
    const senderId = this.kind === 'local' ? this.getLocalViewerId() : this.myPlayerId;
    this.appendChatFromPlayer(senderId, clean);
  }

  clearError(): void {
    this.error = null;
    this.emit();
  }
}
