import type { ZoneId } from '../data/cagliariMap';

export const MAX_PLAYERS = 6;

export type PlayerColorId = 'rosso' | 'blu' | 'oro' | 'verde' | 'viola' | 'nero';

export interface PlayerColorDef {
  id: PlayerColorId;
  name: string;
  fill: string;
  dark: string;
  light: string;
  text: string;
}

export const PLAYER_COLORS: PlayerColorDef[] = [
  {
    id: 'rosso',
    name: 'Rosso Cagliari',
    fill: '#C82838',
    dark: '#8C1723',
    light: '#FDE8EA',
    text: '#FFFFFF',
  },
  {
    id: 'blu',
    name: 'Blu Tirreno',
    fill: '#1B5AA8',
    dark: '#10396E',
    light: '#E6F0FC',
    text: '#FFFFFF',
  },
  {
    id: 'oro',
    name: 'Oro Bastione',
    fill: '#D4830A',
    dark: '#8E5502',
    light: '#FEF4E2',
    text: '#FFFFFF',
  },
  {
    id: 'verde',
    name: 'Verde Molentargius',
    fill: '#1E8254',
    dark: '#115435',
    light: '#E4F7EE',
    text: '#FFFFFF',
  },
  {
    id: 'viola',
    name: 'Viola Fenicottero',
    fill: '#7C3AED',
    dark: '#5321A8',
    light: '#F3EBFF',
    text: '#FFFFFF',
  },
  {
    id: 'nero',
    name: 'Nero Nuraghe',
    fill: '#2A303C',
    dark: '#12161E',
    light: '#E5E7EB',
    text: '#FFFFFF',
  },
];

export const COLOR_BY_ID: Record<PlayerColorId, PlayerColorDef> = Object.fromEntries(
  PLAYER_COLORS.map((c) => [c.id, c]),
) as Record<PlayerColorId, PlayerColorDef>;

export type CardSymbol = 'fante' | 'cavaliere' | 'cannone' | 'jolly';

export interface TerritoryCard {
  id: string;
  territoryId: string | null; // null for jolly
  symbol: CardSymbol;
  label: string;
}

export type MissionType =
  | 'domination'
  | 'zones'
  | 'territories_count'
  | 'territories_two_armies'
  | 'eliminate_color';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  requiredZones?: ZoneId[];
  plusExtraZone?: boolean;
  minTerritories?: number;
  minArmiesPerTerritory?: number;
  targetColor?: PlayerColorId;
}

export interface Player {
  id: string;
  name: string;
  color: PlayerColorId;
  isBot: boolean;
  botTakeover?: boolean;
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  eliminatedBy?: string | null;
  missionId: string;
  cards: TerritoryCard[];
}

export interface TerritoryState {
  ownerId: string;
  armies: number;
}

export type TurnPhase = 'REINFORCE' | 'ATTACK' | 'FORTIFY' | 'GAME_OVER';

export interface CombatEvent {
  id: number;
  attackerId: string;
  defenderId: string;
  attackerColor: PlayerColorId;
  defenderColor: PlayerColorId;
  fromId: string;
  toId: string;
  fromArmiesBefore: number;
  toArmiesBefore: number;
  attackerDice: number[];
  defenderDice: number[];
  attackerLosses: number;
  defenderLosses: number;
  conquered: boolean;
  blitzRolls?: number;
  totalAttackerLosses?: number;
  totalDefenderLosses?: number;
  timestamp: number;
}

export interface ReinforceEvent {
  id: number;
  playerId: string;
  playerColor: PlayerColorId;
  territoryId: string;
  amount: number;
  timestamp: number;
}

export interface TrisEvent {
  id: number;
  playerId: string;
  playerName: string;
  playerColor: PlayerColorId;
  cards: TerritoryCard[];
  baseBonus: number;
  territoryBonus: number;
  totalBonus: number;
  comboLabel: string;
  timestamp: number;
}

export interface PendingConquest {
  fromId: string;
  toId: string;
  minMove: number;
  maxMove: number;
}

export interface LogEntry {
  id: number;
  text: string;
  tone: 'info' | 'battle' | 'conquest' | 'system' | 'victory';
  timestamp: number;
}

export type GameMode = 'missions' | 'domination';

export interface GameState {
  id: string;
  mode: GameMode;
  turnNumber: number;
  currentPlayerIndex: number;
  phase: TurnPhase;
  reinforcementsLeft: number;
  midTurnReinforce?: boolean;
  conqueredThisTurn: boolean;
  fortifiedThisTurn: boolean;
  players: Player[];
  territories: Record<string, TerritoryState>;
  deck: TerritoryCard[];
  discard: TerritoryCard[];
  pendingConquest: PendingConquest | null;
  lastCombat: CombatEvent | null;
  lastReinforce: ReinforceEvent | null;
  lastTris: TrisEvent | null;
  winnerId: string | null;
  winReason: string | null;
  startedAt: number;
  endedAt: number | null;
  log: LogEntry[];
  nextEventId: number;
}

// Sanitized view sent over network to a specific player (hides other players' secret missions & card details)
export interface PublicPlayer extends Omit<Player, 'missionId' | 'cards'> {
  cardCount: number;
  missionId: string | null; // only populated for self or when game is over
  cards: TerritoryCard[]; // only populated for self
}

export interface ClientGameView extends Omit<GameState, 'players' | 'deck' | 'discard'> {
  players: PublicPlayer[];
  deckCount: number;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  color: PlayerColorId;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
}

export interface ChatMessage {
  id: number;
  playerId: string;
  playerName: string;
  playerColor: PlayerColorId;
  text: string;
  timestamp: number;
}

export interface RoomState {
  roomCode: string;
  status: 'lobby' | 'playing';
  mode: GameMode;
  lobbyPlayers: LobbyPlayer[];
  game: ClientGameView | null;
  chat: ChatMessage[];
}

export type PlayerAction =
  | { type: 'PLACE_ARMIES'; territoryId: string; amount: number }
  | { type: 'TRADE_CARDS'; cardIds: [string, string, string] }
  | { type: 'ATTACK'; fromId: string; toId: string; diceCount?: number }
  | { type: 'BLITZ_ATTACK'; fromId: string; toId: string }
  | { type: 'CONQUEST_MOVE'; amount: number }
  | { type: 'END_ATTACK_PHASE' }
  | { type: 'FORTIFY'; fromId: string; toId: string; amount: number }
  | { type: 'END_TURN' };

export type ClientToHostMessage =
  | { type: 'JOIN'; playerId: string; name: string }
  | { type: 'SET_COLOR'; playerId: string; color: PlayerColorId }
  | { type: 'TOGGLE_READY'; playerId: string }
  | { type: 'ACTION'; playerId: string; action: PlayerAction }
  | { type: 'CHAT'; playerId: string; text: string }
  | { type: 'PING'; playerId: string };

export type HostToClientMessage =
  | { type: 'STATE'; room: RoomState }
  | { type: 'ERROR'; message: string }
  | { type: 'PONG' };
