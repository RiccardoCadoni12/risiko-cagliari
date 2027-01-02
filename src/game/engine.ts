import {
  TERRITORIES,
  TERRITORY_BY_ID,
  ZONES,
  ZONE_TERRITORIES,
  type ZoneId,
} from '../data/cagliariMap';
import {
  COLOR_BY_ID,
  type CardSymbol,
  type ClientGameView,
  type CombatEvent,
  type GameMode,
  type GameState,
  type LobbyPlayer,
  type MissionDef,
  type Player,
  type PlayerAction,
  type TerritoryCard,
} from './types';

export const MISSIONS: MissionDef[] = [
  {
    id: 'golfo_angeli',
    title: 'Re del Golfo degli Angeli',
    description: 'Conquista Cagliari — Centro & Colli, Capoterra e Costa Sud-Est & Villasimius.',
    type: 'zones',
    requiredZones: ['cagliari_centro', 'capoterra', 'villasimius'],
  },
  {
    id: 'asse_metropolitano',
    title: 'Asse Metropolitano',
    description: "Conquista Quartu Sant'Elena, Sestu, Quartucciu e Capoterra.",
    type: 'zones',
    requiredZones: ['quartu', 'sestu', 'quartucciu', 'capoterra'],
  },
  {
    id: 'signore_coste',
    title: 'Signore delle Coste',
    description: "Conquista Quartu Sant'Elena, Costa Sud-Est & Villasimius e Cagliari — Pirri & Poetto.",
    type: 'zones',
    requiredZones: ['quartu', 'villasimius', 'cagliari_est_nord'],
  },
  {
    id: 'sestu_bastione',
    title: 'Da Sestu al Bastione',
    description: 'Conquista Cagliari — Centro & Colli, Sestu e Quartucciu.',
    type: 'zones',
    requiredZones: ['cagliari_centro', 'sestu', 'quartucciu'],
  },
  {
    id: 'rotta_capo_carbonara',
    title: 'Rotta di Capo Carbonara',
    description: 'Conquista Cagliari — Pirri & Poetto, Costa Sud-Est & Villasimius e Capoterra.',
    type: 'zones',
    requiredZones: ['cagliari_est_nord', 'villasimius', 'capoterra'],
  },
  {
    id: 'casteddu_quartu',
    title: 'Cuore di Casteddu',
    description: "Conquista Cagliari — Centro & Colli e Quartu Sant'Elena.",
    type: 'zones',
    requiredZones: ['cagliari_centro', 'quartu'],
  },
  {
    id: 'costa_orientale',
    title: 'Dominio della Costa Orientale',
    description: "Conquista Quartu Sant'Elena, Costa Sud-Est & Villasimius, Quartucciu più 1 altro continente.",
    type: 'zones',
    requiredZones: ['quartu', 'villasimius', 'quartucciu'],
    plusExtraZone: true,
  },
  {
    id: 'hinterland_poetto',
    title: 'Da Sestu al Poetto',
    description: 'Conquista Cagliari — Pirri & Poetto, Sestu e Quartucciu.',
    type: 'zones',
    requiredZones: ['cagliari_est_nord', 'sestu', 'quartucciu'],
  },
  {
    id: 'tutta_cagliari',
    title: 'Padrone di Cagliari',
    description: 'Conquista tutta Cagliari: Centro & Colli e Pirri & Poetto.',
    type: 'zones',
    requiredZones: ['cagliari_centro', 'cagliari_est_nord'],
  },
  {
    id: 'grande_metropoli_24',
    title: 'Grande Metropoli',
    description: 'Conquista 24 territori qualsiasi (da Capoterra a Villasimius).',
    type: 'territories_count',
    minTerritories: 24,
  },
  {
    id: 'presidio_18',
    title: 'Presidio Metropolitano',
    description: 'Conquista 18 territori presidiandoli con almeno 2 armate ciascuno.',
    type: 'territories_two_armies',
    minTerritories: 18,
    minArmiesPerTerritory: 2,
  },
  {
    id: 'elimina_rosso',
    title: 'Caccia alle Armate Rosse',
    description:
      'Elimina le armate Rosso Cagliari (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'rosso',
    minTerritories: 24,
  },
  {
    id: 'elimina_blu',
    title: 'Caccia alle Armate Blu',
    description:
      'Elimina le armate Blu Tirreno (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'blu',
    minTerritories: 24,
  },
  {
    id: 'elimina_oro',
    title: 'Caccia alle Armate Oro',
    description:
      'Elimina le armate Oro Bastione (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'oro',
    minTerritories: 24,
  },
  {
    id: 'elimina_verde',
    title: 'Caccia alle Armate Verdi',
    description:
      'Elimina le armate Verde Molentargius (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'verde',
    minTerritories: 24,
  },
  {
    id: 'elimina_viola',
    title: 'Caccia alle Armate Viola',
    description:
      'Elimina le armate Viola Fenicottero (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'viola',
    minTerritories: 24,
  },
  {
    id: 'elimina_nero',
    title: 'Caccia alle Armate Nere',
    description:
      'Elimina le armate Nero Nuraghe (oppure conquista 24 territori se sono tue o eliminate da altri).',
    type: 'eliminate_color',
    targetColor: 'nero',
    minTerritories: 24,
  },
  {
    id: 'domination',
    title: 'Dominio Totale',
    description: 'Conquista tutti i 42 territori da Capoterra a Villasimius.',
    type: 'domination',
  },
];

export const MISSION_BY_ID: Record<string, MissionDef> = Object.fromEntries(
  MISSIONS.map((m) => [m.id, m]),
);

function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rollDie(rng: () => number = Math.random): number {
  return Math.floor(rng() * 6) + 1;
}

function sanitizeInt(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return min;
  return Math.max(min, Math.min(Math.floor(value), max));
}

export function isAiControlled(player: Pick<Player, 'isBot' | 'botTakeover'> | undefined | null): boolean {
  return Boolean(player && (player.isBot || player.botTakeover));
}

function buildDeck(rng: () => number = Math.random): TerritoryCard[] {
  const symbols: CardSymbol[] = ['fante', 'cavaliere', 'cannone'];
  const cards: TerritoryCard[] = TERRITORIES.map((t, idx) => ({
    id: `card_${t.id}`,
    territoryId: t.id,
    symbol: symbols[idx % 3],
    label: t.name,
  }));
  cards.push(
    { id: 'card_jolly_1', territoryId: null, symbol: 'jolly', label: 'Jolly Casteddu I' },
    { id: 'card_jolly_2', territoryId: null, symbol: 'jolly', label: 'Jolly Casteddu II' },
  );
  return shuffle(cards, rng);
}

export function getPlayerTerritories(state: Pick<GameState, 'territories'>, playerId: string): string[] {
  return Object.entries(state.territories)
    .filter(([, t]) => t.ownerId === playerId)
    .map(([id]) => id);
}

export function getControlledZones(state: Pick<GameState, 'territories'>, playerId: string): ZoneId[] {
  const owned = new Set(getPlayerTerritories(state, playerId));
  return ZONES.filter((z) => ZONE_TERRITORIES[z.id].every((tid) => owned.has(tid))).map((z) => z.id);
}

export function calculateReinforcements(state: Pick<GameState, 'territories'>, playerId: string): {
  base: number;
  zoneBonuses: { zoneId: ZoneId; name: string; bonus: number }[];
  total: number;
} {
  const count = getPlayerTerritories(state, playerId).length;
  // Italian RisiKo! territory reinforcements: 1 army per 3 territories (floored), minimum 1 army
  const base = Math.max(1, Math.floor(count / 3));
  const controlled = getControlledZones(state, playerId);
  const zoneBonuses = controlled.map((zoneId) => {
    const z = ZONES.find((item) => item.id === zoneId)!;
    return { zoneId, name: z.name, bonus: z.bonus };
  });
  const total = base + zoneBonuses.reduce((sum, zb) => sum + zb.bonus, 0);
  return { base, zoneBonuses, total };
}

export function evaluateCardTris(
  cards: TerritoryCard[],
  ownedTerritoryIds: Set<string>,
): { valid: boolean; baseBonus: number; territoryBonus: number; totalBonus: number; label: string } {
  if (cards.length !== 3) {
    return { valid: false, baseBonus: 0, territoryBonus: 0, totalBonus: 0, label: '' };
  }
  const jollies = cards.filter((c) => c.symbol === 'jolly');
  const normals = cards.filter((c) => c.symbol !== 'jolly');

  let baseBonus = 0;
  let label = '';

  if (jollies.length === 1 && normals.length === 2 && normals[0].symbol === normals[1].symbol) {
    baseBonus = 12;
    label = 'Jolly + 2 uguali';
  } else if (jollies.length === 0) {
    const [a, b, c] = normals.map((n) => n.symbol);
    if (a === b && b === c) {
      if (a === 'cannone') {
        baseBonus = 4;
        label = '3 Ichnusa';
      } else if (a === 'fante') {
        baseBonus = 6;
        label = '3 Carlo Felice';
      } else {
        baseBonus = 8;
        label = '3 Scudi Cagliari';
      }
    } else if (a !== b && b !== c && a !== c) {
      baseBonus = 10;
      label = '1 Carlo Felice, 1 Scudo Cagliari, 1 Ichnusa';
    }
  }

  if (baseBonus === 0) {
    return { valid: false, baseBonus: 0, territoryBonus: 0, totalBonus: 0, label: '' };
  }

  let territoryBonus = 0;
  for (const card of cards) {
    if (card.territoryId && ownedTerritoryIds.has(card.territoryId)) {
      territoryBonus += 2;
    }
  }

  return {
    valid: true,
    baseBonus,
    territoryBonus,
    totalBonus: baseBonus + territoryBonus,
    label,
  };
}

export function findBestTris(
  cards: TerritoryCard[],
  ownedTerritoryIds: Set<string>,
): [string, string, string] | null {
  if (cards.length < 3) return null;
  let bestIds: [string, string, string] | null = null;
  let bestScore = -1;
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      for (let k = j + 1; k < cards.length; k++) {
        const res = evaluateCardTris([cards[i], cards[j], cards[k]], ownedTerritoryIds);
        if (res.valid && res.totalBonus > bestScore) {
          bestScore = res.totalBonus;
          bestIds = [cards[i].id, cards[j].id, cards[k].id];
        }
      }
    }
  }
  return bestIds;
}

export function hasMandatoryTris(
  state: Pick<GameState, 'territories'>,
  player: Pick<Player, 'id' | 'cards'>,
): boolean {
  if (player.cards.length < 5) return false;
  const ownedSet = new Set(getPlayerTerritories(state, player.id));
  return findBestTris(player.cards, ownedSet) !== null;
}

export function createInitialGameState(
  lobbyPlayers: LobbyPlayer[],
  mode: GameMode,
  rng: () => number = Math.random,
): GameState {
  const orderedLobby = shuffle(lobbyPlayers, rng);
  const activeColors = new Set(orderedLobby.map((p) => p.color));

  const players: Player[] = orderedLobby.map((lp) => ({
    id: lp.id,
    name: lp.name,
    color: lp.color,
    isBot: lp.isBot,
    botTakeover: false,
    isHost: lp.isHost,
    connected: lp.connected,
    eliminated: false,
    missionId: 'domination',
    cards: [],
  }));

  const shuffledTerritories = shuffle(TERRITORIES, rng);
  const territories: Record<string, { ownerId: string; armies: number }> = {};

  // Deal all 42 territories evenly; give any remainder (e.g. 2 extra in 4p: 10,10,11,11)
  // to players later in turn order to balance first-turn advantage.
  const basePerPlayer = Math.floor(shuffledTerritories.length / players.length);
  const extraCount = shuffledTerritories.length % players.length;
  let cursor = 0;
  players.forEach((owner, pIdx) => {
    const receivesExtra = pIdx >= players.length - extraCount;
    const count = basePerPlayer + (receivesExtra ? 1 : 0);
    for (let k = 0; k < count; k++) {
      const t = shuffledTerritories[cursor++];
      territories[t.id] = { ownerId: owner.id, armies: 1 };
    }
  });

  // Classic Italian Risiko starting armies (40 for 2p, 35 for 3p, 30 for 4p, 25 for 5p, 20 for 6p)
  const totalStartingArmies =
    players.length >= 6
      ? 20
      : players.length === 5
        ? 25
        : players.length === 4
          ? 30
          : players.length === 3
            ? 35
            : 40;
  for (const player of players) {
    const owned = Object.entries(territories)
      .filter(([, st]) => st.ownerId === player.id)
      .map(([id]) => id);
    const softCap = Math.ceil(totalStartingArmies / Math.max(1, owned.length)) + 2;
    let toPlace = Math.max(0, totalStartingArmies - owned.length);
    while (toPlace > 0) {
      const underCap = owned.filter((id) => territories[id].armies < softCap);
      const pool = underCap.length > 0 ? underCap : owned;
      const pick = pool[Math.floor(rng() * pool.length)];
      territories[pick].armies += 1;
      toPlace -= 1;
    }
  }

  // Assign secret missions AFTER territory/army setup so no player can win on turn 0
  if (mode === 'missions') {
    const usedMissionIds = new Set<string>();
    const tempState: GameState = {
      id: 'init',
      mode,
      turnNumber: 1,
      currentPlayerIndex: 0,
      phase: 'REINFORCE',
      reinforcementsLeft: 0,
      conqueredThisTurn: false,
      fortifiedThisTurn: false,
      players,
      territories,
      deck: [],
      discard: [],
      pendingConquest: null,
      lastCombat: null,
      lastReinforce: null,
      lastTris: null,
      winnerId: null,
      winReason: null,
      startedAt: Date.now(),
      endedAt: null,
      log: [],
      nextEventId: 1,
    };

    for (const player of players) {
      const eligible = shuffle(
        MISSIONS.filter((m) => {
          if (m.type === 'domination' || usedMissionIds.has(m.id)) return false;
          // In 2-player games each player starts with 21 territories: exclude 18/24 count missions
          if (
            players.length === 2 &&
            (m.type === 'territories_count' || m.type === 'territories_two_armies')
          ) {
            return false;
          }
          if (m.type === 'eliminate_color') {
            return Boolean(m.targetColor && activeColors.has(m.targetColor) && m.targetColor !== player.color);
          }
          return true;
        }),
        rng,
      );

      // Prefer a mission that is NOT already satisfied at game start
      let chosen = eligible.find((m) => {
        player.missionId = m.id;
        return checkPlayerMission(tempState, player) === null;
      });
      if (!chosen) {
        chosen = eligible[0] ?? MISSIONS[0];
      }
      player.missionId = chosen.id;
      usedMissionIds.add(chosen.id);
    }
  }

  const deck = buildDeck(rng);
  for (const player of players) {
    const starterCard = deck.pop();
    if (starterCard) {
      player.cards = [starterCard];
    }
  }
  const firstPlayer = players[0];
  const initialReinf = calculateReinforcements({ territories }, firstPlayer.id).total;
  const startedAt = Date.now();

  return {
    id: `game_${startedAt}`,
    mode,
    turnNumber: 1,
    currentPlayerIndex: 0,
    phase: 'REINFORCE',
    reinforcementsLeft: initialReinf,
    midTurnReinforce: false,
    conqueredThisTurn: false,
    fortifiedThisTurn: false,
    players,
    territories,
    deck,
    discard: [],
    pendingConquest: null,
    lastCombat: null,
    lastReinforce: null,
    lastTris: null,
    winnerId: null,
    winReason: null,
    startedAt,
    endedAt: null,
    log: [
      {
        id: 1,
        text: `La battaglia per Cagliari è iniziata! Tocca a ${firstPlayer.name} (+${initialReinf} armate).`,
        tone: 'system',
        timestamp: startedAt,
      },
    ],
    nextEventId: 2,
  };
}

export function areConnectedOwned(
  state: Pick<GameState, 'territories'>,
  playerId: string,
  fromId: string,
  toId: string,
): boolean {
  if (fromId === toId) return false;
  if (state.territories[fromId]?.ownerId !== playerId) return false;
  if (state.territories[toId]?.ownerId !== playerId) return false;

  const visited = new Set<string>([fromId]);
  const queue = [fromId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const def = TERRITORY_BY_ID[curr];
    if (!def) continue;
    for (const n of def.neighbors) {
      if (n === toId) return true;
      if (!visited.has(n) && state.territories[n]?.ownerId === playerId) {
        visited.add(n);
        queue.push(n);
      }
    }
  }
  return false;
}

export function checkPlayerMission(state: GameState, player: Player): string | null {
  if (player.eliminated) return null;
  const owned = getPlayerTerritories(state, player.id);

  // Total domination always wins!
  if (owned.length === TERRITORIES.length) {
    return `Ha conquistato tutti i ${TERRITORIES.length} territori della Città Metropolitana di Cagliari!`;
  }

  const alivePlayers = state.players.filter((p) => !p.eliminated);
  if (alivePlayers.length === 1 && alivePlayers[0].id === player.id) {
    return 'Ha eliminato tutti gli avversari!';
  }

  if (state.mode === 'domination') return null;

  const mission = MISSION_BY_ID[player.missionId];
  if (!mission) return null;

  if (mission.type === 'territories_count' && mission.minTerritories) {
    if (owned.length >= mission.minTerritories) {
      return `Obiettivo completato: ${mission.title} (${mission.minTerritories} territori)!`;
    }
  } else if (mission.type === 'territories_two_armies' && mission.minTerritories) {
    const minArmies = mission.minArmiesPerTerritory ?? 2;
    const qualifying = owned.filter((id) => state.territories[id].armies >= minArmies);
    if (qualifying.length >= mission.minTerritories) {
      return `Obiettivo completato: ${mission.title}!`;
    }
  } else if (mission.type === 'zones' && mission.requiredZones) {
    const controlled = new Set(getControlledZones(state, player.id));
    const hasRequired = mission.requiredZones.every((z) => controlled.has(z));
    if (hasRequired) {
      if (!mission.plusExtraZone || controlled.size >= mission.requiredZones.length + 1) {
        return `Obiettivo completato: ${mission.title}!`;
      }
    }
  } else if (mission.type === 'eliminate_color' && mission.targetColor) {
    const targetPlayer = state.players.find((p) => p.color === mission.targetColor);
    if (targetPlayer && targetPlayer.id !== player.id) {
      if (targetPlayer.eliminated && targetPlayer.eliminatedBy === player.id) {
        return `Obiettivo completato: ${mission.title}!`;
      }
      // Classic Risiko fallback: if target was eliminated by someone else, win at 24 territories
      if (targetPlayer.eliminated && owned.length >= (mission.minTerritories ?? 24)) {
        return `Obiettivo completato: ${mission.minTerritories ?? 24} territori conquistati!`;
      }
    } else if (owned.length >= (mission.minTerritories ?? 24)) {
      return `Obiettivo completato: ${mission.minTerritories ?? 24} territori conquistati!`;
    }
  }
  return null;
}

function addLog(
  state: GameState,
  text: string,
  tone: 'info' | 'battle' | 'conquest' | 'system' | 'victory',
): void {
  state.log = [
    {
      id: state.nextEventId++,
      text,
      tone,
      timestamp: Date.now(),
    },
    ...state.log,
  ].slice(0, 20);
}

function drawCard(state: GameState, player: Player, rng: () => number): TerritoryCard | null {
  if (state.deck.length === 0 && state.discard.length > 0) {
    state.deck = shuffle(state.discard, rng);
    state.discard = [];
  }
  const card = state.deck.pop() ?? null;
  if (card) {
    player.cards = [...player.cards, card];
  }
  return card;
}

function checkAnyVictory(state: GameState): void {
  if (state.phase === 'GAME_OVER' && state.winnerId) return;
  // Official Risiko priority: check active turn player first, then remaining players
  const orderedIndices = [
    state.currentPlayerIndex,
    ...state.players.map((_, idx) => idx).filter((idx) => idx !== state.currentPlayerIndex),
  ];
  for (const idx of orderedIndices) {
    const p = state.players[idx];
    if (!p) continue;
    const reason = checkPlayerMission(state, p);
    if (reason) {
      state.winnerId = p.id;
      state.winReason = reason;
      state.phase = 'GAME_OVER';
      state.endedAt = Date.now();
      state.pendingConquest = null;
      state.midTurnReinforce = false;
      addLog(state, `🏆 ${p.name} vince la partita! ${reason}`, 'victory');
      return;
    }
  }
}

function triggerForcedCardTradeIfNeeded(state: GameState, player: Player): void {
  if (state.phase !== 'ATTACK' || state.pendingConquest) return;
  if (!hasMandatoryTris(state, player)) return;
  state.phase = 'REINFORCE';
  state.midTurnReinforce = true;
  addLog(
    state,
    `🃏 ${player.name} ha ${player.cards.length} carte dopo l'eliminazione: deve giocare un Tris e schierare subito i rinforzi!`,
    'info',
  );
}

function advanceTurn(state: GameState, rng: () => number): void {
  const current = state.players[state.currentPlayerIndex];
  if (state.conqueredThisTurn && !current.eliminated) {
    const drawn = drawCard(state, current, rng);
    if (drawn) {
      addLog(state, `${current.name} pesca 1 Carta Territorio.`, 'info');
    }
  }

  checkAnyVictory(state);
  if (state.phase === 'GAME_OVER') return;

  const total = state.players.length;
  let nextIdx = (state.currentPlayerIndex + 1) % total;
  let guard = 0;
  while (state.players[nextIdx].eliminated && guard < total) {
    nextIdx = (nextIdx + 1) % total;
    guard++;
  }

  if (nextIdx <= state.currentPlayerIndex) {
    state.turnNumber += 1;
  }

  state.currentPlayerIndex = nextIdx;
  const nextPlayer = state.players[nextIdx];
  state.phase = 'REINFORCE';
  state.midTurnReinforce = false;
  state.conqueredThisTurn = false;
  state.fortifiedThisTurn = false;
  state.pendingConquest = null;
  state.reinforcementsLeft = calculateReinforcements(state, nextPlayer.id).total;

  addLog(
    state,
    `Turno ${state.turnNumber}: tocca a ${nextPlayer.name} (+${state.reinforcementsLeft} armate).`,
    'system',
  );
}

function executeSingleRoll(
  state: GameState,
  attacker: Player,
  fromId: string,
  toId: string,
  requestedDice: number | undefined,
  rng: () => number,
  suppressBattleLog = false,
): CombatEvent {
  const fromState = state.territories[fromId];
  const toState = state.territories[toId];
  const fromArmiesBefore = fromState.armies;
  const toArmiesBefore = toState.armies;
  const defender = state.players.find((p) => p.id === toState.ownerId)!;

  const maxAttDice = Math.min(3, fromState.armies - 1);
  const safeRequested =
    typeof requestedDice === 'number' && Number.isFinite(requestedDice)
      ? requestedDice
      : maxAttDice;
  const attCount = sanitizeInt(safeRequested, 1, maxAttDice);
  // Italian Risiko: defender rolls up to 3 dice!
  const defCount = Math.min(3, toState.armies);

  const attackerDice = Array.from({ length: attCount }, () => rollDie(rng)).sort((a, b) => b - a);
  const defenderDice = Array.from({ length: defCount }, () => rollDie(rng)).sort((a, b) => b - a);

  const pairs = Math.min(attackerDice.length, defenderDice.length);
  let attackerLosses = 0;
  let defenderLosses = 0;
  for (let i = 0; i < pairs; i++) {
    if (attackerDice[i] > defenderDice[i]) {
      defenderLosses += 1;
    } else {
      attackerLosses += 1;
    }
  }

  fromState.armies -= attackerLosses;
  toState.armies -= defenderLosses;

  const conquered = toState.armies <= 0;
  const event: CombatEvent = {
    id: state.nextEventId++,
    attackerId: attacker.id,
    defenderId: defender.id,
    attackerColor: attacker.color,
    defenderColor: defender.color,
    fromId,
    toId,
    fromArmiesBefore,
    toArmiesBefore,
    attackerDice,
    defenderDice,
    attackerLosses,
    defenderLosses,
    conquered,
    timestamp: Date.now(),
  };
  state.lastCombat = event;

  if (conquered) {
    toState.ownerId = attacker.id;
    const minMove = Math.min(attCount, fromState.armies - 1);
    const maxMove = fromState.armies - 1;
    toState.armies = 0; // filled immediately if min===max or via pendingConquest
    state.conqueredThisTurn = true;

    // Check defender elimination
    const defenderRemaining = getPlayerTerritories(state, defender.id).length;
    if (defenderRemaining === 0) {
      defender.eliminated = true;
      defender.eliminatedBy = attacker.id;
      const capturedCount = defender.cards.length;
      if (capturedCount > 0) {
        attacker.cards = [...attacker.cards, ...defender.cards];
        defender.cards = [];
      }
      addLog(
        state,
        `⚔️ ${attacker.name} conquista ${TERRITORY_BY_ID[toId].name} ed elimina ${defender.name} (${COLOR_BY_ID[defender.color].name})${capturedCount > 0 ? ` (+${capturedCount} carte)` : ''}!`,
        'conquest',
      );
    } else if (!suppressBattleLog) {
      addLog(
        state,
        `🏴 ${attacker.name} conquista ${TERRITORY_BY_ID[toId].name} da ${defender.name}!`,
        'conquest',
      );
    }

    if (minMove >= maxMove) {
      fromState.armies -= maxMove;
      toState.armies = maxMove;
      state.pendingConquest = null;
      checkAnyVictory(state);
      triggerForcedCardTradeIfNeeded(state, attacker);
    } else {
      // Reserve minimum armies in target provisionally, let player choose exact move
      toState.armies = minMove;
      fromState.armies -= minMove;
      state.pendingConquest = {
        fromId,
        toId,
        minMove,
        maxMove,
      };
      // Note: check victory right away too since ownership already changed!
      checkAnyVictory(state);
    }
  } else if (!suppressBattleLog) {
    addLog(
      state,
      `🎲 ${attacker.name} attacca ${TERRITORY_BY_ID[toId].name} da ${TERRITORY_BY_ID[fromId].name} (${attackerDice.join('-')} vs ${defenderDice.join('-')}): -${attackerLosses} att, -${defenderLosses} dif.`,
      'battle',
    );
  }

  return event;
}

export function applyAction(
  prevState: GameState,
  playerId: string,
  action: PlayerAction,
  rng: () => number = Math.random,
): { state: GameState; error?: string } {
  if (prevState.phase === 'GAME_OVER') {
    return { state: prevState, error: 'La partita è già terminata.' };
  }

  const currentPlayer = prevState.players[prevState.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { state: prevState, error: 'Non è il tuo turno.' };
  }

  // Deep-clone state safely
  const state: GameState = structuredClone(prevState);
  const player = state.players[state.currentPlayerIndex];

  if (state.pendingConquest && action.type !== 'CONQUEST_MOVE') {
    return { state: prevState, error: 'Scegli prima quante armate spostare nel quartiere conquistato.' };
  }

  switch (action.type) {
    case 'TRADE_CARDS': {
      if (state.phase !== 'REINFORCE') {
        return { state: prevState, error: 'Puoi giocare un tris solo nella fase Rinforzi.' };
      }
      const uniqueIds = new Set(action.cardIds);
      if (uniqueIds.size !== 3) {
        return { state: prevState, error: 'Seleziona 3 carte diverse.' };
      }
      const selected = action.cardIds
        .map((cid) => player.cards.find((c) => c.id === cid))
        .filter((c): c is TerritoryCard => Boolean(c));
      if (selected.length !== 3) {
        return { state: prevState, error: 'Carte non valide.' };
      }
      const ownedSet = new Set(getPlayerTerritories(state, player.id));
      const evaluation = evaluateCardTris(selected, ownedSet);
      if (!evaluation.valid) {
        return { state: prevState, error: 'Combinazione carte non valida per un tris.' };
      }

      player.cards = player.cards.filter((c) => !uniqueIds.has(c.id));
      state.discard.push(...selected);
      state.reinforcementsLeft += evaluation.totalBonus;
      state.lastTris = {
        id: state.nextEventId++,
        playerId: player.id,
        playerName: player.name,
        playerColor: player.color,
        cards: selected,
        baseBonus: evaluation.baseBonus,
        territoryBonus: evaluation.territoryBonus,
        totalBonus: evaluation.totalBonus,
        comboLabel: evaluation.label,
        timestamp: Date.now(),
      };
      addLog(
        state,
        `🃏 ${player.name} gioca un tris (${evaluation.label}) e ottiene +${evaluation.totalBonus} armate!`,
        'info',
      );
      return { state };
    }

    case 'PLACE_ARMIES': {
      if (state.phase !== 'REINFORCE') {
        return { state: prevState, error: 'Non sei nella fase Rinforzi.' };
      }
      if (hasMandatoryTris(state, player)) {
        return {
          state: prevState,
          error: 'Hai 5 o più carte: devi prima giocare un tris dal pannello Carte!',
        };
      }
      const t = state.territories[action.territoryId];
      if (!t || t.ownerId !== player.id) {
        return { state: prevState, error: 'Puoi rinforzare solo i tuoi quartieri.' };
      }
      if (state.reinforcementsLeft <= 0) {
        return { state: prevState, error: 'Nessun rinforzo disponibile.' };
      }
      const amt = sanitizeInt(action.amount, 1, state.reinforcementsLeft);
      t.armies += amt;
      state.reinforcementsLeft -= amt;
      state.lastReinforce = {
        id: state.nextEventId++,
        playerId: player.id,
        playerColor: player.color,
        territoryId: action.territoryId,
        amount: amt,
        timestamp: Date.now(),
      };
      if (state.reinforcementsLeft === 0) {
        state.phase = 'ATTACK';
        state.midTurnReinforce = false;
        addLog(state, `${player.name} completa i rinforzi. Fase Attacco!`, 'info');
      }
      checkAnyVictory(state);
      return { state };
    }

    case 'ATTACK': {
      if (state.phase !== 'ATTACK') {
        return { state: prevState, error: 'Non sei nella fase Attacco.' };
      }
      const fromDef = TERRITORY_BY_ID[action.fromId];
      const fromState = state.territories[action.fromId];
      const toState = state.territories[action.toId];
      if (!fromDef || !fromState || !toState) {
        return { state: prevState, error: 'Quartiere non valido.' };
      }
      if (fromState.ownerId !== player.id) {
        return { state: prevState, error: 'Puoi attaccare solo da un tuo quartiere.' };
      }
      if (toState.ownerId === player.id) {
        return { state: prevState, error: 'Non puoi attaccare un tuo stesso quartiere.' };
      }
      if (!fromDef.neighbors.includes(action.toId)) {
        return { state: prevState, error: 'I due quartieri non sono confinanti.' };
      }
      if (fromState.armies < 2) {
        return { state: prevState, error: 'Servono almeno 2 armate per attaccare.' };
      }

      executeSingleRoll(state, player, action.fromId, action.toId, action.diceCount, rng);
      return { state };
    }

    case 'BLITZ_ATTACK': {
      if (state.phase !== 'ATTACK') {
        return { state: prevState, error: 'Non sei nella fase Attacco.' };
      }
      const fromDef = TERRITORY_BY_ID[action.fromId];
      const fromState = state.territories[action.fromId];
      const toState = state.territories[action.toId];
      if (!fromDef || !fromState || !toState) {
        return { state: prevState, error: 'Quartiere non valido.' };
      }
      if (fromState.ownerId !== player.id || toState.ownerId === player.id) {
        return { state: prevState, error: 'Bersaglio non valido.' };
      }
      if (!fromDef.neighbors.includes(action.toId)) {
        return { state: prevState, error: 'I due quartieri non sono confinanti.' };
      }
      if (fromState.armies < 2) {
        return { state: prevState, error: 'Servono almeno 2 armate per attaccare.' };
      }

      const defender = state.players.find((p) => p.id === toState.ownerId);
      const blitzFromBefore = fromState.armies;
      const blitzToBefore = toState.armies;
      let rolls = 0;
      let totalAttLosses = 0;
      let totalDefLosses = 0;
      let lastEv: CombatEvent | null = null;
      while (
        state.territories[action.fromId].armies >= 2 &&
        state.territories[action.toId].ownerId !== player.id &&
        state.phase === 'ATTACK' &&
        rolls < 120
      ) {
        const ev = executeSingleRoll(state, player, action.fromId, action.toId, undefined, rng, true);
        totalAttLosses += ev.attackerLosses;
        totalDefLosses += ev.defenderLosses;
        lastEv = ev;
        rolls++;
      }

      if (lastEv) {
        lastEv.fromArmiesBefore = blitzFromBefore;
        lastEv.toArmiesBefore = blitzToBefore;
        lastEv.blitzRolls = rolls;
        lastEv.totalAttackerLosses = totalAttLosses;
        lastEv.totalDefenderLosses = totalDefLosses;
        state.lastCombat = lastEv;

        if (!state.winnerId && !defender?.eliminated) {
          addLog(
            state,
            lastEv.conquered
              ? `🔥 ${player.name} conquista ${TERRITORY_BY_ID[action.toId].name} con un Blitz (${rolls} ${rolls === 1 ? 'lancio' : 'lanci'}, -${totalAttLosses} att / -${totalDefLosses} dif)!`
              : `🔥 Blitz di ${player.name} su ${TERRITORY_BY_ID[action.toId].name} respinto (${rolls} ${rolls === 1 ? 'lancio' : 'lanci'}, -${totalAttLosses} att / -${totalDefLosses} dif).`,
            lastEv.conquered ? 'conquest' : 'battle',
          );
        }
      }
      return { state };
    }

    case 'CONQUEST_MOVE': {
      const pending = state.pendingConquest;
      if (!pending) {
        return { state: prevState, error: 'Nessuna conquista in attesa.' };
      }
      const totalAvailable =
        state.territories[pending.fromId].armies + state.territories[pending.toId].armies - 1;
      const desiredInTarget = sanitizeInt(action.amount, pending.minMove, totalAvailable);
      const delta = desiredInTarget - state.territories[pending.toId].armies;
      state.territories[pending.fromId].armies -= delta;
      state.territories[pending.toId].armies += delta;
      state.pendingConquest = null;
      checkAnyVictory(state);
      triggerForcedCardTradeIfNeeded(state, player);
      return { state };
    }

    case 'END_ATTACK_PHASE': {
      if (state.phase !== 'ATTACK') {
        return { state: prevState, error: 'Non sei nella fase Attacco.' };
      }
      checkAnyVictory(state);
      if (!state.winnerId) {
        state.phase = 'FORTIFY';
      }
      return { state };
    }

    case 'FORTIFY': {
      if (state.phase !== 'FORTIFY') {
        return { state: prevState, error: 'Puoi spostare armate solo nella fase Spostamento.' };
      }
      if (!areConnectedOwned(state, player.id, action.fromId, action.toId)) {
        return { state: prevState, error: 'I due quartieri devono essere tuoi e collegati tra loro.' };
      }
      const fromState = state.territories[action.fromId];
      const toState = state.territories[action.toId];
      const maxMovable = fromState.armies - 1;
      if (maxMovable < 1) {
        return { state: prevState, error: 'Devi lasciare almeno 1 armata nel quartiere di partenza.' };
      }
      const amount = sanitizeInt(action.amount, 1, maxMovable);
      fromState.armies -= amount;
      toState.armies += amount;
      state.fortifiedThisTurn = true;
      addLog(
        state,
        `🛡️ ${player.name} sposta ${amount} armate da ${TERRITORY_BY_ID[action.fromId].name} a ${TERRITORY_BY_ID[action.toId].name}.`,
        'info',
      );
      checkAnyVictory(state);
      if (!state.winnerId) {
        advanceTurn(state, rng);
      }
      return { state };
    }

    case 'END_TURN': {
      if (
        state.phase === 'REINFORCE' &&
        (state.reinforcementsLeft > 0 || hasMandatoryTris(state, player))
      ) {
        return {
          state: prevState,
          error: hasMandatoryTris(state, player)
            ? 'Devi prima giocare un Tris dal pannello Carte!'
            : 'Devi prima piazzare tutti i tuoi rinforzi.',
        };
      }
      advanceTurn(state, rng);
      return { state };
    }
  }
}

export function sanitizeStateForPlayer(state: GameState, viewerPlayerId: string | null): ClientGameView {
  const revealAll = state.phase === 'GAME_OVER';
  return {
    id: state.id,
    mode: state.mode,
    turnNumber: state.turnNumber,
    currentPlayerIndex: state.currentPlayerIndex,
    phase: state.phase,
    reinforcementsLeft: state.reinforcementsLeft,
    midTurnReinforce: Boolean(state.midTurnReinforce),
    conqueredThisTurn: state.conqueredThisTurn,
    fortifiedThisTurn: state.fortifiedThisTurn,
    territories: state.territories,
    pendingConquest: state.pendingConquest,
    lastCombat: state.lastCombat,
    lastReinforce: state.lastReinforce,
    lastTris: state.lastTris,
    winnerId: state.winnerId,
    winReason: state.winReason,
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    log: state.log,
    nextEventId: state.nextEventId,
    deckCount: state.deck.length,
    players: state.players.map((p) => {
      const isSelf = p.id === viewerPlayerId;
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        isBot: p.isBot,
        botTakeover: Boolean(p.botTakeover),
        isHost: p.isHost,
        connected: p.connected,
        eliminated: p.eliminated,
        eliminatedBy: p.eliminatedBy ?? null,
        cardCount: p.cards.length,
        missionId: isSelf || revealAll ? p.missionId : null,
        cards: isSelf ? p.cards : [],
      };
    }),
  };
}

export function formatMatchDuration(elapsedMs: number): string {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

// Fast tactical Bot AI (works for native Bots AND Host-enabled Bot Takeover for offline players)
export function computeBotAction(state: GameState): PlayerAction | null {
  if (state.phase === 'GAME_OVER') return null;
  const bot = state.players[state.currentPlayerIndex];
  if (!bot || !isAiControlled(bot) || bot.eliminated) return null;

  if (state.pendingConquest) {
    const { fromId, maxMove, minMove } = state.pendingConquest;
    const fromDef = TERRITORY_BY_ID[fromId];
    const fromStillBorder = fromDef.neighbors.some(
      (n) => state.territories[n].ownerId !== bot.id,
    );
    const move = fromStillBorder ? Math.max(minMove, Math.ceil(maxMove * 0.6)) : maxMove;
    return { type: 'CONQUEST_MOVE', amount: move };
  }

  const owned = getPlayerTerritories(state, bot.id);
  if (owned.length === 0) return { type: 'END_TURN' };
  const ownedSet = new Set(owned);

  if (state.phase === 'REINFORCE') {
    const tris = findBestTris(bot.cards, ownedSet);
    if (tris && bot.cards.length >= 3) {
      return { type: 'TRADE_CARDS', cardIds: tris };
    }
    if (state.reinforcementsLeft <= 0) {
      return { type: 'END_TURN' };
    }

    // Score border territories: prioritize almost-completed continents and weakest enemy neighbors
    const borders = owned.filter((id) =>
      TERRITORY_BY_ID[id].neighbors.some((n) => state.territories[n].ownerId !== bot.id),
    );
    const candidates = borders.length > 0 ? borders : owned;

    const zoneCompletion = new Map<ZoneId, number>();
    for (const z of ZONES) {
      const zIds = ZONE_TERRITORIES[z.id];
      const mine = zIds.filter((tid) => ownedSet.has(tid)).length;
      zoneCompletion.set(z.id, mine / zIds.length);
    }

    candidates.sort((a, b) => {
      const scoreTerritory = (tid: string) => {
        const enemyNeighbors = TERRITORY_BY_ID[tid].neighbors.filter(
          (n) => state.territories[n].ownerId !== bot.id,
        );
        const weakestEnemy = Math.min(
          ...enemyNeighbors.map((n) => state.territories[n].armies),
          99,
        );
        const zBonus = Math.max(
          ...enemyNeighbors.map((n) => {
            const z = TERRITORY_BY_ID[n].zone;
            const comp = zoneCompletion.get(z) ?? 0;
            return comp >= 0.5 && comp < 1 ? comp * 6 : 0;
          }),
          0,
        );
        return weakestEnemy - zBonus;
      };
      return scoreTerritory(a) - scoreTerritory(b);
    });

    const target = candidates[0];
    return { type: 'PLACE_ARMIES', territoryId: target, amount: state.reinforcementsLeft };
  }

  if (state.phase === 'ATTACK') {
    let bestAttack: { fromId: string; toId: string; score: number } | null = null;
    for (const id of owned) {
      const myArmies = state.territories[id].armies;
      if (myArmies < 3) continue;
      for (const n of TERRITORY_BY_ID[id].neighbors) {
        const enemy = state.territories[n];
        if (enemy.ownerId === bot.id) continue;
        const advantage = myArmies - enemy.armies;
        if (advantage >= 2 || (myArmies >= 4 && advantage >= 1)) {
          // Small bonus if conquering guarantees the turn card when none conquered yet
          const cardUrgency = state.conqueredThisTurn ? 0 : 1.5;
          const score = advantage + cardUrgency;
          if (!bestAttack || score > bestAttack.score) {
            bestAttack = { fromId: id, toId: n, score };
          }
        }
      }
    }
    if (bestAttack) {
      return { type: 'ATTACK', fromId: bestAttack.fromId, toId: bestAttack.toId };
    }
    return { type: 'END_ATTACK_PHASE' };
  }

  if (state.phase === 'FORTIFY') {
    // Move surplus armies from safe interior territory to a border territory
    const interiors = owned
      .filter(
        (id) =>
          state.territories[id].armies > 1 &&
          TERRITORY_BY_ID[id].neighbors.every((n) => state.territories[n].ownerId === bot.id),
      )
      .sort((a, b) => state.territories[b].armies - state.territories[a].armies);

    const borders = owned
      .filter((id) =>
        TERRITORY_BY_ID[id].neighbors.some((n) => state.territories[n].ownerId !== bot.id),
      )
      .sort((a, b) => state.territories[a].armies - state.territories[b].armies);

    for (const fromId of interiors) {
      for (const toId of borders) {
        if (areConnectedOwned(state, bot.id, fromId, toId)) {
          return {
            type: 'FORTIFY',
            fromId,
            toId,
            amount: state.territories[fromId].armies - 1,
          };
        }
      }
    }
    return { type: 'END_TURN' };
  }

  return null;
}
