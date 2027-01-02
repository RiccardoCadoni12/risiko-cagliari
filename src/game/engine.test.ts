import { describe, expect, it } from 'vitest';
import { SEA_LINKS, TERRITORIES, TERRITORY_BY_ID, ZONES, ZONE_TERRITORIES } from '../data/cagliariMap';
import {
  MISSIONS,
  applyAction,
  areConnectedOwned,
  calculateReinforcements,
  checkPlayerMission,
  computeBotAction,
  createInitialGameState,
  evaluateCardTris,
  formatMatchDuration,
  getPlayerTerritories,
  hasMandatoryTris,
  sanitizeStateForPlayer,
} from './engine';
import type { LobbyPlayer, TerritoryCard } from './types';

const SAMPLE_4_PLAYERS: LobbyPlayer[] = [
  { id: 'p1', name: 'Efisio', color: 'rosso', isBot: false, isHost: true, connected: true, ready: true },
  { id: 'p2', name: 'Eleonora', color: 'blu', isBot: false, isHost: false, connected: true, ready: true },
  { id: 'p3', name: 'Gigi', color: 'oro', isBot: false, isHost: false, connected: true, ready: true },
  { id: 'p4', name: 'Grazia', color: 'verde', isBot: false, isHost: false, connected: true, ready: true },
];

describe('Metropolitan Cagliari & Costa Sud-Est Map Integrity', () => {
  it('has exact classic Risiko count of 42 unique territories across 7 Continents', () => {
    expect(TERRITORIES).toHaveLength(42);
    expect(ZONES).toHaveLength(7);
    const ids = new Set(TERRITORIES.map((t) => t.id));
    expect(ids.size).toBe(42);

    const totalInZones = ZONES.reduce((sum, z) => sum + ZONE_TERRITORIES[z.id].length, 0);
    expect(totalInZones).toBe(42);
    expect(TERRITORY_BY_ID.genneruxi?.name).toBe('Genneruxi');
    expect(TERRITORY_BY_ID.villasimius?.name).toContain('Villasimius');
    expect(TERRITORY_BY_ID.geremeas?.name).toContain('Geremeas');
    expect(MISSIONS.length).toBeGreaterThanOrEqual(16);
  });

  it('has symmetric adjacency, valid sea links, no self-loops, and full graph connectivity (Capoterra to Villasimius)', () => {
    for (const t of TERRITORIES) {
      expect(t.neighbors.length).toBeGreaterThanOrEqual(2);
      for (const n of t.neighbors) {
        expect(n).not.toBe(t.id);
        const neighbor = TERRITORY_BY_ID[n];
        expect(neighbor, `Missing neighbor ${n} referenced by ${t.id}`).toBeDefined();
        expect(
          neighbor.neighbors,
          `Asymmetric edge: ${t.id} -> ${n} without ${n} -> ${t.id}`,
        ).toContain(t.id);
      }
    }

    // Verify every rendered SEA_LINK corresponds to an actual symmetric adjacency
    for (const link of SEA_LINKS) {
      expect(TERRITORY_BY_ID[link.from]?.neighbors).toContain(link.to);
      expect(TERRITORY_BY_ID[link.to]?.neighbors).toContain(link.from);
    }

    // BFS from Castello should reach all 42 territories including Geremeas, Torre delle Stelle, Solanas & Villasimius
    const visited = new Set<string>(['castello']);
    const queue = ['castello'];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const n of TERRITORY_BY_ID[curr].neighbors) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    expect(visited.size).toBe(42);
  });
});

describe('Risiko Grande Cagliari Engine', () => {
  it('deals 42 territories fairly with exact starting army parity (30 in 4p, 35 in 3p, 40 in 2p) and hides opponent missions', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.42);
    let total = 0;
    state.players.forEach((p, idx) => {
      const owned = getPlayerTerritories(state, p.id);
      // Later turn-order players receive the 2 remainder territories (10, 10, 11, 11)
      expect(owned.length).toBe(idx >= 2 ? 11 : 10);
      total += owned.length;
      const totalArmies = owned.reduce((sum, id) => sum + state.territories[id].armies, 0);
      expect(totalArmies).toBe(30);
      expect(p.cards).toHaveLength(1);
    });
    expect(total).toBe(42);

    const viewP1 = sanitizeStateForPlayer(state, 'p1');
    const p1Self = viewP1.players.find((p) => p.id === 'p1')!;
    const p2Other = viewP1.players.find((p) => p.id === 'p2')!;
    expect(p1Self.missionId).toBeTruthy();
    expect(p1Self.cards).toHaveLength(1);
    expect(p2Other.missionId).toBeNull();
    expect(p2Other.cards).toHaveLength(0);
    expect(p2Other.cardCount).toBe(1);

    // 3-player parity: 14 territories and 35 armies each
    const state3 = createInitialGameState(SAMPLE_4_PLAYERS.slice(0, 3), 'missions', () => 0.31);
    for (const p of state3.players) {
      const owned = getPlayerTerritories(state3, p.id);
      expect(owned.length).toBe(14);
      expect(owned.reduce((s, id) => s + state3.territories[id].armies, 0)).toBe(35);
    }

    // 2-player parity: 21 territories and 40 armies each, never trivial count missions or turn-0 win
    for (let seed = 1; seed <= 10; seed++) {
      let s = seed * 0.071;
      const rng = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
      const state2 = createInitialGameState(SAMPLE_4_PLAYERS.slice(0, 2), 'missions', rng);
      for (const p of state2.players) {
        const owned = getPlayerTerritories(state2, p.id);
        expect(owned.length).toBe(21);
        expect(owned.reduce((acc, id) => acc + state2.territories[id].armies, 0)).toBe(40);
        expect(p.missionId).not.toBe('presidio_18');
        expect(p.missionId).not.toBe('grande_metropoli_24');
        expect(checkPlayerMission(state2, p)).toBeNull();
      }
    }
  });

  it('awards continent bonuses when controlling Capoterra (+2), Villasimius (+3), or Quartu (+4)', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.3);
    for (const tid of ZONE_TERRITORIES.capoterra) {
      state.territories[tid].ownerId = 'p1';
    }
    for (const tid of ZONE_TERRITORIES.villasimius) {
      state.territories[tid].ownerId = 'p1';
    }
    for (const tid of ZONE_TERRITORIES.quartu) {
      state.territories[tid].ownerId = 'p1';
    }
    const reinf = calculateReinforcements(state, 'p1');
    expect(reinf.zoneBonuses.some((z) => z.zoneId === 'capoterra' && z.bonus === 2)).toBe(true);
    expect(reinf.zoneBonuses.some((z) => z.zoneId === 'villasimius' && z.bonus === 3)).toBe(true);
    expect(reinf.zoneBonuses.some((z) => z.zoneId === 'quartu' && z.bonus === 4)).toBe(true);
    expect(reinf.total).toBeGreaterThanOrEqual(reinf.base + 9);
  });

  it('evaluates eliminate_color secret mission accurately', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.25);
    const p1 = state.players.find((p) => p.id === 'p1')!;
    const p2 = state.players.find((p) => p.id === 'p2')!;
    p1.missionId = 'elimina_blu';
    expect(checkPlayerMission(state, p1)).toBeNull();

    p2.eliminated = true;
    p2.eliminatedBy = p1.id;
    expect(checkPlayerMission(state, p1)).toContain('Caccia alle Armate Blu');
  });

  it('evaluates Italian Risiko card tris and territory ownership bonuses accurately', () => {
    const owned = new Set(['castello', 'quartu_centro']);
    const threeDiff: TerritoryCard[] = [
      { id: '1', territoryId: 'castello', symbol: 'fante', label: 'Castello' },
      { id: '2', territoryId: 'marina', symbol: 'cavaliere', label: 'Marina' },
      { id: '3', territoryId: 'quartu_centro', symbol: 'cannone', label: 'Quartu Centro' },
    ];
    const res = evaluateCardTris(threeDiff, owned);
    expect(res.valid).toBe(true);
    expect(res.baseBonus).toBe(10);
    expect(res.territoryBonus).toBe(4);
    expect(res.totalBonus).toBe(14);

    const jollyPair: TerritoryCard[] = [
      { id: 'j', territoryId: null, symbol: 'jolly', label: 'Jolly' },
      { id: 'a', territoryId: 'marina', symbol: 'fante', label: 'Marina' },
      { id: 'b', territoryId: 'stampace', symbol: 'fante', label: 'Stampace' },
    ];
    const jollyRes = evaluateCardTris(jollyPair, owned);
    expect(jollyRes.valid).toBe(true);
    expect(jollyRes.baseBonus).toBe(12);
  });

  it('enforces immediate mid-turn card trade when eliminating a player results in >= 5 cards', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.4);
    const attacker = state.players[state.currentPlayerIndex];
    const victim = state.players[(state.currentPlayerIndex + 1) % state.players.length];
    const bystander = state.players[(state.currentPlayerIndex + 2) % state.players.length];

    // Give victim only Marina so conquering Marina eliminates them
    for (const tid of Object.keys(state.territories)) {
      if (state.territories[tid].ownerId === victim.id) {
        state.territories[tid].ownerId = bystander.id;
      }
    }
    state.territories.castello = { ownerId: attacker.id, armies: 6 };
    state.territories.marina = { ownerId: victim.id, armies: 1 };
    state.phase = 'ATTACK';
    state.reinforcementsLeft = 0;

    attacker.cards = [
      { id: 'c1', territoryId: 'castello', symbol: 'fante', label: 'Castello' },
      { id: 'c2', territoryId: 'stampace', symbol: 'cavaliere', label: 'Stampace' },
      { id: 'c3', territoryId: 'villanova', symbol: 'cannone', label: 'Villanova' },
    ];
    victim.cards = [
      { id: 'c4', territoryId: 'genneruxi', symbol: 'fante', label: 'Genneruxi' },
      { id: 'c5', territoryId: 'marina', symbol: 'cavaliere', label: 'Marina' },
    ];

    let rollIdx = 0;
    const riggedRng = () => (rollIdx++ < 3 ? 0.99 : 0.01);
    let res = applyAction(
      state,
      attacker.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina' },
      riggedRng,
    );
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.players.find((p) => p.id === victim.id)?.eliminated).toBe(true);
    expect(state.players[state.currentPlayerIndex].cards).toHaveLength(5);

    // Complete pending conquest move -> should force immediate REINFORCE for mandatory tris!
    if (state.pendingConquest) {
      res = applyAction(state, attacker.id, { type: 'CONQUEST_MOVE', amount: 3 });
      expect(res.error).toBeUndefined();
      state = res.state;
    }

    expect(state.phase).toBe('REINFORCE');
    expect(state.midTurnReinforce).toBe(true);
    expect(hasMandatoryTris(state, state.players[state.currentPlayerIndex])).toBe(true);

    // Cannot skip turn or place armies before trading the mandatory tris
    expect(applyAction(state, attacker.id, { type: 'END_TURN' }).error).toBeTruthy();
    expect(
      applyAction(state, attacker.id, {
        type: 'PLACE_ARMIES',
        territoryId: 'castello',
        amount: 1,
      }).error,
    ).toBeTruthy();

    // Trade tris -> receives bonus armies -> places them -> returns to ATTACK in the same turn!
    res = applyAction(state, attacker.id, {
      type: 'TRADE_CARDS',
      cardIds: ['c1', 'c2', 'c3'],
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.reinforcementsLeft).toBeGreaterThanOrEqual(10);

    res = applyAction(state, attacker.id, {
      type: 'PLACE_ARMIES',
      territoryId: 'castello',
      amount: state.reinforcementsLeft,
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.phase).toBe('ATTACK');
    expect(state.midTurnReinforce).toBe(false);
    expect(state.conqueredThisTurn).toBe(true);
  });

  it('sanitizes NaN and out-of-range numeric inputs without corrupting army counts', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.5);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];

    state.territories.castello = { ownerId: active.id, armies: 5 };
    state.territories.marina = { ownerId: other.id, armies: 1 };
    state.territories.stampace = { ownerId: active.id, armies: 4 };
    state.reinforcementsLeft = 3;

    // NaN in PLACE_ARMIES clamps to 1
    let res = applyAction(state, active.id, {
      type: 'PLACE_ARMIES',
      territoryId: 'castello',
      amount: Number.NaN,
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(Number.isFinite(state.territories.castello.armies)).toBe(true);
    expect(state.territories.castello.armies).toBe(6);

    // Finish reinforce
    res = applyAction(state, active.id, {
      type: 'PLACE_ARMIES',
      territoryId: 'castello',
      amount: 999,
    });
    state = res.state;
    expect(state.phase).toBe('ATTACK');

    // NaN diceCount in ATTACK falls back cleanly to valid dice
    let rollIdx = 0;
    const riggedRng = () => (rollIdx++ < 3 ? 0.99 : 0.01);
    res = applyAction(
      state,
      active.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina', diceCount: Number.NaN },
      riggedRng,
    );
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.lastCombat?.attackerDice.length).toBeGreaterThanOrEqual(1);

    // NaN in CONQUEST_MOVE clamps cleanly to minMove
    if (state.pendingConquest) {
      res = applyAction(state, active.id, { type: 'CONQUEST_MOVE', amount: Number.NaN });
      expect(res.error).toBeUndefined();
      state = res.state;
      expect(Number.isFinite(state.territories.marina.armies)).toBe(true);
      expect(Number.isFinite(state.territories.castello.armies)).toBe(true);
    }

    // NaN in FORTIFY clamps cleanly to 1
    state = applyAction(state, active.id, { type: 'END_ATTACK_PHASE' }).state;
    res = applyAction(state, active.id, {
      type: 'FORTIFY',
      fromId: 'stampace',
      toId: 'marina',
      amount: Number.NaN,
    });
    expect(res.error).toBeUndefined();
    expect(Number.isFinite(res.state.territories.stampace.armies)).toBe(true);
    expect(Number.isFinite(res.state.territories.marina.armies)).toBe(true);
  });

  it('produces compact Blitz summary metadata without flooding the event log', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.4);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];

    state.phase = 'ATTACK';
    state.reinforcementsLeft = 0;
    state.territories.castello = { ownerId: active.id, armies: 15 };
    state.territories.marina = { ownerId: other.id, armies: 4 };
    const initialLogLen = state.log.length;

    let step = 0;
    const rng = () => (step++ % 6 < 3 ? 0.99 : 0.01);
    const res = applyAction(
      state,
      active.id,
      { type: 'BLITZ_ATTACK', fromId: 'castello', toId: 'marina' },
      rng,
    );
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.territories.marina.ownerId).toBe(active.id);
    expect(state.lastCombat?.blitzRolls).toBeGreaterThanOrEqual(2);
    expect(state.lastCombat?.totalDefenderLosses).toBe(4);
    // Only 1 summary log added (instead of 1 per roll)
    expect(state.log.length).toBeLessThanOrEqual(initialLogLen + 2);
  });

  it('prioritizes the active turn player when checking simultaneous victory conditions', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.25);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];
    const victim = state.players[(state.currentPlayerIndex + 2) % state.players.length];

    // Both active and other would satisfy their mission once victim is eliminated
    active.missionId = `elimina_${victim.color}`;
    other.missionId = `elimina_${victim.color}`;

    // Give other 24 territories so fallback triggers when victim dies, and victim only Marina
    let givenToOther = 0;
    for (const tid of Object.keys(state.territories)) {
      if (tid === 'castello') {
        state.territories[tid] = { ownerId: active.id, armies: 6 };
      } else if (tid === 'marina') {
        state.territories[tid] = { ownerId: victim.id, armies: 1 };
      } else if (givenToOther < 24) {
        state.territories[tid] = { ownerId: other.id, armies: 2 };
        givenToOther++;
      } else {
        state.territories[tid] = { ownerId: active.id, armies: 2 };
      }
    }
    state.phase = 'ATTACK';
    state.reinforcementsLeft = 0;

    let rollIdx = 0;
    const riggedRng = () => (rollIdx++ < 3 ? 0.99 : 0.01);
    const res = applyAction(
      state,
      active.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina' },
      riggedRng,
    );
    expect(res.state.phase).toBe('GAME_OVER');
    expect(res.state.winnerId).toBe(active.id);
  });

  it('allows Bot AI takeover to play a complete turn for a disconnected human player without deadlock', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.35);
    const disconnectedPlayer = state.players[state.currentPlayerIndex];
    disconnectedPlayer.connected = false;
    disconnectedPlayer.botTakeover = true;

    const startIdx = state.currentPlayerIndex;
    let steps = 0;
    while (state.currentPlayerIndex === startIdx && state.phase !== 'GAME_OVER' && steps < 60) {
      const action = computeBotAction(state);
      expect(action).not.toBeNull();
      const res = applyAction(state, disconnectedPlayer.id, action!, () => 0.5);
      expect(res.error).toBeUndefined();
      state = res.state;
      steps++;
    }

    expect(steps).toBeLessThan(60);
    expect(state.currentPlayerIndex !== startIdx || state.phase === 'GAME_OVER').toBe(true);
  });

  it('runs a complete reinforce -> attack -> conquest -> fortify -> next turn lifecycle', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.5);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];

    state.territories.castello = { ownerId: active.id, armies: 5 };
    state.territories.marina = { ownerId: other.id, armies: 1 };
    state.territories.stampace = { ownerId: active.id, armies: 3 };
    state.reinforcementsLeft = 3;

    let res = applyAction(state, active.id, {
      type: 'PLACE_ARMIES',
      territoryId: 'castello',
      amount: 3,
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.phase).toBe('ATTACK');
    expect(state.territories.castello.armies).toBe(8);

    let rollIdx = 0;
    const riggedRng = () => (rollIdx++ < 3 ? 0.99 : 0.01);
    res = applyAction(
      state,
      active.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina' },
      riggedRng,
    );
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.territories.marina.ownerId).toBe(active.id);
    expect(state.conqueredThisTurn).toBe(true);

    if (state.pendingConquest) {
      res = applyAction(state, active.id, { type: 'CONQUEST_MOVE', amount: 4 });
      expect(res.error).toBeUndefined();
      state = res.state;
      expect(state.territories.marina.armies).toBe(4);
      expect(state.territories.castello.armies).toBe(4);
    }

    res = applyAction(state, active.id, { type: 'END_ATTACK_PHASE' });
    state = res.state;
    expect(state.phase).toBe('FORTIFY');
    expect(areConnectedOwned(state, active.id, 'stampace', 'marina')).toBe(true);

    const prevCards = state.players[state.currentPlayerIndex].cards.length;
    res = applyAction(state, active.id, {
      type: 'FORTIFY',
      fromId: 'stampace',
      toId: 'marina',
      amount: 2,
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    const updatedActive = state.players.find((p) => p.id === active.id)!;
    expect(updatedActive.cards.length).toBe(prevCards + 1);
    expect(state.phase).toBe('REINFORCE');
    expect(state.players[state.currentPlayerIndex].id).not.toBe(active.id);
  });

  it('triggers GAME_OVER immediately on conquering final continent territory and on completing presidio_18 via FORTIFY', () => {
    // 1. Zones mission (casteddu_quartu) wins immediately on conquering the last missing territory
    const s1 = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.42);
    const active = s1.players[s1.currentPlayerIndex];
    const other = s1.players[(s1.currentPlayerIndex + 1) % s1.players.length];
    active.missionId = 'casteddu_quartu';
    s1.phase = 'ATTACK';
    s1.reinforcementsLeft = 0;

    for (const tid of [...ZONE_TERRITORIES.cagliari_centro, ...ZONE_TERRITORIES.quartu]) {
      s1.territories[tid] = { ownerId: active.id, armies: 3 };
    }
    // Leave only Marina in enemy hands, attacked from Castello
    s1.territories.marina = { ownerId: other.id, armies: 1 };
    s1.territories.castello = { ownerId: active.id, armies: 6 };

    let idx = 0;
    const rigged = () => (idx++ < 3 ? 0.99 : 0.01);
    const res1 = applyAction(s1, active.id, { type: 'ATTACK', fromId: 'castello', toId: 'marina' }, rigged);
    expect(res1.error).toBeUndefined();
    expect(res1.state.phase).toBe('GAME_OVER');
    expect(res1.state.winnerId).toBe(active.id);
    expect(res1.state.winReason).toContain('Cuore di Casteddu');

    // 2. presidio_18 wins immediately on FORTIFY moving 1 army onto the 18th territory
    const s2 = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.42);
    const p2Active = s2.players[s2.currentPlayerIndex];
    const p2Other = s2.players[(s2.currentPlayerIndex + 1) % s2.players.length];
    p2Active.missionId = 'presidio_18';
    s2.phase = 'FORTIFY';
    s2.reinforcementsLeft = 0;

    // Assign everything to other first, then give p2Active 18 territories (17 with 2+, 1 with 1)
    for (const t of TERRITORIES) {
      s2.territories[t.id] = { ownerId: p2Other.id, armies: 2 };
    }
    const chosen18 = ['castello', 'marina', ...TERRITORIES.map((t) => t.id).filter((id) => id !== 'castello' && id !== 'marina').slice(0, 16)];
    for (const tid of chosen18) {
      s2.territories[tid] = { ownerId: p2Active.id, armies: 2 };
    }
    s2.territories.castello = { ownerId: p2Active.id, armies: 4 };
    s2.territories.marina = { ownerId: p2Active.id, armies: 1 };

    const res2 = applyAction(s2, p2Active.id, { type: 'FORTIFY', fromId: 'castello', toId: 'marina', amount: 1 });
    expect(res2.error).toBeUndefined();
    expect(res2.state.phase).toBe('GAME_OVER');
    expect(res2.state.winnerId).toBe(p2Active.id);
    expect(res2.state.winReason).toContain('Presidio Metropolitano');
  });

  it('records lastReinforce metadata, attacker/defender colors on CombatEvent, and keeps event log compact (<= 20)', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.4);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];

    const myTerr = getPlayerTerritories(state, active.id)[0];
    const reinforceRes = applyAction(state, active.id, {
      type: 'PLACE_ARMIES',
      territoryId: myTerr,
      amount: 2,
    });
    expect(reinforceRes.error).toBeUndefined();
    state = reinforceRes.state;
    expect(state.lastReinforce).toMatchObject({
      playerId: active.id,
      playerColor: active.color,
      territoryId: myTerr,
      amount: 2,
    });

    const sanitized = sanitizeStateForPlayer(state, other.id);
    expect(sanitized.lastReinforce?.territoryId).toBe(myTerr);

    // Trigger combat and verify attackerColor & defenderColor are populated
    state.phase = 'ATTACK';
    state.reinforcementsLeft = 0;
    state.territories.castello = { ownerId: active.id, armies: 5 };
    state.territories.marina = { ownerId: other.id, armies: 2 };
    const atkRes = applyAction(
      state,
      active.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina', diceCount: 3 },
      () => 0.5,
    );
    expect(atkRes.error).toBeUndefined();
    expect(atkRes.state.lastCombat?.attackerColor).toBe(active.color);
    expect(atkRes.state.lastCombat?.defenderColor).toBe(other.color);
    expect(atkRes.state.lastCombat?.fromArmiesBefore).toBe(5);
    expect(atkRes.state.lastCombat?.toArmiesBefore).toBe(2);
    expect(atkRes.state.log.length).toBeLessThanOrEqual(20);
  });

  it('tracks match duration timestamps, freezes endedAt on GAME_OVER, and formats MM:SS / H:MM:SS', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.42);
    expect(state.startedAt).toBeGreaterThan(0);
    expect(state.endedAt).toBeNull();

    const sanitizedBefore = sanitizeStateForPlayer(state, 'p2');
    expect(sanitizedBefore.startedAt).toBe(state.startedAt);
    expect(sanitizedBefore.endedAt).toBeNull();

    // Format helper edge cases
    expect(formatMatchDuration(-5000)).toBe('00:00');
    expect(formatMatchDuration(0)).toBe('00:00');
    expect(formatMatchDuration(245_000)).toBe('04:05');
    expect(formatMatchDuration(3_723_000)).toBe('1:02:03');

    // Trigger GAME_OVER and confirm endedAt locks >= startedAt
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];
    for (const tid of Object.keys(state.territories)) {
      state.territories[tid] = { ownerId: active.id, armies: 3 };
    }
    state.territories.castello = { ownerId: active.id, armies: 6 };
    state.territories.marina = { ownerId: other.id, armies: 1 };
    state.phase = 'ATTACK';
    state.reinforcementsLeft = 0;

    let rollIdx = 0;
    const riggedRng = () => (rollIdx++ < 3 ? 0.99 : 0.01);
    const res = applyAction(
      state,
      active.id,
      { type: 'ATTACK', fromId: 'castello', toId: 'marina', diceCount: 3 },
      riggedRng,
    );
    expect(res.error).toBeUndefined();
    expect(res.state.phase).toBe('GAME_OVER');
    expect(res.state.endedAt).not.toBeNull();
    expect(res.state.endedAt!).toBeGreaterThanOrEqual(res.state.startedAt);

    const sanitizedAfter = sanitizeStateForPlayer(res.state, other.id);
    expect(sanitizedAfter.endedAt).toBe(res.state.endedAt);
  });

  it('maps all 13 Cagliari Easter egg zones and bundles local photo + MP3 strictly 1-to-1', async () => {
    const { getZoneEasterEggKind, getZoneMedia } = await import('../data/zoneMedia');
    expect(getZoneEasterEggKind('san_michele')).toBe('kekkeddu');
    expect(getZoneEasterEggKind('genneruxi')).toBe('sgribaz');
    expect(getZoneEasterEggKind('sant_elia_poetto')).toBe('sconvolts');
    expect(getZoneEasterEggKind('torre_stelle')).toBe('cool_caddish');
    expect(getZoneEasterEggKind('san_benedetto')).toBe('sonia');
    expect(getZoneEasterEggKind('villanova')).toBe('pdb');
    expect(getZoneEasterEggKind('quartu_centro')).toBe('in_testa');
    expect(getZoneEasterEggKind('mulinu_becciu')).toBe('uno');
    expect(getZoneEasterEggKind('sestu_centro')).toBe('fashtidio');
    expect(getZoneEasterEggKind('capoterra_centro')).toBe('ceh_ceh_ceh');
    expect(getZoneEasterEggKind('quartucciu_centro')).toBe('vele');
    expect(getZoneEasterEggKind('villasimius')).toBe('primo_molo');
    expect(getZoneEasterEggKind('pirri_centro')).toBe('pirri_cascata');
    expect(getZoneEasterEggKind('barracca_monreale')).toBe('pirri_cascata');
    expect(getZoneEasterEggKind('castello')).toBeNull();

    const expectedPrefixes: Record<string, string> = {
      kekkeddu: 'kekkeddu',
      sgribaz: 'sgribaz',
      sconvolts: 'sconvolts',
      cool_caddish: 'cool-caddish',
      sonia: 'sonia',
      pdb: 'pdb',
      in_testa: 'in-testa',
      uno: 'uno',
      fashtidio: 'fashtidio',
      ceh_ceh_ceh: 'ceh-ceh-ceh',
      vele: 'vele',
    };
    for (const [kind, prefix] of Object.entries(expectedPrefixes) as Array<
      [
        | 'kekkeddu'
        | 'sgribaz'
        | 'sconvolts'
        | 'cool_caddish'
        | 'sonia'
        | 'pdb'
        | 'in_testa'
        | 'uno'
        | 'fashtidio'
        | 'ceh_ceh_ceh'
        | 'vele',
        string,
      ]
    >) {
      const bundle = getZoneMedia(kind);
      expect(bundle.photos, `Expected 1 photo for ${kind}`).toHaveLength(1);
      expect(bundle.audioClips, `Expected 1 MP3 clip for ${kind}`).toHaveLength(1);
      expect(bundle.photos[0].toLowerCase()).toContain(prefix);
      expect(bundle.audioClips[0].toLowerCase()).toContain(prefix);
    }
  });

  it('records lastTris on TRADE_CARDS with Cagliari labels and broadcasts it to all players', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.41);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];
    state.territories.castello.ownerId = active.id;
    state.territories.marina.ownerId = other.id;
    state.territories.stampace.ownerId = other.id;

    active.cards = [
      { id: 't1', territoryId: 'castello', symbol: 'cannone', label: 'Castello' },
      { id: 't2', territoryId: 'marina', symbol: 'cannone', label: 'Marina' },
      { id: 't3', territoryId: 'stampace', symbol: 'cannone', label: 'Stampace' },
    ];

    const res = applyAction(state, active.id, {
      type: 'TRADE_CARDS',
      cardIds: ['t1', 't2', 't3'],
    });

    expect(res.error).toBeUndefined();
    expect(res.state.lastTris).not.toBeNull();
    expect(res.state.lastTris?.playerId).toBe(active.id);
    expect(res.state.lastTris?.comboLabel).toBe('3 Ichnusa');
    expect(res.state.lastTris?.cards).toHaveLength(3);
    expect(res.state.lastTris?.baseBonus).toBe(4);
    expect(res.state.lastTris?.territoryBonus).toBe(2);
    expect(res.state.lastTris?.totalBonus).toBe(6);

    const otherView = sanitizeStateForPlayer(res.state, other.id);
    expect(otherView.lastTris?.id).toBe(res.state.lastTris?.id);
    expect(otherView.lastTris?.comboLabel).toBe('3 Ichnusa');
    expect(otherView.lastTris?.totalBonus).toBe(6);
  });

  it('supports 5 and 6 players with classic Risiko armies (25 / 20), fair 42-territory deal, and distinct non-trivial missions', () => {
    const sixPlayers: LobbyPlayer[] = [
      ...SAMPLE_4_PLAYERS,
      { id: 'p5', name: 'Amsicora', color: 'viola', isBot: false, isHost: false, connected: true, ready: true },
      { id: 'p6', name: 'Mariano', color: 'nero', isBot: true, isHost: false, connected: true, ready: true },
    ];

    // 5 players: 8/8/8/9/9 territories, 25 armies each
    const state5 = createInitialGameState(sixPlayers.slice(0, 5), 'missions', () => 0.37);
    expect(state5.players).toHaveLength(5);
    let total5 = 0;
    const missions5 = new Set<string>();
    state5.players.forEach((p, idx) => {
      const owned = getPlayerTerritories(state5, p.id);
      expect(owned.length).toBe(idx >= 3 ? 9 : 8);
      total5 += owned.length;
      expect(owned.reduce((s, id) => s + state5.territories[id].armies, 0)).toBe(25);
      expect(checkPlayerMission(state5, p)).toBeNull();
      missions5.add(p.missionId);
    });
    expect(total5).toBe(42);
    expect(missions5.size).toBe(5);

    // 6 players: exact 7 territories each (42 / 6 = 7), 20 armies each, 6 unique missions
    const state6 = createInitialGameState(sixPlayers, 'missions', () => 0.29);
    expect(state6.players).toHaveLength(6);
    let total6 = 0;
    const missions6 = new Set<string>();
    state6.players.forEach((p) => {
      const owned = getPlayerTerritories(state6, p.id);
      expect(owned.length).toBe(7);
      total6 += owned.length;
      expect(owned.reduce((s, id) => s + state6.territories[id].armies, 0)).toBe(20);
      expect(checkPlayerMission(state6, p)).toBeNull();
      missions6.add(p.missionId);
    });
    expect(total6).toBe(42);
    expect(missions6.size).toBe(6);
    // First player starts with 7 territories -> floor(7/3) = 2 base reinforcements
    expect(state6.reinforcementsLeft).toBe(calculateReinforcements(state6, state6.players[0].id).total);
  });

  it('calculates Italian Risiko reinforcements as floor(territories / 3) with minimum 1 army', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.42);
    // Pick territories spread across different zones so no full continent bonus interferes
    const spreadIds = [
      'capoterra_centro',
      'sestu_centro',
      'quartucciu_centro',
      'villasimius',
      'quartu_centro',
      'genneruxi',
      'castello',
      'marina',
      'stampace',
      'villanova',
      'poetto_quartu',
      'geremeas',
    ];
    const cases: Array<[number, number]> = [
      [1, 1],
      [2, 1],
      [3, 1],
      [5, 1],
      [6, 2],
      [7, 2],
      [8, 2],
      [9, 3],
      [12, 4],
    ];
    for (const [terrCount, expectedBase] of cases) {
      for (const tid of Object.keys(state.territories)) {
        state.territories[tid].ownerId = 'p2';
      }
      for (let i = 0; i < terrCount; i++) {
        state.territories[spreadIds[i]].ownerId = 'p1';
      }
      const res = calculateReinforcements(state, 'p1');
      expect(res.base, `Expected ${expectedBase} base armies for ${terrCount} territories`).toBe(expectedBase);
      expect(res.zoneBonuses).toHaveLength(0);
      expect(res.total).toBe(expectedBase);
    }
  });
});
