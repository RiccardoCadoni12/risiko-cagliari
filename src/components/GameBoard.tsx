import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Check,
  Clock,
  Dices,
  Flame,
  Info,
  Layers,
  MapPin,
  MessageCircle,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import type { AppTheme } from '../App';
import { TERRITORY_BY_ID, ZONE_BY_ID } from '../data/cagliariMap';
import {
  areConnectedOwned,
  formatMatchDuration,
  getControlledZones,
  getPlayerTerritories,
  hasMandatoryTris,
  isAiControlled,
} from '../game/engine';
import { COLOR_BY_ID, type ChatMessage, type ClientGameView, type TrisEvent } from '../game/types';
import type { RoomManager, SessionSnapshot } from '../net/p2pRoom';
import {
  getMasterVolume,
  isSoundMuted,
  playChatPing,
  playReinforcePop,
  playTrisFanfare,
  preloadAudioClips,
  setMasterVolume,
  setSoundMuted,
  stopEasterEggAudio,
  unlockAudio,
} from '../utils/soundFx';
import { getAllZoneAudioUrls, getAllZonePhotoUrls } from '../data/zoneMedia';
import { CagliariShieldIcon } from './CagliariIcons';
import { CagliariMap } from './CagliariMap';
import { ChatDrawer } from './ChatDrawer';
import { CombatBanner } from './CombatBanner';
import { TrisBanner } from './TrisBanner';
import {
  ZoneEasterEggBanner,
  getZoneEasterEggKind,
  playZoneEasterEggAudio,
  type ZoneEasterEggEvent,
} from './ZoneEasterEgg';
import {
  CardsModal,
  MissionModal,
  RoomInfoModal,
  SYMBOL_META,
  StartBriefingModal,
  VictoryModal,
  ZonesModal,
} from './Modals';

interface GameBoardProps {
  snapshot: SessionSnapshot;
  game: ClientGameView;
  manager: RoomManager;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const PHASE_STEPS: { key: 'REINFORCE' | 'ATTACK' | 'FORTIFY'; num: string; label: string }[] = [
  { key: 'REINFORCE', num: '1', label: 'Rinforzi' },
  { key: 'ATTACK', num: '2', label: 'Attacca' },
  { key: 'FORTIFY', num: '3', label: 'Sposta' },
];

export const GameBoard: React.FC<GameBoardProps> = ({
  snapshot,
  game,
  manager,
  theme,
  onToggleTheme,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [diceChoice, setDiceChoice] = useState<number>(3);
  const [moveAmount, setMoveAmount] = useState<number>(1);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [cardToast, setCardToast] = useState<string | null>(null);
  const [reinforceToast, setReinforceToast] = useState<{
    text: string;
    color: string;
  } | null>(null);
  const [activeTris, setActiveTris] = useState<TrisEvent | null>(null);
  const [soundMuted, setMutedState] = useState<boolean>(() => isSoundMuted());
  const [volumePct, setVolumePct] = useState<number>(() => Math.round(getMasterVolume() * 100));
  const [volumeOpen, setVolumeOpen] = useState<boolean>(false);
  const [attackCooling, setAttackCooling] = useState(false);

  const [openModal, setOpenModal] = useState<
    'none' | 'briefing' | 'cards' | 'mission' | 'zones' | 'info' | 'victory'
  >(() => (snapshot.restoredFromReload ? 'none' : 'briefing'));
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPreview, setChatPreview] = useState<ChatMessage | null>(null);
  const chatMessages = snapshot.room?.chat ?? [];
  const [lastReadChatId, setLastReadChatId] = useState<number>(() =>
    chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].id : 0,
  );
  const [showCombatToast, setShowCombatToast] = useState(false);
  const [activeEasterEgg, setActiveEasterEgg] = useState<ZoneEasterEggEvent | null>(null);
  const [settledCombatId, setSettledCombatId] = useState<number | null>(() =>
    snapshot.restoredFromReload ? (game.lastCombat?.id ?? null) : null,
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live 1-second match duration ticker (stops automatically once game ends)
  useEffect(() => {
    if (game.endedAt) {
      setNowMs(game.endedAt);
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [game.id, game.endedAt]);

  const matchDurationLabel = formatMatchDuration(
    Math.max(0, (game.endedAt ?? nowMs) - (game.startedAt || nowMs)),
  );

  const seenGameId = useRef<string>(game.id);
  const seenCardIds = useRef<Set<string> | null>(null);
  const announcedVictoryGameId = useRef<string | null>(null);
  const seenChatToastId = useRef<number>(
    chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].id : 0,
  );
  const seenReinforceId = useRef<number | null>(
    snapshot.restoredFromReload ? (game.lastReinforce?.id ?? null) : null,
  );
  const seenCombatId = useRef<number | null>(
    snapshot.restoredFromReload ? (game.lastCombat?.id ?? null) : null,
  );
  const seenTrisId = useRef<number | null>(
    snapshot.restoredFromReload ? (game.lastTris?.id ?? null) : null,
  );
  const attackCooldownTimer = useRef<number | null>(null);
  const eggClipCounters = useRef<Partial<Record<ZoneEasterEggEvent['kind'], number>>>({});
  const eggAudioEndTimer = useRef<number | null>(null);
  const playingEggKindRef = useRef<ZoneEasterEggEvent['kind'] | null>(null);
  const lastClickEggRef = useRef<{
    toId: string;
    kind: ZoneEasterEggEvent['kind'];
    clipIndex: number;
    ts: number;
  } | null>(null);

  const scheduleEggCloseAfterAudio = (kind: ZoneEasterEggEvent['kind']) => {
    if (playingEggKindRef.current === kind) {
      playingEggKindRef.current = null;
    }
    if (eggAudioEndTimer.current !== null) {
      window.clearTimeout(eggAudioEndTimer.current);
    }
    eggAudioEndTimer.current = window.setTimeout(() => {
      setActiveEasterEgg((cur) => (cur?.kind === kind ? null : cur));
      eggAudioEndTimer.current = null;
    }, 1400);
  };

  const fireClickAttackEasterEgg = (toId: string) => {
    const kind = getZoneEasterEggKind(toId);
    if (!kind) return;
    // Avoid restarting the exact same clip from 0s during rapid consecutive attacks on the same territory
    if (playingEggKindRef.current === kind && activeEasterEgg?.kind === kind) {
      lastClickEggRef.current = {
        toId,
        kind,
        clipIndex: activeEasterEgg.clipIndex ?? 0,
        ts: Date.now(),
      };
      return;
    }
    if (eggAudioEndTimer.current !== null) {
      window.clearTimeout(eggAudioEndTimer.current);
      eggAudioEndTimer.current = null;
    }
    const nextClip = eggClipCounters.current[kind] ?? 0;
    eggClipCounters.current[kind] = nextClip + 1;
    playingEggKindRef.current = kind;
    playZoneEasterEggAudio(kind, nextClip, () => scheduleEggCloseAfterAudio(kind));
    lastClickEggRef.current = { toId, kind, clipIndex: nextClip, ts: Date.now() };
  };

  // Synchronous (0-frame flicker) check: while a new combat's dice are still tumbling,
  // hold the map, player totals, conquest dock, and victory modal at pre-combat values!
  const isDiceRolling = Boolean(
    game.lastCombat &&
      game.lastCombat.id !== settledCombatId &&
      typeof game.lastCombat.fromArmiesBefore === 'number' &&
      typeof game.lastCombat.toArmiesBefore === 'number',
  );

  // Unlock iOS/Android Web Audio on first user interaction anywhere in the game board
  useEffect(() => {
    const onFirstGesture = () => unlockAudio();
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('touchend', onFirstGesture, { passive: true });
    window.addEventListener('click', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('touchend', onFirstGesture);
      window.removeEventListener('click', onFirstGesture);
    };
  }, []);

  // Preload & pre-decode all Cagliari zone MP3s and photos into RAM right after initial paint
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadAudioClips(getAllZoneAudioUrls());
      for (const photoUrl of getAllZonePhotoUrls()) {
        const img = new Image();
        img.decoding = 'async';
        img.src = photoUrl;
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, []);

  // Lock page-level pinch/ctrl-wheel zoom so zooming ALWAYS moves ONLY the map, never the HUD
  useEffect(() => {
    const preventPinchZoom = (e: Event) => {
      e.preventDefault();
    };
    const preventMultiTouchZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const preventCtrlWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    document.addEventListener('gesturestart', preventPinchZoom, { passive: false });
    document.addEventListener('gesturechange', preventPinchZoom, { passive: false });
    document.addEventListener('gestureend', preventPinchZoom, { passive: false });
    document.addEventListener('touchmove', preventMultiTouchZoom, { passive: false });
    window.addEventListener('wheel', preventCtrlWheelZoom, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', preventPinchZoom);
      document.removeEventListener('gesturechange', preventPinchZoom);
      document.removeEventListener('gestureend', preventPinchZoom);
      document.removeEventListener('touchmove', preventMultiTouchZoom);
      window.removeEventListener('wheel', preventCtrlWheelZoom);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (attackCooldownTimer.current !== null) {
        window.clearTimeout(attackCooldownTimer.current);
      }
      stopEasterEggAudio();
    };
  }, []);

  const toggleSoundMute = () => {
    unlockAudio();
    setMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      if (next) {
        stopEasterEggAudio();
      } else {
        setVolumePct(Math.round(getMasterVolume() * 100));
      }
      return next;
    });
  };

  const handleVolumeChange = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
    unlockAudio();
    setVolumePct(clamped);
    setMasterVolume(clamped / 100);
    const nowMuted = clamped === 0;
    setMutedState(nowMuted);
    if (nowMuted) {
      stopEasterEggAudio();
    }
  };

  useEffect(() => {
    if (!volumeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVolumeOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [volumeOpen]);

  const triggerAttackCooldown = (ms: number) => {
    setAttackCooling(true);
    if (attackCooldownTimer.current !== null) {
      window.clearTimeout(attackCooldownTimer.current);
    }
    attackCooldownTimer.current = window.setTimeout(() => {
      setAttackCooling(false);
      attackCooldownTimer.current = null;
    }, ms);
  };

  useEffect(() => {
    if (seenGameId.current !== game.id) {
      seenGameId.current = game.id;
      seenCardIds.current = null;
      announcedVictoryGameId.current = null;
      seenReinforceId.current = null;
      seenCombatId.current = null;
      seenTrisId.current = null;
      setActiveTris(null);
      setActiveEasterEgg(null);
      stopEasterEggAudio();
      setSettledCombatId(null);
      setCardToast(null);
      setReinforceToast(null);
      setShowCombatToast(false);
      setOpenModal('briefing');
    }
  }, [game.id]);

  // Celebrate victory on ALL phones right after the winning dice land (never spoiling mid-roll!)
  useEffect(() => {
    if (game.phase !== 'GAME_OVER' || !game.winnerId || isDiceRolling) return;
    if (announcedVictoryGameId.current === game.id) return;
    announcedVictoryGameId.current = game.id;
    setShowCombatToast(false);
    setOpenModal('victory');
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([80, 50, 140]);
      } catch {
        // ignore
      }
    }
  }, [game.phase, game.winnerId, game.id, isDiceRolling]);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const isMyTurn =
    Boolean(currentPlayer) &&
    currentPlayer.id === snapshot.myPlayerId &&
    !isAiControlled(currentPlayer) &&
    game.phase !== 'GAME_OVER';

  const isHost = snapshot.kind === 'online-host' || snapshot.kind === 'local';
  const me = game.players.find((p) => p.id === snapshot.myPlayerId);
  const activeColor = currentPlayer ? COLOR_BY_ID[currentPlayer.color] : COLOR_BY_ID.rosso;

  // Detect reinforcement placements: play subtle pop sound and show clear banner when another player/Bot reinforces
  useEffect(() => {
    const ev = game.lastReinforce;
    if (!ev || ev.id === seenReinforceId.current) return;
    seenReinforceId.current = ev.id;
    playReinforcePop();

    if (ev.playerId !== snapshot.myPlayerId) {
      const actor = game.players.find((p) => p.id === ev.playerId);
      const tName = TERRITORY_BY_ID[ev.territoryId]?.shortName ?? ev.territoryId;
      const col = COLOR_BY_ID[ev.playerColor]?.fill ?? '#1c7c54';
      setReinforceToast({
        text: `${actor?.name ?? 'Giocatore'} piazza +${ev.amount} su ${tName}`,
        color: col,
      });
      const t = window.setTimeout(() => setReinforceToast(null), 1500);
      return () => window.clearTimeout(t);
    }
  }, [game.lastReinforce?.id, game.players, snapshot.myPlayerId]);

  // Detect Card Tris plays (from ANY player or Bot) and broadcast celebratory animation + fanfare!
  useEffect(() => {
    const tris = game.lastTris;
    if (!tris || tris.id === seenTrisId.current) return;
    seenTrisId.current = tris.id;
    setActiveTris(tris);
    playTrisFanfare();
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([45, 35, 90]);
      } catch {
        // ignore
      }
    }
    const t = window.setTimeout(() => {
      setActiveTris((cur) => (cur?.id === tris.id ? null : cur));
    }, 3800);
    return () => window.clearTimeout(t);
  }, [game.lastTris?.id]);

  // Track unread chat messages and show a brief tappable preview when a friend writes while tendina is closed
  const latestChatMsg = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
  const unreadChatCount = useMemo(
    () =>
      chatOpen
        ? 0
        : chatMessages.filter((m) => m.id > lastReadChatId && m.playerId !== snapshot.myPlayerId)
            .length,
    [chatOpen, chatMessages, lastReadChatId, snapshot.myPlayerId],
  );

  useEffect(() => {
    if (chatOpen && latestChatMsg) {
      setLastReadChatId(latestChatMsg.id);
      setChatPreview(null);
    }
  }, [chatOpen, latestChatMsg?.id]);

  useEffect(() => {
    if (!latestChatMsg || latestChatMsg.id <= seenChatToastId.current) return;
    seenChatToastId.current = latestChatMsg.id;
    if (latestChatMsg.playerId === snapshot.myPlayerId) {
      setLastReadChatId(latestChatMsg.id);
      return;
    }
    playChatPing();
    if (!chatOpen) {
      setChatPreview(latestChatMsg);
      const t = window.setTimeout(() => {
        setChatPreview((cur) => (cur?.id === latestChatMsg.id ? null : cur));
      }, 2400);
      return () => window.clearTimeout(t);
    }
  }, [latestChatMsg?.id, chatOpen, snapshot.myPlayerId]);

  // Detect newly drawn or captured cards for the local viewer and show clear feedback
  useEffect(() => {
    if (!me) return;
    if (seenCardIds.current === null) {
      seenCardIds.current = new Set(me.cards.map((c) => c.id));
      return;
    }
    const added = me.cards.filter((c) => !seenCardIds.current!.has(c.id));
    seenCardIds.current = new Set(me.cards.map((c) => c.id));
    if (added.length === 1) {
      const card = added[0];
      const meta = SYMBOL_META[card.symbol];
      setCardToast(`🃏 Carta pescata: ${card.label} (${meta.emoji} ${meta.label})!`);
    } else if (added.length > 1) {
      setCardToast(`🃏 Hai catturato ${added.length} Carte Territorio!`);
    }
  }, [me?.id, me?.cards]);

  useEffect(() => {
    if (!cardToast) return;
    const t = window.setTimeout(() => setCardToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [cardToast]);

  const flashHint = (text: string) => {
    setHintMsg(text);
  };

  useEffect(() => {
    if (!hintMsg) return;
    const t = window.setTimeout(() => setHintMsg(null), 2000);
    return () => window.clearTimeout(t);
  }, [hintMsg]);

  // Clear selection when turn or phase changes
  useEffect(() => {
    setSelectedId(null);
    setTargetId(null);
    setHintMsg(null);
  }, [game.currentPlayerIndex, game.phase]);

  // Keep dice choice clamped to valid attacker dice
  useEffect(() => {
    if (selectedId && game.phase === 'ATTACK') {
      const maxD = Math.min(3, Math.max(1, (game.territories[selectedId]?.armies ?? 2) - 1));
      setDiceChoice(maxD);
    }
  }, [selectedId, game.phase, game.territories]);

  // Light mobile vibration when it becomes your turn
  const prevTurnKey = useRef('');
  useEffect(() => {
    const key = `${game.turnNumber}-${game.currentPlayerIndex}`;
    if (key !== prevTurnKey.current) {
      prevTurnKey.current = key;
      if (isMyTurn && 'vibrate' in navigator) {
        try {
          navigator.vibrate(40);
        } catch {
          // ignore
        }
      }
    }
  }, [game.turnNumber, game.currentPlayerIndex, isMyTurn]);

  // Live animated dice combat banner ONLY when a genuinely new combat.id arrives (stays visible 7s or until closed)
  useEffect(() => {
    const ev = game.lastCombat;
    if (!ev || ev.id === seenCombatId.current) return;
    seenCombatId.current = ev.id;
    setShowCombatToast(true);

    const eggKind = getZoneEasterEggKind(ev.toId);
    if (eggKind) {
      const clickMatch =
        lastClickEggRef.current &&
        lastClickEggRef.current.toId === ev.toId &&
        lastClickEggRef.current.kind === eggKind &&
        Date.now() - lastClickEggRef.current.ts < 3000
          ? lastClickEggRef.current
          : null;
      lastClickEggRef.current = null;

      const clipIndex = clickMatch
        ? clickMatch.clipIndex
        : (eggClipCounters.current[eggKind] ?? 0);
      if (!clickMatch) {
        eggClipCounters.current[eggKind] = clipIndex + 1;
      }

      setActiveEasterEgg({
        id: `${ev.id}-${eggKind}`,
        kind: eggKind,
        territoryId: ev.toId,
        clipIndex,
        playedInClick: Boolean(clickMatch),
      });
    }

    const hideTimer = window.setTimeout(() => setShowCombatToast(false), 7_000);
    // Safety fallback so map numbers can never remain frozen if banner was unmounted/hidden
    const maxRollMs = ev.blitzRolls && ev.blitzRolls > 1 ? 2100 : 1700;
    const settleFallback = window.setTimeout(() => {
      setSettledCombatId((prev) => (prev === ev.id ? prev : ev.id));
    }, maxRollMs);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(settleFallback);
    };
  }, [game.lastCombat?.id]);

  // Safety ceiling for zone Easter egg banner (normal clips auto-close 1.4s after real audio ends)
  useEffect(() => {
    if (!activeEasterEgg) {
      playingEggKindRef.current = null;
      return;
    }
    const durationMs =
      activeEasterEgg.kind === 'primo_molo' || activeEasterEgg.kind === 'pirri_cascata'
        ? 6_500
        : 16_000;
    const t = window.setTimeout(() => {
      setActiveEasterEgg((cur) => (cur?.id === activeEasterEgg.id ? null : cur));
    }, durationMs);
    return () => window.clearTimeout(t);
  }, [activeEasterEgg?.id]);

  // Synchronized visual game view: holds pre-combat army numbers & territory ownership
  // until the EXACT millisecond the dice finish rolling!
  const displayedGame = useMemo<ClientGameView>(() => {
    if (!isDiceRolling || !game.lastCombat) return game;
    const c = game.lastCombat;
    return {
      ...game,
      phase: game.phase === 'GAME_OVER' ? 'ATTACK' : game.phase,
      pendingConquest: null,
      territories: {
        ...game.territories,
        [c.fromId]: {
          ownerId: c.attackerId,
          armies: c.fromArmiesBefore,
        },
        [c.toId]: {
          ownerId: c.defenderId,
          armies: c.toArmiesBefore,
        },
      },
    };
  }, [game, isDiceRolling]);

  // Sync slider defaults for pending conquest or fortify
  useEffect(() => {
    if (game.pendingConquest) {
      setMoveAmount(game.pendingConquest.maxMove);
    }
  }, [game.pendingConquest]);

  useEffect(() => {
    if (game.phase === 'FORTIFY' && selectedId && targetId) {
      const maxMovable = Math.max(1, (game.territories[selectedId]?.armies ?? 1) - 1);
      setMoveAmount(maxMovable);
    }
  }, [game.phase, selectedId, targetId, game.territories]);

  // Compact player stats for the always-visible Players Strip (synced with dice!)
  const playerStats = useMemo(() => {
    const counts = new Map<string, { territories: number; armies: number }>();
    for (const p of displayedGame.players) {
      counts.set(p.id, { territories: 0, armies: 0 });
    }
    for (const st of Object.values(displayedGame.territories)) {
      const entry = counts.get(st.ownerId);
      if (entry) {
        entry.territories += 1;
        entry.armies += st.armies;
      }
    }
    return counts;
  }, [displayedGame.players, displayedGame.territories]);

  // Compute map highlights
  const { selectableIds, targetIds } = useMemo(() => {
    const selectable = new Set<string>();
    const targets = new Set<string>();

    if (!isMyTurn || game.pendingConquest) {
      return { selectableIds: selectable, targetIds: targets };
    }

    const myTerrs = getPlayerTerritories(game, snapshot.myPlayerId);

    if (game.phase === 'REINFORCE') {
      myTerrs.forEach((id) => selectable.add(id));
    } else if (game.phase === 'ATTACK') {
      myTerrs.forEach((id) => {
        if ((game.territories[id]?.armies ?? 0) >= 2) {
          const hasEnemy = TERRITORY_BY_ID[id].neighbors.some(
            (n) => game.territories[n]?.ownerId !== snapshot.myPlayerId,
          );
          if (hasEnemy) selectable.add(id);
        }
      });
      if (selectedId && selectable.has(selectedId)) {
        for (const n of TERRITORY_BY_ID[selectedId].neighbors) {
          if (game.territories[n]?.ownerId !== snapshot.myPlayerId) {
            targets.add(n);
          }
        }
      }
    } else if (game.phase === 'FORTIFY') {
      myTerrs.forEach((id) => {
        if ((game.territories[id]?.armies ?? 0) >= 2) {
          const hasOwnedNeighbor = TERRITORY_BY_ID[id].neighbors.some(
            (n) => game.territories[n]?.ownerId === snapshot.myPlayerId,
          );
          if (hasOwnedNeighbor) selectable.add(id);
        }
      });
      if (selectedId && selectable.has(selectedId)) {
        for (const candidate of myTerrs) {
          if (
            candidate !== selectedId &&
            areConnectedOwned(game, snapshot.myPlayerId, selectedId, candidate)
          ) {
            targets.add(candidate);
          }
        }
      }
    }

    return { selectableIds: selectable, targetIds: targets };
  }, [game, isMyTurn, selectedId, snapshot.myPlayerId]);

  // Clear stale attack selection automatically after dice settle if attacker drops to 1 army or target is conquered
  useEffect(() => {
    if (isDiceRolling || !isMyTurn || game.phase !== 'ATTACK' || game.pendingConquest) return;
    if (selectedId && !selectableIds.has(selectedId)) {
      setSelectedId(null);
      setTargetId(null);
    } else if (targetId && game.territories[targetId]?.ownerId === snapshot.myPlayerId) {
      setTargetId(null);
    }
  }, [isDiceRolling, isMyTurn, game.phase, game.pendingConquest, game.territories, selectedId, targetId, selectableIds, snapshot.myPlayerId]);

  // Keep screen awake on iOS/Android during active match (especially useful for Host on LAN)
  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    const acquire = async () => {
      if (!nav.wakeLock || document.visibilityState !== 'visible') return;
      try {
        sentinel = await nav.wakeLock.request('screen');
      } catch {
        // unsupported or battery saver active
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void sentinel?.release().catch(() => {});
    };
  }, []);

  // Sorted owned territories for one-tap reinforcement picker (border territories first)
  const myReinforceTerritories = useMemo(() => {
    if (!isMyTurn || game.phase !== 'REINFORCE') return [];
    const owned = getPlayerTerritories(game, snapshot.myPlayerId);
    return owned.sort((a, b) => {
      const aBorder = TERRITORY_BY_ID[a].neighbors.some(
        (n) => game.territories[n]?.ownerId !== snapshot.myPlayerId,
      )
        ? 1
        : 0;
      const bBorder = TERRITORY_BY_ID[b].neighbors.some(
        (n) => game.territories[n]?.ownerId !== snapshot.myPlayerId,
      )
        ? 1
        : 0;
      if (aBorder !== bBorder) return bBorder - aBorder;
      return (game.territories[b]?.armies ?? 0) - (game.territories[a]?.armies ?? 0);
    });
  }, [game, isMyTurn, snapshot.myPlayerId]);

  // Auto-select a border territory during REINFORCE so the +1 / Tutte buttons work immediately!
  useEffect(() => {
    if (!isMyTurn || game.phase !== 'REINFORCE') return;
    if (selectedId && game.territories[selectedId]?.ownerId === snapshot.myPlayerId) return;
    if (myReinforceTerritories.length > 0) {
      setSelectedId(myReinforceTerritories[0]);
    }
  }, [isMyTurn, game.phase, selectedId, game.territories, snapshot.myPlayerId, myReinforceTerritories]);

  // Attackable neighbor list for quick buttons in the bottom dock
  const attackableNeighborIds = useMemo(() => {
    if (game.phase !== 'ATTACK' || !isMyTurn || !selectedId || !selectableIds.has(selectedId)) {
      return [];
    }
    return TERRITORY_BY_ID[selectedId].neighbors.filter(
      (n) => game.territories[n]?.ownerId !== snapshot.myPlayerId,
    );
  }, [game.phase, game.territories, isMyTurn, selectedId, selectableIds, snapshot.myPlayerId]);

  const mustTradeCards =
    isMyTurn && game.phase === 'REINFORCE' && Boolean(me && hasMandatoryTris(game, me));

  const reinforceTerritory = (tid: string, amount: number) => {
    if (mustTradeCards) {
      setOpenModal('cards');
      return;
    }
    const clamped = Math.max(1, Math.min(amount, game.reinforcementsLeft));
    setSelectedId(tid);
    manager.dispatchAction({ type: 'PLACE_ARMIES', territoryId: tid, amount: clamped });
    const leftAfter = game.reinforcementsLeft - clamped;
    const tName = TERRITORY_BY_ID[tid]?.shortName ?? tid;
    flashHint(
      leftAfter > 0
        ? `✓ +${clamped} ${clamped === 1 ? 'armata' : 'armate'} su ${tName} (${leftAfter} rimaste)`
        : `✓ Rinforzi completati su ${tName}! Ora sei in fase 2: Attacca!`,
    );
  };

  const handleSelectTerritory = (tid: string) => {
    if (game.pendingConquest) return;

    if (!isMyTurn) {
      setSelectedId((prev) => (prev === tid ? null : tid));
      return;
    }

    const ownerId = game.territories[tid]?.ownerId;
    const tName = TERRITORY_BY_ID[tid]?.shortName ?? tid;

    if (game.phase === 'REINFORCE') {
      if (ownerId === snapshot.myPlayerId) {
        reinforceTerritory(tid, 1);
      } else {
        flashHint(
          `Sei in fase 1 (Rinforzi): tocca un tuo territorio (con +) o usa i pulsanti verdi in basso per piazzare le ${game.reinforcementsLeft} armate!`,
        );
      }
      return;
    }

    if (game.phase === 'ATTACK') {
      // 1) Tapped a valid enemy target of currently selected attacker
      if (selectedId && targetIds.has(tid)) {
        setTargetId(tid);
        return;
      }

      // 2) Tapped own territory
      if (ownerId === snapshot.myPlayerId) {
        const armies = game.territories[tid]?.armies ?? 0;
        if (armies < 2) {
          flashHint(`${tName} ha solo 1 armata: servono almeno 2 armate per attaccare.`);
          return;
        }
        const enemyNeighbors = TERRITORY_BY_ID[tid].neighbors.filter(
          (n) => game.territories[n]?.ownerId !== snapshot.myPlayerId,
        );
        if (enemyNeighbors.length === 0) {
          flashHint(`${tName} non confina con nessun territorio nemico.`);
          return;
        }
        setSelectedId(tid);
        // If there is only 1 adjacent enemy, auto-select it so user can attack in 1 tap!
        setTargetId(enemyNeighbors.length === 1 ? enemyNeighbors[0] : null);
        return;
      }

      // 3) Smart reverse-tap: tapped an ENEMY territory directly -> auto-pick strongest bordering own territory!
      const eligibleSources = TERRITORY_BY_ID[tid].neighbors
        .filter(
          (n) =>
            game.territories[n]?.ownerId === snapshot.myPlayerId &&
            (game.territories[n]?.armies ?? 0) >= 2,
        )
        .sort((a, b) => (game.territories[b]?.armies ?? 0) - (game.territories[a]?.armies ?? 0));

      if (eligibleSources.length > 0) {
        setSelectedId(eligibleSources[0]);
        setTargetId(tid);
      } else {
        flashHint(
          `Per attaccare ${tName} devi possedere un territorio confinante con almeno 2 armate.`,
        );
      }
      return;
    }

    if (game.phase === 'FORTIFY') {
      if (selectedId && targetIds.has(tid)) {
        setTargetId(tid);
        return;
      }
      if (ownerId === snapshot.myPlayerId) {
        if ((game.territories[tid]?.armies ?? 0) < 2) {
          flashHint(`${tName} ha solo 1 armata (devi lasciarne almeno 1 a presidio).`);
          return;
        }
        const hasOwnedNeighbor = TERRITORY_BY_ID[tid].neighbors.some(
          (n) => game.territories[n]?.ownerId === snapshot.myPlayerId,
        );
        if (!hasOwnedNeighbor) {
          flashHint(`${tName} non è collegato ad altri tuoi territori.`);
          return;
        }
        setSelectedId(tid);
        setTargetId(null);
      } else {
        flashHint('Fase 3 (Spostamento): puoi spostare armate solo tra tuoi territori collegati.');
      }
    }
  };

  const validAttackPair =
    game.phase === 'ATTACK' &&
    isMyTurn &&
    selectedId &&
    targetId &&
    game.territories[selectedId]?.ownerId === snapshot.myPlayerId &&
    (game.territories[selectedId]?.armies ?? 0) >= 2 &&
    game.territories[targetId]?.ownerId !== snapshot.myPlayerId &&
    TERRITORY_BY_ID[selectedId]?.neighbors.includes(targetId);

  const validFortifyPair =
    game.phase === 'FORTIFY' &&
    isMyTurn &&
    selectedId &&
    targetId &&
    (game.territories[selectedId]?.armies ?? 0) >= 2 &&
    areConnectedOwned(game, snapshot.myPlayerId, selectedId, targetId);

  const maxAttDice =
    validAttackPair && selectedId
      ? Math.min(3, Math.max(1, (game.territories[selectedId]?.armies ?? 2) - 1))
      : 3;

  const selectedDef = selectedId ? TERRITORY_BY_ID[selectedId] : null;
  const selectedState = selectedId ? game.territories[selectedId] : null;
  const selectedOwner = selectedState
    ? game.players.find((p) => p.id === selectedState.ownerId)
    : null;

  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const showDisconnectedBanner =
    snapshot.kind !== 'local' && snapshot.status !== 'connected';
  const hostCanTakeoverCurrentOffline =
    snapshot.kind === 'online-host' &&
    game.phase !== 'GAME_OVER' &&
    Boolean(currentPlayer) &&
    currentPlayer.id !== snapshot.myPlayerId &&
    !currentPlayer.isBot &&
    !currentPlayer.botTakeover &&
    !currentPlayer.connected &&
    !currentPlayer.eliminated;

  return (
    <div className="game-shell">
      <h1 className="visually-hidden">Risiko Cagliari — Partita in corso</h1>

      {/* TOP HUD BAR + COMPACT PLAYERS STRIP + PHASE STEPPER */}
      <header className="game-header-wrap">
        <div className="game-topbar">
          <div className="turn-identity">
            <span
              className="turn-color-pip"
              style={{ background: activeColor.fill }}
              aria-hidden="true"
            />
            <div className="turn-text">
              <div className="turn-player-line">
                <strong>{currentPlayer?.name}</strong>
                {isMyTurn && <span className="your-turn-chip">Tuo turno</span>}
                {currentPlayer?.botTakeover && (
                  <span className="bot-takeover-chip">Bot IA</span>
                )}
              </div>
              <div className="turn-phase-line">
                <span>
                  <span className="turn-word-full">Turno </span>
                  <span className="turn-word-short">T</span>
                  {game.turnNumber}
                </span>
                <span
                  className="match-timer-pill"
                  title="Durata della partita"
                  aria-label={`Durata partita ${matchDurationLabel}`}
                >
                  <Clock size={11} aria-hidden="true" />
                  {matchDurationLabel}
                </span>
                {game.conqueredThisTurn && displayedGame.phase !== 'GAME_OVER' && (
                  <span className="card-earned-pill" title="Conquista effettuata: pescherai 1 carta a fine turno">
                    🃏 <span className="card-earned-word">Carta </span>+1
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            {/* Desktop Theme Toggle (PC >= 1024px; on mobile/tablet accessible in Info & Lobby) */}
            <button
              type="button"
              className="topbar-theme-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'night' ? 'Passa al tema Giorno' : 'Passa al tema Notte sul Golfo'}
              title={theme === 'night' ? 'Tema: Notte sul Golfo (tocca per Giorno)' : 'Tema: Giorno (tocca per Notte)'}
            >
              {theme === 'night' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>

            {/* Inline Volume Slider Bar on PC / Wide Desktop (>= 1024px) */}
            <div className="topbar-volume-inline" aria-label="Controllo volume">
              <button
                type="button"
                className="vol-inline-mute-btn"
                onClick={toggleSoundMute}
                aria-label={soundMuted ? 'Attiva suoni' : 'Silenzia suoni'}
                title={soundMuted ? 'Audio spento' : `Volume ${volumePct}%`}
              >
                {soundMuted || volumePct === 0 ? (
                  <VolumeX size={16} aria-hidden="true" />
                ) : volumePct < 50 ? (
                  <Volume1 size={16} aria-hidden="true" />
                ) : (
                  <Volume2 size={16} aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                className="volume-range-input"
                min={0}
                max={100}
                step={5}
                value={soundMuted ? 0 : volumePct}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume audio"
                style={{ '--vol-pct': `${soundMuted ? 0 : volumePct}%` } as React.CSSProperties}
              />
              <span className="vol-pct-label">{soundMuted ? '0%' : `${volumePct}%`}</span>
            </div>

            {/* Compact Volume Toggle Button on Smartphone & Tablet (< 1024px) */}
            <button
              type="button"
              className={`hud-labeled-btn hud-icon-only hud-volume-toggle ${volumeOpen ? 'is-chat-open' : ''}`}
              onClick={() => {
                unlockAudio();
                setChatOpen(false);
                setVolumeOpen((v) => !v);
              }}
              aria-expanded={volumeOpen}
              aria-label={`Regola volume (${soundMuted ? 'muto' : `${volumePct}%`})`}
              title={soundMuted ? 'Audio spento — tocca per regolare' : `Volume ${volumePct}%`}
            >
              {soundMuted || volumePct === 0 ? (
                <VolumeX size={16} aria-hidden="true" />
              ) : volumePct < 50 ? (
                <Volume1 size={16} aria-hidden="true" />
              ) : (
                <Volume2 size={16} aria-hidden="true" />
              )}
              <span>{soundMuted ? 'Muto' : `${volumePct}%`}</span>
            </button>

            <button
              type="button"
              className={`hud-labeled-btn ${chatOpen ? 'is-chat-open' : ''}`}
              onClick={() => {
                unlockAudio();
                setVolumeOpen(false);
                setChatOpen((v) => !v);
              }}
              aria-expanded={chatOpen}
              aria-label={`Apri tendina chat${unreadChatCount > 0 ? ` (${unreadChatCount} nuovi messaggi)` : ''}`}
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>Chat</span>
              {unreadChatCount > 0 && <span className="hud-badge">{unreadChatCount}</span>}
            </button>

            <button
              type="button"
              className="hud-labeled-btn"
              onClick={() => {
                setVolumeOpen(false);
                setOpenModal('mission');
              }}
            >
              <Award size={16} aria-hidden="true" />
              <span>Obiettivo</span>
            </button>

            <button
              type="button"
              className={`hud-labeled-btn ${mustTradeCards ? 'pulse-alert' : ''}`}
              onClick={() => {
                setVolumeOpen(false);
                setOpenModal('cards');
              }}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>Carte</span>
              <span className="hud-badge">{me?.cards.length ?? 0}</span>
            </button>

            <button
              type="button"
              className="hud-labeled-btn"
              onClick={() => {
                setVolumeOpen(false);
                setOpenModal('zones');
              }}
            >
              <Layers size={16} aria-hidden="true" />
              <span>Zone</span>
            </button>

            <button
              type="button"
              className="hud-labeled-btn"
              onClick={() => {
                setVolumeOpen(false);
                setOpenModal('info');
              }}
            >
              <Users size={16} aria-hidden="true" />
              <span>Info</span>
            </button>
          </div>
        </div>

        {/* Slide-down Volume Control Bar (touch-friendly for Smartphone & Tablet) */}
        {volumeOpen && (
          <div className="volume-bar-panel" role="region" aria-label="Barra del volume">
            <button
              type="button"
              className="vol-panel-mute-btn"
              onClick={toggleSoundMute}
              aria-label={soundMuted ? 'Riattiva audio' : 'Silenzia audio'}
              title={soundMuted ? 'Riattiva audio' : 'Silenzia audio'}
            >
              {soundMuted || volumePct === 0 ? (
                <VolumeX size={18} aria-hidden="true" />
              ) : volumePct < 50 ? (
                <Volume1 size={18} aria-hidden="true" />
              ) : (
                <Volume2 size={18} aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              className="volume-range-input vol-panel-slider"
              min={0}
              max={100}
              step={5}
              value={soundMuted ? 0 : volumePct}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label="Regola volume generale"
              style={{ '--vol-pct': `${soundMuted ? 0 : volumePct}%` } as React.CSSProperties}
            />
            <span className="vol-pct-label">{soundMuted ? '0%' : `${volumePct}%`}</span>
            <button
              type="button"
              className="vol-test-btn"
              disabled={soundMuted || volumePct === 0}
              onClick={() => {
                unlockAudio();
                playReinforcePop();
              }}
              aria-label="Prova volume audio"
            >
              Test
            </button>
            <button
              type="button"
              className="vol-close-btn"
              onClick={() => setVolumeOpen(false)}
              aria-label="Chiudi barra volume"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Always-visible compact Players / Territories / Armies bar */}
        <div
          className={`players-strip ${game.players.length >= 5 ? 'has-many-players' : ''}`}
          aria-label="Stato giocatori"
        >
          {game.players.map((p, idx) => {
            const st = playerStats.get(p.id) ?? { territories: 0, armies: 0 };
            const col = COLOR_BY_ID[p.color];
            const showEliminated =
              p.eliminated && !(isDiceRolling && game.lastCombat?.defenderId === p.id);
            const controlled = showEliminated ? [] : getControlledZones(displayedGame, p.id);
            const isTurn = idx === game.currentPlayerIndex && displayedGame.phase !== 'GAME_OVER';
            const isOffline =
              snapshot.kind !== 'local' && !p.isBot && !p.connected && !showEliminated;
            return (
              <button
                key={p.id}
                type="button"
                className={`player-pill ${isTurn ? 'is-active' : ''} ${showEliminated ? 'is-out' : ''} ${isOffline ? 'is-offline' : ''}`}
                style={{ '--p-col': col.fill } as React.CSSProperties}
                onClick={() => setOpenModal('info')}
                aria-label={`${p.name}: ${showEliminated ? 'eliminato' : `${p.cardCount} carte, ${st.territories} territori, ${st.armies} armate`}`}
              >
                <span className="player-pill-dot" aria-hidden="true" />
                <span className="player-pill-name">{p.name}</span>
                {controlled.length > 0 && !showEliminated && (
                  <span
                    className="player-pill-crown"
                    title={`Controlla ${controlled.map((z) => ZONE_BY_ID[z].shortName).join(', ')}`}
                    aria-hidden="true"
                  >
                    👑
                  </span>
                )}
                {showEliminated ? (
                  <span className="player-pill-stat">OUT</span>
                ) : (
                  <>
                    <span
                      className={`player-pill-cards ${p.cardCount >= 3 ? 'has-tris-ready' : ''}`}
                      title={`${p.cardCount} carte territorio`}
                    >
                      🃏{p.cardCount}
                    </span>
                    <span className="player-pill-stat">
                      {st.territories}·{st.armies}
                    </span>
                  </>
                )}
                {(p.isBot || p.botTakeover) && !showEliminated && (
                  <Bot size={11} className="player-pill-ico" aria-hidden="true" />
                )}
                {isOffline && (
                  <WifiOff size={11} className="player-pill-ico offline-ico" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* 3-Step Visual Phase Stepper (or Golden Victory Banner when GAME_OVER) */}
        {displayedGame.phase === 'GAME_OVER' && winner ? (
          <button
            type="button"
            className="victory-top-banner"
            onClick={() => setOpenModal('victory')}
          >
            <Trophy size={16} aria-hidden="true" />
            <span>
              <strong>{winner.name} ha vinto!</strong> — Tocca per vedere l&apos;obiettivo
            </span>
          </button>
        ) : (
          <div className="phase-stepper" aria-label="Fase del turno">
            {PHASE_STEPS.map((step) => {
              const isActive = displayedGame.phase === step.key;
              return (
                <div key={step.key} className={`phase-step ${isActive ? 'active' : ''}`}>
                  <span className="phase-num">{step.num}</span>
                  <span>
                    {step.label}
                    {step.key === 'REINFORCE' && isActive ? ` (+${game.reinforcementsLeft})` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </header>

      {/* MAP STAGE + SLIDE-DOWN CHAT TENDINA + NON-OVERLAPPING TOP OVERLAYS */}
      <main className="map-area">
        <ChatDrawer
          open={chatOpen}
          messages={chatMessages}
          myPlayerId={snapshot.myPlayerId}
          onSend={(text) => manager.sendChatMessage(text)}
          onClose={() => setChatOpen(false)}
          variant="board"
        />

        {/* Top-left compact notification stack (over open sea, out of players' way) */}
        <div className="map-toasts-tl">
          {/* Online reconnect status banner */}
          {showDisconnectedBanner && (
            <div className="map-toast conn-toast" role="status" aria-live="polite">
              <span className="conn-toast-text">
                <WifiOff size={15} aria-hidden="true" />
                {snapshot.status === 'reconnecting'
                  ? 'Riconnessione alla stanza in corso...'
                  : 'Connessione persa con la stanza.'}
              </span>
              <button
                type="button"
                className="toast-retry-btn"
                onClick={() => manager.retryReconnect()}
              >
                <RefreshCw size={13} aria-hidden="true" /> Riprova
              </button>
            </div>
          )}

          {/* Incoming chat message preview pill (tapping opens the chat tendina) */}
          {chatPreview && !chatOpen && (
            <button
              type="button"
              className="map-toast chat-preview-toast"
              style={{ borderLeft: `5px solid ${COLOR_BY_ID[chatPreview.playerColor].fill}` }}
              onClick={() => {
                setChatPreview(null);
                setChatOpen(true);
              }}
            >
              <span className="chat-preview-body">
                <MessageCircle size={14} aria-hidden="true" />
                <strong>{chatPreview.playerName}:</strong> {chatPreview.text}
              </span>
            </button>
          )}

          {/* Other-player reinforcement banner */}
          {reinforceToast && !showCombatToast && !activeTris && (
            <div
              className="map-toast reinforce-live-toast"
              style={{ borderLeft: `5px solid ${reinforceToast.color}` }}
              role="status"
              aria-live="polite"
            >
              <span className="reinforce-toast-inner">
                <CagliariShieldIcon size={16} />
                <span>{reinforceToast.text}</span>
              </span>
            </div>
          )}

          {/* Error, hint, or newly drawn card toast */}
          {(snapshot.error || hintMsg || cardToast) && (
            <div
              className={`map-toast ${snapshot.error ? 'error-toast' : cardToast ? 'card-toast' : 'hint-toast'}`}
              role={snapshot.error ? 'alert' : 'status'}
              aria-live="polite"
            >
              <span>{snapshot.error || cardToast || hintMsg}</span>
              <button
                type="button"
                className="toast-close-btn"
                onClick={() => {
                  manager.clearError();
                  setHintMsg(null);
                  setCardToast(null);
                }}
                aria-label="Chiudi avviso"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Centered major overlays (Tris celebration & draggable Combat dice banner) */}
        <div className="map-overlays">
          {/* Celebratory Card Tris Animation Banner (visible to ALL players!) */}
          {activeTris && !showCombatToast && (
            <TrisBanner tris={activeTris} onClose={() => setActiveTris(null)} />
          )}

          {/* Live Animated Combat Dice & Outcome Banner */}
          {showCombatToast && game.lastCombat && (
            <CombatBanner
              combat={game.lastCombat}
              attackerName={
                game.players.find((p) => p.id === game.lastCombat?.attackerId)?.name ?? 'Attaccante'
              }
              defenderName={
                game.players.find((p) => p.id === game.lastCombat?.defenderId)?.name ?? 'Difensore'
              }
              onSettled={(combatId) => setSettledCombatId(combatId)}
              onClose={() => {
                if (game.lastCombat) {
                  setSettledCombatId(game.lastCombat.id);
                }
                setShowCombatToast(false);
              }}
            />
          )}
        </div>

        {/* INTERACTIVE CAGLIARI MAP (synchronized with dice roll!) */}
        <CagliariMap
          game={displayedGame}
          isMyTurn={isMyTurn && !isDiceRolling}
          isCombatRolling={isDiceRolling}
          selectedId={selectedId}
          targetId={targetId}
          targetIds={targetIds}
          selectableIds={selectableIds}
          onSelectTerritory={handleSelectTerritory}
        />

        {/* CAGLIARI ZONE ATTACK EASTER EGGS (Primo Molo · Checcheddu · Sgribaz · Pirri Cascata · ecc.) */}
        {activeEasterEgg && (
          <ZoneEasterEggBanner
            event={activeEasterEgg}
            onClose={() => setActiveEasterEgg(null)}
          />
        )}
      </main>

      {/* BOTTOM CONTEXTUAL ACTION DOCK */}
      <section className="bottom-dock" aria-label="Azioni di gioco">
        {/* WHILE DICE ARE TUMBLING — KEEP SUSPENSE WITHOUT SPOILING CONQUEST OR VICTORY */}
        {isDiceRolling ? (
          <div className="dock-stack">
            <div className="waiting-line">
              <Swords size={16} aria-hidden="true" />
              <span>
                <strong>Scontro in corso!</strong> I dadi stanno rotolando...
              </span>
            </div>
          </div>
        ) : /* VICTORY */ displayedGame.phase === 'GAME_OVER' && winner ? (
          <div className="victory-dock">
            <div className="victory-row">
              <Trophy size={26} className="trophy-ico" aria-hidden="true" />
              <div>
                <strong className="victory-title">{winner.name} conquista Cagliari!</strong>
                <p className="victory-sub">{game.winReason}</p>
              </div>
            </div>
            <div className="dock-btn-row">
              {snapshot.kind !== 'online-client' && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => manager.restartGame()}
                >
                  <RotateCcw size={17} aria-hidden="true" /> Nuova Partita
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => manager.leaveRoom()}
              >
                Torna al Menu
              </button>
            </div>
          </div>
        ) : displayedGame.pendingConquest && isMyTurn ? (
          /* CONQUEST TROOP ADVANCE */
          <div className="dock-stack">
            <div className="dock-info-line">
              <Swords size={16} aria-hidden="true" />
              <span>
                Hai conquistato{' '}
                <strong>{TERRITORY_BY_ID[displayedGame.pendingConquest.toId]?.name}</strong>! Quante armate
                avanzano?
              </span>
            </div>
            <div className="slider-row">
              <input
                type="range"
                min={displayedGame.pendingConquest.minMove}
                max={displayedGame.pendingConquest.maxMove}
                value={Math.max(
                  displayedGame.pendingConquest.minMove,
                  Math.min(moveAmount, displayedGame.pendingConquest.maxMove),
                )}
                onChange={(e) => setMoveAmount(Number(e.target.value))}
                aria-label="Numero armate da spostare nel quartiere conquistato"
              />
              <strong className="slider-val">
                {Math.max(
                  displayedGame.pendingConquest.minMove,
                  Math.min(moveAmount, displayedGame.pendingConquest.maxMove),
                )}
              </strong>
            </div>
            <button
              type="button"
              className="btn-primary full-width"
              onClick={() => {
                const targetToSelect = displayedGame.pendingConquest?.toId ?? null;
                manager.dispatchAction({ type: 'CONQUEST_MOVE', amount: moveAmount });
                setSelectedId(targetToSelect);
                setTargetId(null);
              }}
            >
              <Check size={18} aria-hidden="true" /> Conferma Avanzata
            </button>
          </div>
        ) : !isMyTurn ? (
          /* WAITING FOR OTHER PLAYER / BOT */
          <div className="dock-stack">
            {hostCanTakeoverCurrentOffline && currentPlayer ? (
              <div className="dock-inline-bar">
                <span className="dock-instruction offline-alert-text">
                  <WifiOff size={15} aria-hidden="true" />{' '}
                  <strong>{currentPlayer.name}</strong> è disconnesso nel suo turno.
                </span>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => manager.togglePlayerBotTakeover(currentPlayer.id)}
                >
                  <Bot size={15} aria-hidden="true" /> Fai giocare Bot
                </button>
              </div>
            ) : selectedDef && selectedState && selectedOwner ? (
              <div className="inspect-card">
                <div className="inspect-main">
                  <MapPin size={16} aria-hidden="true" />
                  <div>
                    <strong>{selectedDef.name}</strong>{' '}
                    <span className="muted-tag">({ZONE_BY_ID[selectedDef.zone].shortName})</span>
                    <p className="landmark-line">{selectedDef.landmark}</p>
                  </div>
                </div>
                <span
                  className="owner-badge"
                  style={{ background: COLOR_BY_ID[selectedOwner.color].fill }}
                >
                  {selectedOwner.name}: {selectedState.armies}
                </span>
              </div>
            ) : (
              <div className="waiting-line">
                <Info size={16} aria-hidden="true" />
                <span>
                  {currentPlayer?.botTakeover
                    ? `Il Bot IA sta giocando temporaneamente al posto di ${currentPlayer.name}.`
                    : `Sta giocando ${currentPlayer?.name}. Tocca un territorio per vedere chi lo controlla.`}
                </span>
              </div>
            )}
          </div>
        ) : game.phase === 'REINFORCE' ? (
          /* PHASE 1: COMPACT 2-ROW PORTRAIT-FRIENDLY REINFORCE DOCK */
          <div className="dock-stack dock-reinforce">
            {mustTradeCards ? (
              <button
                type="button"
                className="btn-primary full-width"
                onClick={() => setOpenModal('cards')}
              >
                <Sparkles size={18} aria-hidden="true" />
                {game.midTurnReinforce
                  ? `Hai ${me?.cards.length} carte dopo l'eliminazione: gioca un Tris subito!`
                  : `Hai ${me?.cards.length} carte: gioca un Tris obbligatorio!`}
              </button>
            ) : (
              <>
                {/* Row 1: Fixed remaining counter + horizontally scrollable list of ALL owned territories */}
                <div className="reinforce-strip-row">
                  <span
                    className="reinforce-count-pill"
                    title={`Hai ${game.reinforcementsLeft} armate da piazzare`}
                  >
                    <CagliariShieldIcon size={17} />+{game.reinforcementsLeft}
                  </span>

                  <div
                    className="reinforce-chips-row"
                    role="listbox"
                    aria-label="I tuoi territori da rinforzare (scorri orizzontalmente)"
                  >
                    {myReinforceTerritories.map((tid) => {
                      const isPicked = selectedId === tid;
                      const def = TERRITORY_BY_ID[tid];
                      const count = game.territories[tid]?.armies ?? 0;
                      return (
                        <button
                          key={tid}
                          type="button"
                          role="option"
                          aria-selected={isPicked}
                          className={`reinforce-terr-chip ${isPicked ? 'selected' : ''}`}
                          onClick={() => setSelectedId(tid)}
                        >
                          <span>{def.shortName}</span>
                          <strong>({count})</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2: Direct action buttons — tapping immediately adds armies with map ripple animation! */}
                {selectedId && game.territories[selectedId]?.ownerId === snapshot.myPlayerId && (
                  <div className="dock-btn-row">
                    <button
                      type="button"
                      className="btn-success flex-1 btn-reinforce-main"
                      onClick={() => reinforceTerritory(selectedId, 1)}
                    >
                      +1 su {TERRITORY_BY_ID[selectedId].shortName}
                    </button>
                    {game.reinforcementsLeft >= 3 && (
                      <button
                        type="button"
                        className="btn-secondary btn-reinforce-quick"
                        onClick={() => reinforceTerritory(selectedId, 3)}
                      >
                        +3
                      </button>
                    )}
                    {game.reinforcementsLeft > 1 && (
                      <button
                        type="button"
                        className="btn-primary btn-reinforce-quick"
                        onClick={() => reinforceTerritory(selectedId, game.reinforcementsLeft)}
                      >
                        Tutte ({game.reinforcementsLeft})
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        ) : game.phase === 'ATTACK' ? (
          /* PHASE 2: ATTACK */
          <div className="dock-stack">
            {validAttackPair && selectedId && targetId ? (
              <>
                <div className="battle-header-row">
                  <div className="battle-matchup">
                    <span className="match-chip att-chip">
                      {TERRITORY_BY_ID[selectedId].shortName} ({game.territories[selectedId].armies})
                    </span>
                    <Swords size={16} className="battle-vs-ico" aria-hidden="true" />
                    <span className="match-chip def-chip">
                      {TERRITORY_BY_ID[targetId].shortName} ({game.territories[targetId].armies})
                    </span>
                  </div>

                  <div className="dice-picker" aria-label="Numero di dadi d'attacco">
                    {[1, 2, 3].map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={d > maxAttDice || attackCooling}
                        className={`dice-pick-btn ${Math.min(diceChoice, maxAttDice) === d ? 'active' : ''}`}
                        onClick={() => setDiceChoice(d)}
                      >
                        {d}🎲
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dock-btn-row">
                  <button
                    type="button"
                    className="btn-danger flex-1"
                    disabled={attackCooling}
                    onClick={() => {
                      unlockAudio();
                      fireClickAttackEasterEgg(targetId);
                      triggerAttackCooldown(1300);
                      manager.dispatchAction({
                        type: 'ATTACK',
                        fromId: selectedId,
                        toId: targetId,
                        diceCount: Math.min(diceChoice, maxAttDice),
                      });
                    }}
                  >
                    <Dices size={18} aria-hidden="true" />{' '}
                    {attackCooling ? 'Lancio dadi...' : 'Lancia Dadi'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={attackCooling}
                    onClick={() => {
                      unlockAudio();
                      fireClickAttackEasterEgg(targetId);
                      triggerAttackCooldown(1700);
                      manager.dispatchAction({
                        type: 'BLITZ_ATTACK',
                        fromId: selectedId,
                        toId: targetId,
                      });
                    }}
                  >
                    <Flame size={17} aria-hidden="true" /> Blitz
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setTargetId(null)}
                    aria-label="Cambia bersaglio"
                  >
                    <X size={17} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : selectedId && attackableNeighborIds.length > 0 ? (
              /* Attacker chosen -> show quick tappable enemy target chips right in the dock! */
              <>
                <div className="dock-inline-bar">
                  <span className="dock-instruction">
                    Da <strong>{TERRITORY_BY_ID[selectedId].shortName}</strong> (
                    {game.territories[selectedId].armies}) — scegli chi attaccare:
                  </span>
                  <button
                    type="button"
                    className="btn-secondary btn-compact"
                    onClick={() => setSelectedId(null)}
                  >
                    Annulla
                  </button>
                </div>
                <div className="target-chips-row">
                  {attackableNeighborIds.map((nid) => {
                    const def = TERRITORY_BY_ID[nid];
                    const st = game.territories[nid];
                    const enemyPlayer = game.players.find((p) => p.id === st.ownerId);
                    const col = enemyPlayer ? COLOR_BY_ID[enemyPlayer.color] : COLOR_BY_ID.rosso;
                    return (
                      <button
                        key={nid}
                        type="button"
                        className="target-chip-btn"
                        style={{ '--enemy-col': col.fill } as React.CSSProperties}
                        onClick={() => setTargetId(nid)}
                      >
                        <Swords size={14} aria-hidden="true" />
                        <span>{def.shortName}</span>
                        <strong>({st.armies})</strong>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="dock-inline-bar">
                <span className="dock-instruction">
                  {selectableIds.size > 0
                    ? 'Tocca un tuo territorio (≥2 armate) o direttamente un nemico confinante'
                    : 'Nessun territorio ha ≥2 armate per attaccare'}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => manager.dispatchAction({ type: 'END_ATTACK_PHASE' })}
                >
                  Fine Attacchi <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* PHASE 3: FORTIFY */
          <div className="dock-stack">
            {validFortifyPair && selectedId && targetId ? (
              <>
                <div className="dock-info-line">
                  <span>
                    Sposta da <strong>{TERRITORY_BY_ID[selectedId].shortName}</strong> a{' '}
                    <strong>{TERRITORY_BY_ID[targetId].shortName}</strong>:
                  </span>
                </div>
                <div className="slider-row">
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, game.territories[selectedId].armies - 1)}
                    value={Math.max(
                      1,
                      Math.min(moveAmount, game.territories[selectedId].armies - 1),
                    )}
                    onChange={(e) => setMoveAmount(Number(e.target.value))}
                    aria-label="Armate da spostare"
                  />
                  <strong className="slider-val">
                    {Math.max(1, Math.min(moveAmount, game.territories[selectedId].armies - 1))}
                  </strong>
                </div>
                <div className="dock-btn-row">
                  <button
                    type="button"
                    className="btn-primary flex-1"
                    onClick={() =>
                      manager.dispatchAction({
                        type: 'FORTIFY',
                        fromId: selectedId,
                        toId: targetId,
                        amount: moveAmount,
                      })
                    }
                  >
                    <Check size={17} aria-hidden="true" /> Sposta & Fine Turno
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSelectedId(null);
                      setTargetId(null);
                    }}
                  >
                    Annulla
                  </button>
                </div>
              </>
            ) : (
              <div className="dock-inline-bar">
                <span className="dock-instruction">
                  {selectedId && selectableIds.has(selectedId)
                    ? `Da ${TERRITORY_BY_ID[selectedId].shortName}: tocca un tuo territorio con +`
                    : game.conqueredThisTurn
                      ? 'Carta garantita! Sposta armate (opzionale) o chiudi il turno'
                      : 'Spostamento opzionale: tocca un tuo territorio (≥2) o passa'}
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => manager.dispatchAction({ type: 'END_TURN' })}
                >
                  {game.conqueredThisTurn ? 'Pesca Carta & Fine' : 'Fine Turno'}{' '}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* NATIVE ACCESSIBLE DIALOG MODALS */}
      <StartBriefingModal
        open={openModal === 'briefing'}
        onClose={() => setOpenModal('none')}
        me={me}
        game={game}
      />
      <CardsModal
        open={openModal === 'cards'}
        onClose={() => setOpenModal('none')}
        me={me}
        game={game}
        canTradeNow={isMyTurn && game.phase === 'REINFORCE'}
        onTrade={(cardIds) => manager.dispatchAction({ type: 'TRADE_CARDS', cardIds })}
      />
      <MissionModal
        open={openModal === 'mission'}
        onClose={() => setOpenModal('none')}
        me={me}
        game={game}
      />
      <ZonesModal
        open={openModal === 'zones'}
        onClose={() => setOpenModal('none')}
        game={game}
      />
      <RoomInfoModal
        open={openModal === 'info'}
        onClose={() => setOpenModal('none')}
        game={game}
        roomCode={snapshot.room?.roomCode || 'LOCALE'}
        durationLabel={matchDurationLabel}
        isOnline={snapshot.kind !== 'local'}
        isHost={isHost}
        myPlayerId={snapshot.myPlayerId}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onToggleBotTakeover={(pid) => manager.togglePlayerBotTakeover(pid)}
        onPreviewEasterEgg={(territoryId) => {
          unlockAudio();
          const kind = getZoneEasterEggKind(territoryId);
          if (!kind) return;
          setOpenModal('none');
          const nextClip = eggClipCounters.current[kind] ?? 0;
          eggClipCounters.current[kind] = nextClip + 1;
          playingEggKindRef.current = kind;
          playZoneEasterEggAudio(kind, nextClip, () => scheduleEggCloseAfterAudio(kind));
          setActiveEasterEgg({
            id: `preview-${Date.now()}-${kind}`,
            kind,
            territoryId,
            clipIndex: nextClip,
            playedInClick: true,
          });
        }}
        onLeave={() => {
          setOpenModal('none');
          manager.leaveRoom();
        }}
      />
      <VictoryModal
        open={openModal === 'victory'}
        onClose={() => setOpenModal('none')}
        game={game}
        myPlayerId={snapshot.myPlayerId}
        durationLabel={matchDurationLabel}
        canRestart={snapshot.kind !== 'online-client'}
        onRestart={() => manager.restartGame()}
        onLeave={() => {
          setOpenModal('none');
          manager.leaveRoom();
        }}
      />
    </div>
  );
};
