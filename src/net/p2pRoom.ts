import Peer, { type DataConnection } from 'peerjs';
import {
  applyAction,
  computeBotAction,
  createInitialGameState,
  sanitizeStateForPlayer,
} from '../game/engine';
import {
  PLAYER_COLORS,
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
}

type Listener = (snapshot: SessionSnapshot) => void;

const BOT_NAMES = ['Bot Casteddu', 'Bot Poetto', 'Bot Bastione', 'Bot Sella'];

export class RoomManager {
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private clientConns = new Map<string, { conn: DataConnection; playerId: string | null }>();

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

  private botTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private listeners = new Set<Listener>();
  private visibilityHandler: (() => void) | null = null;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private getLocalViewerId(): string {
    if (!this.gameState) return this.myPlayerId;
    const active = this.gameState.players[this.gameState.currentPlayerIndex];
    if (active && !active.isBot) return active.id;
    const firstHuman = this.gameState.players.find((p) => !p.isBot);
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
    };
  }

  private broadcastState(): void {
    if (this.kind === 'online-host') {
      for (const entry of this.clientConns.values()) {
        if (entry.conn.open && entry.playerId) {
          const msg: HostToClientMessage = {
            type: 'STATE',
            room: this.buildRoomStateFor(entry.playerId),
          };
          try {
            entry.conn.send(msg);
          } catch {
            // ignore broken pipe; close event will handle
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
    if (!current || !current.isBot || current.eliminated) return;

    this.botTimer = window.setTimeout(() => {
      if (!this.gameState) return;
      const cur = this.gameState.players[this.gameState.currentPlayerIndex];
      if (!cur || !cur.isBot) return;
      const action = computeBotAction(this.gameState);
      if (action) {
        const res = applyAction(this.gameState, cur.id, action);
        this.gameState = res.state;
        this.broadcastState();
      }
    }, 520);
  }

  private cleanupNetwork(): void {
    this.clearBotTimer();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.hostConn?.close();
    this.hostConn = null;
    for (const entry of this.clientConns.values()) {
      entry.conn.close();
    }
    this.clientConns.clear();
    this.peer?.destroy();
    this.peer = null;
  }

  leaveRoom(): void {
    this.cleanupNetwork();
    this.roomCode = '';
    this.lobbyPlayers = [];
    this.gameState = null;
    this.remoteRoom = null;
    this.status = 'idle';
    this.error = null;
    this.emit();
  }

  // === HOST ONLINE ROOM ===
  hostOnlineRoom(playerName: string, mode: GameMode = 'missions', forcedCode?: string): void {
    this.cleanupNetwork();
    const cleanName = playerName.trim().slice(0, 18) || 'Giocatore 1';
    savePlayerName(cleanName);

    this.kind = 'online-host';
    this.myName = cleanName;
    this.mode = mode;
    this.roomCode = (forcedCode || generateRoomCode()).toUpperCase();
    this.gameState = null;
    this.remoteRoom = null;
    this.status = 'connecting';
    this.error = null;
    this.lobbyPlayers = [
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
    this.emit();

    const peerId = `${PEER_PREFIX}${this.roomCode}`;
    const peer = new Peer(peerId, {
      debug: 0,
      config: STUN_CONFIG,
    });
    this.peer = peer;

    peer.on('open', () => {
      this.status = 'connected';
      this.error = null;
      this.emit();
    });

    peer.on('connection', (conn) => {
      this.clientConns.set(conn.peer, { conn, playerId: null });

      conn.on('data', (raw) => {
        this.handleClientMessage(conn, raw as ClientToHostMessage);
      });

      conn.on('close', () => {
        const entry = this.clientConns.get(conn.peer);
        this.clientConns.delete(conn.peer);
        if (entry?.playerId) {
          this.markPlayerConnection(entry.playerId, false);
        }
      });

      conn.on('error', () => {
        const entry = this.clientConns.get(conn.peer);
        this.clientConns.delete(conn.peer);
        if (entry?.playerId) {
          this.markPlayerConnection(entry.playerId, false);
        }
      });
    });

    peer.on('disconnected', () => {
      if (this.peer && !this.peer.destroyed) {
        this.status = 'reconnecting';
        this.emit();
        try {
          this.peer.reconnect();
        } catch {
          // ignore
        }
      }
    });

    peer.on('error', (err) => {
      if (err.type === 'unavailable-id' && !forcedCode) {
        // Collision on random 4-letter code; regenerate automatically!
        this.hostOnlineRoom(cleanName, mode, generateRoomCode());
        return;
      }
      this.status = 'error';
      this.error =
        err.type === 'network' || err.type === 'server-error'
          ? 'Connessione al server P2P non riuscita. Verifica internet e riprova.'
          : `Errore stanza: ${err.message || err.type}`;
      this.emit();
    });

    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible' && this.peer && this.peer.disconnected && !this.peer.destroyed) {
        try {
          this.peer.reconnect();
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private markPlayerConnection(playerId: string, connected: boolean): void {
    const lp = this.lobbyPlayers.find((p) => p.id === playerId);
    if (lp) lp.connected = connected;
    if (this.gameState) {
      const gp = this.gameState.players.find((p) => p.id === playerId);
      if (gp) gp.connected = connected;
    }
    this.broadcastState();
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

    if (msg.type === 'PING') {
      if (conn.open) conn.send({ type: 'PONG' } satisfies HostToClientMessage);
      return;
    }

    if (msg.type === 'JOIN') {
      const entry = this.clientConns.get(conn.peer);
      if (entry) entry.playerId = msg.playerId;

      const existing = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (existing) {
        existing.connected = true;
        if (!this.gameState && msg.name.trim()) {
          existing.name = msg.name.trim().slice(0, 18);
        }
        if (this.gameState) {
          const gp = this.gameState.players.find((p) => p.id === msg.playerId);
          if (gp) gp.connected = true;
        }
        this.broadcastState();
        return;
      }

      if (this.gameState) {
        this.sendError(conn, 'Partita già iniziata: non ci sono posti liberi.');
        return;
      }

      if (this.lobbyPlayers.length >= 4) {
        // Replace a bot if present, otherwise full
        const botIdx = this.lobbyPlayers.findIndex((p) => p.isBot);
        if (botIdx >= 0) {
          this.lobbyPlayers.splice(botIdx, 1);
        } else {
          this.sendError(conn, 'La stanza è già piena (massimo 4 giocatori).');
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

    if (msg.type === 'SET_COLOR') {
      if (this.gameState) return;
      const target = this.lobbyPlayers.find((p) => p.id === msg.playerId);
      if (!target) return;
      const occupant = this.lobbyPlayers.find((p) => p.color === msg.color && p.id !== msg.playerId);
      if (occupant) {
        occupant.color = target.color;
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

    if (msg.type === 'ACTION') {
      if (!this.gameState) return;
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
  joinOnlineRoom(rawCode: string, playerName: string): void {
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
    this.remoteRoom = null;
    this.status = 'connecting';
    this.error = null;
    this.emit();

    const peer = new Peer({
      debug: 0,
      config: STUN_CONFIG,
    });
    this.peer = peer;

    const connectToHost = () => {
      if (!this.peer || this.peer.destroyed) return;
      const conn = this.peer.connect(`${PEER_PREFIX}${this.roomCode}`, {
        reliable: true,
      });
      this.hostConn = conn;

      const timeoutId = window.setTimeout(() => {
        if (this.status === 'connecting') {
          this.status = 'error';
          this.error = `Impossibile raggiungere la stanza ${this.roomCode}. Controlla che l'host sia online e il codice sia corretto.`;
          this.emit();
        }
      }, 12000);

      conn.on('open', () => {
        window.clearTimeout(timeoutId);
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
        const msg = raw as HostToClientMessage;
        if (msg.type === 'STATE') {
          this.remoteRoom = msg.room;
          this.status = 'connected';
          this.error = null;
          this.emit();
        } else if (msg.type === 'ERROR') {
          this.error = msg.message;
          this.emit();
        }
      });

      conn.on('close', () => {
        window.clearTimeout(timeoutId);
        if (this.kind === 'online-client' && this.roomCode) {
          this.status = 'reconnecting';
          this.emit();
          this.reconnectTimer = window.setTimeout(() => {
            connectToHost();
          }, 2200);
        }
      });

      conn.on('error', () => {
        window.clearTimeout(timeoutId);
        if (this.status === 'connecting') {
          this.status = 'error';
          this.error = `Stanza ${this.roomCode} non trovata o non raggiungibile.`;
          this.emit();
        }
      });
    };

    peer.on('open', () => {
      connectToHost();
    });

    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        this.status = 'error';
        this.error = `Nessuna stanza attiva con codice ${this.roomCode}. Verifica il codice con chi ha creato la partita.`;
      } else {
        this.status = 'error';
        this.error = `Errore di rete P2P: ${err.message || err.type}`;
      }
      this.emit();
    });

    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible' && this.kind === 'online-client') {
        if (!this.hostConn || !this.hostConn.open) {
          this.status = 'reconnecting';
          this.emit();
          connectToHost();
        }
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  // === LOCAL / PASS-AND-PLAY OR VS BOT ===
  startLocalLobby(playerName: string, humanCount: number, botCount: number, mode: GameMode): void {
    this.cleanupNetwork();
    const cleanName = playerName.trim().slice(0, 18) || 'Comandante 1';
    savePlayerName(cleanName);

    this.kind = 'local';
    this.roomCode = 'LOCALE';
    this.mode = mode;
    this.status = 'connected';
    this.error = null;
    this.remoteRoom = null;

    const totalHumans = Math.max(1, Math.min(4, humanCount));
    const totalBots = Math.max(0, Math.min(4 - totalHumans, botCount));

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
    if (this.lobbyPlayers.length >= 4) return;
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
    this.broadcastState();
  }

  selectColor(color: PlayerColorId): void {
    if (this.kind === 'online-client') {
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
    if (occupant) occupant.color = target.color;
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

  clearError(): void {
    this.error = null;
    this.emit();
  }
}
