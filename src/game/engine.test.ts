import { describe, expect, it } from 'vitest';
import { TERRITORIES, TERRITORY_BY_ID, ZONES, ZONE_TERRITORIES } from '../data/cagliariMap';
import {
  applyAction,
  areConnectedOwned,
  calculateReinforcements,
  createInitialGameState,
  evaluateCardTris,
  getPlayerTerritories,
  sanitizeStateForPlayer,
} from './engine';
import type { LobbyPlayer, TerritoryCard } from './types';

const SAMPLE_4_PLAYERS: LobbyPlayer[] = [
  { id: 'p1', name: 'Efisio', color: 'rosso', isBot: false, isHost: true, connected: true, ready: true },
  { id: 'p2', name: 'Eleonora', color: 'blu', isBot: false, isHost: false, connected: true, ready: true },
  { id: 'p3', name: 'Gigi', color: 'oro', isBot: false, isHost: false, connected: true, ready: true },
  { id: 'p4', name: 'Grazia', color: 'verde', isBot: false, isHost: false, connected: true, ready: true },
];

describe('Cagliari Map Integrity', () => {
  it('has exactly 32 unique quartieri across 6 zones', () => {
    expect(TERRITORIES).toHaveLength(32);
    expect(ZONES).toHaveLength(6);
    const ids = new Set(TERRITORIES.map((t) => t.id));
    expect(ids.size).toBe(32);

    const totalInZones = ZONES.reduce((sum, z) => sum + ZONE_TERRITORIES[z.id].length, 0);
    expect(totalInZones).toBe(32);
  });

  it('has symmetric adjacency with no self-loops and full graph connectivity', () => {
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

    // BFS from Castello should reach all 32 quartieri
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
    expect(visited.size).toBe(32);
  });
});

describe('Risiko Cagliari Engine', () => {
  it('deals 8 quartieri each for 4 players and hides secret missions from opponents', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.42);
    for (const p of state.players) {
      expect(getPlayerTerritories(state, p.id)).toHaveLength(8);
      expect(p.cards).toHaveLength(1);
    }

    const viewP1 = sanitizeStateForPlayer(state, 'p1');
    const p1Self = viewP1.players.find((p) => p.id === 'p1')!;
    const p2Other = viewP1.players.find((p) => p.id === 'p2')!;
    expect(p1Self.missionId).toBeTruthy();
    expect(p1Self.cards).toHaveLength(1);
    expect(p2Other.missionId).toBeNull();
    expect(p2Other.cards).toHaveLength(0);
    expect(p2Other.cardCount).toBe(1);
  });

  it('awards zone bonus when owning all quartieri in Laguna & Santa Gilla', () => {
    const state = createInitialGameState(SAMPLE_4_PLAYERS, 'missions', () => 0.3);
    for (const tid of ZONE_TERRITORIES.laguna_santa_gilla) {
      state.territories[tid].ownerId = 'p1';
    }
    const reinf = calculateReinforcements(state, 'p1');
    expect(reinf.zoneBonuses.some((z) => z.zoneId === 'laguna_santa_gilla' && z.bonus === 2)).toBe(
      true,
    );
    expect(reinf.total).toBeGreaterThanOrEqual(reinf.base + 2);
  });

  it('evaluates Italian Risiko card tris and territory ownership bonuses accurately', () => {
    const owned = new Set(['castello', 'poetto']);
    const threeDiff: TerritoryCard[] = [
      { id: '1', territoryId: 'castello', symbol: 'fante', label: 'Castello' },
      { id: '2', territoryId: 'marina', symbol: 'cavaliere', label: 'Marina' },
      { id: '3', territoryId: 'poetto', symbol: 'cannone', label: 'Poetto' },
    ];
    const res = evaluateCardTris(threeDiff, owned);
    expect(res.valid).toBe(true);
    expect(res.baseBonus).toBe(10);
    expect(res.territoryBonus).toBe(4); // castello + poetto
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

  it('runs a complete reinforce -> attack -> conquest -> fortify -> next turn lifecycle', () => {
    let state = createInitialGameState(SAMPLE_4_PLAYERS, 'domination', () => 0.5);
    const active = state.players[state.currentPlayerIndex];
    const other = state.players[(state.currentPlayerIndex + 1) % state.players.length];

    // Setup deterministic neighbors: castello (active, 5) attacks marina (other, 1)
    state.territories.castello = { ownerId: active.id, armies: 5 };
    state.territories.marina = { ownerId: other.id, armies: 1 };
    state.territories.stampace = { ownerId: active.id, armies: 3 };
    state.reinforcementsLeft = 3;

    // 1. Place all 3 reinforcements on Castello -> transitions to ATTACK
    let res = applyAction(state, active.id, {
      type: 'PLACE_ARMIES',
      territoryId: 'castello',
      amount: 3,
    });
    expect(res.error).toBeUndefined();
    state = res.state;
    expect(state.phase).toBe('ATTACK');
    expect(state.territories.castello.armies).toBe(8);

    // 2. Attack Marina with deterministic RNG where attacker rolls 6,6,6 and defender rolls 1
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

    // Complete pending conquest move if prompted
    if (state.pendingConquest) {
      res = applyAction(state, active.id, { type: 'CONQUEST_MOVE', amount: 4 });
      expect(res.error).toBeUndefined();
      state = res.state;
      expect(state.territories.marina.armies).toBe(4);
      expect(state.territories.castello.armies).toBe(4);
    }

    // 3. End attack phase -> FORTIFY
    res = applyAction(state, active.id, { type: 'END_ATTACK_PHASE' });
    state = res.state;
    expect(state.phase).toBe('FORTIFY');
    expect(areConnectedOwned(state, active.id, 'stampace', 'marina')).toBe(true);

    // 4. Fortify from Stampace to Marina -> ends turn & draws 1 card!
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
});
