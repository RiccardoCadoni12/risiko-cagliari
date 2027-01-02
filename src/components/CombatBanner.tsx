import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, GripHorizontal, RotateCcw, Swords, X } from 'lucide-react';
import { TERRITORY_BY_ID } from '../data/cagliariMap';
import { COLOR_BY_ID, type CombatEvent } from '../game/types';
import { playConquestFanfare, playDiceRattle, playSwordClash } from '../utils/soundFx';

const COMBAT_POS_STORAGE_KEY = 'risiko_cagliari_combat_pos_v1';

interface DragOffset {
  x: number;
  y: number;
}

function loadSavedCombatOffset(): DragOffset {
  try {
    const raw = window.localStorage.getItem(COMBAT_POS_STORAGE_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw) as Partial<DragOffset>;
    if (
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // ignore storage errors
  }
  return { x: 0, y: 0 };
}

function saveCombatOffset(pos: DragOffset): void {
  try {
    window.localStorage.setItem(COMBAT_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

interface CombatBannerProps {
  combat: CombatEvent;
  attackerName: string;
  defenderName: string;
  onSettled?: (combatId: number) => void;
  onClose: () => void;
}

// Standard 3x3 grid pip positions for dice faces 1..6 (0-indexed cells 0..8)
const PIP_PATTERNS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface PipDieProps {
  value: number;
  side: 'att' | 'def';
  rolling: boolean;
  outcome: 'win' | 'lose' | 'none';
  delayMs: number;
}

const PipDie: React.FC<PipDieProps> = ({ value, side, rolling, outcome, delayMs }) => {
  const pips = PIP_PATTERNS[value] ?? PIP_PATTERNS[1];
  return (
    <div
      className={`pip-die pip-die-${side} ${rolling ? 'is-rolling' : 'is-settled'} ${
        !rolling && outcome === 'win' ? 'die-win' : ''
      } ${!rolling && outcome === 'lose' ? 'die-lose' : ''}`}
      style={{ '--die-delay': `${delayMs}ms` } as React.CSSProperties}
      aria-label={rolling ? 'Dado in rotazione' : `Dado ${value}`}
    >
      <div className="pip-grid" aria-hidden="true">
        {Array.from({ length: 9 }).map((_, idx) => (
          <span key={idx} className={pips.includes(idx) ? 'pip-dot' : 'pip-empty'} />
        ))}
      </div>
      {!rolling && outcome === 'win' && (
        <span className="die-result-mark mark-win" aria-hidden="true">
          ✓
        </span>
      )}
      {!rolling && outcome === 'lose' && (
        <span className="die-result-mark mark-lose" aria-hidden="true">
          ✗
        </span>
      )}
    </div>
  );
};

export const CombatBanner: React.FC<CombatBannerProps> = ({
  combat,
  attackerName,
  defenderName,
  onSettled,
  onClose,
}) => {
  const isBlitz = Boolean(combat.blitzRolls && combat.blitzRolls > 1);

  const [isRolling, setIsRolling] = useState(true);
  const [animAttDice, setAnimAttDice] = useState<number[]>(combat.attackerDice);
  const [animDefDice, setAnimDefDice] = useState<number[]>(combat.defenderDice);
  const [offset, setOffset] = useState<DragOffset>(() => loadSavedCombatOffset());
  const [isDragging, setIsDragging] = useState(false);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<DragOffset>(offset);
  offsetRef.current = offset;
  const dragRef = useRef<{
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
  }>({
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
  });

  const latestCombatRef = useRef(combat);
  latestCombatRef.current = combat;
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const lastStartedIdRef = useRef<number | null>(null);

  // Clamp offset strictly inside the visible .map-area container so the box can never go off-screen
  const clampToMapBounds = useCallback((target: DragOffset): DragOffset => {
    const wrap = wrapRef.current;
    const boundsEl = wrap?.closest('.map-area') as HTMLElement | null;
    if (!wrap || !boundsEl) return target;

    const wrapRect = wrap.getBoundingClientRect();
    const boundsRect = boundsEl.getBoundingClientRect();
    const cur = offsetRef.current;
    const naturalLeft = wrapRect.left - cur.x;
    const naturalTop = wrapRect.top - cur.y;
    const pad = 6;

    const minX = boundsRect.left + pad - naturalLeft;
    const maxX = boundsRect.right - pad - wrapRect.width - naturalLeft;
    const minY = boundsRect.top + pad - naturalTop;
    const maxY = boundsRect.bottom - pad - wrapRect.height - naturalTop;

    const clampedX = minX <= maxX ? Math.max(minX, Math.min(maxX, target.x)) : 0;
    const clampedY = minY <= maxY ? Math.max(minY, Math.min(maxY, target.y)) : 0;
    return { x: Math.round(clampedX), y: Math.round(clampedY) };
  }, []);

  // Re-clamp on mount and whenever viewport resizes (e.g., phone rotation or desktop resize)
  useEffect(() => {
    const syncBounds = () => {
      setOffset((prev) => {
        const clamped = clampToMapBounds(prev);
        if (clamped.x === prev.x && clamped.y === prev.y) return prev;
        saveCombatOffset(clamped);
        return clamped;
      });
    };
    const raf = window.requestAnimationFrame(syncBounds);
    window.addEventListener('resize', syncBounds);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncBounds);
    };
  }, [clampToMapBounds]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: offsetRef.current.x,
      startOffsetY: offsetRef.current.y,
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - dragRef.current.startClientX;
    const dy = e.clientY - dragRef.current.startClientY;
    const next = clampToMapBounds({
      x: dragRef.current.startOffsetX + dx,
      y: dragRef.current.startOffsetY + dy,
    });
    setOffset(next);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragRef.current.pointerId = null;
    setIsDragging(false);
    saveCombatOffset(offsetRef.current);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const handleResetPosition = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const zero = { x: 0, y: 0 };
    setOffset(zero);
    saveCombatOffset(zero);
  };

  useEffect(() => {
    const snap = latestCombatRef.current;
    // Strictly guard so the exact same combat action NEVER animates or plays SFX twice
    // even when subsequent P2P STATE packets (e.g. CONQUEST_MOVE, END_ATTACK_PHASE) create new array references.
    if (lastStartedIdRef.current === snap.id) {
      return;
    }
    lastStartedIdRef.current = snap.id;

    const blitz = Boolean(snap.blitzRolls && snap.blitzRolls > 1);
    const duration = blitz ? 1650 : 1250;
    const finalAtt = [...snap.attackerDice];
    const finalDef = [...snap.defenderDice];
    const conquered = snap.conquered;

    setIsRolling(true);

    // Immediate sword clash + dice rattle SFX & light tactile vibration on attack!
    playSwordClash();
    playDiceRattle(duration);
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([35, 35, 55]);
      } catch {
        // ignore
      }
    }

    const randomFace = () => Math.floor(Math.random() * 6) + 1;
    setAnimAttDice(finalAtt.map(randomFace));
    setAnimDefDice(finalDef.map(randomFace));

    const scrambleTimer = window.setInterval(() => {
      setAnimAttDice(finalAtt.map(randomFace));
      setAnimDefDice(finalDef.map(randomFace));
    }, 85);

    const settleTimer = window.setTimeout(() => {
      window.clearInterval(scrambleTimer);
      setAnimAttDice(finalAtt);
      setAnimDefDice(finalDef);
      setIsRolling(false);
      // Reveal updated map army counts & conquest state in the exact same render frame as the dice!
      onSettledRef.current?.(snap.id);
      if (conquered) {
        playConquestFanfare();
      }
    }, duration);

    return () => {
      window.clearInterval(scrambleTimer);
      window.clearTimeout(settleTimer);
    };
  }, [combat.id]);

  const fromTerr = TERRITORY_BY_ID[combat.fromId];
  const toTerr = TERRITORY_BY_ID[combat.toId];
  const attColor = COLOR_BY_ID[combat.attackerColor ?? 'rosso'];
  const defColor = COLOR_BY_ID[combat.defenderColor ?? 'blu'];

  const displayAttDice = isRolling ? animAttDice : combat.attackerDice;
  const displayDefDice = isRolling ? animDefDice : combat.defenderDice;

  const attTotalLoss = combat.totalAttackerLosses ?? combat.attackerLosses;
  const defTotalLoss = combat.totalDefenderLosses ?? combat.defenderLosses;
  const isMoved = Math.abs(offset.x) > 4 || Math.abs(offset.y) > 4;

  return (
    <div
      ref={wrapRef}
      className={`combat-drag-wrap ${isDragging ? 'is-dragging' : ''}`}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className={`combat-banner ${isRolling ? 'is-rolling' : 'is-settled'} ${
          !isRolling && combat.conquered ? 'is-conquest' : ''
        }`}
        role="status"
        aria-live="assertive"
      >
        {/* Top header with drag grip, sword status, reset-pos & close buttons */}
        <div className="combat-banner-header" title="Trascina per spostare dove preferisci">
          <span className="combat-status-title">
            <GripHorizontal size={14} className="combat-drag-grip" aria-hidden="true" />
            <Swords
              size={15}
              className={`combat-sword-ico ${isRolling ? 'is-clashing' : ''}`}
              aria-hidden="true"
            />
            {isRolling
              ? isBlitz
                ? `Assalto Blitz in corso (${combat.blitzRolls} lanci)...`
                : 'Scontro in corso — Lancio dadi!'
              : isBlitz
                ? `Esito Blitz (${combat.blitzRolls} lanci)`
                : 'Esito Combattimento'}
          </span>

          <div className="combat-header-actions">
            {isMoved && (
              <button
                type="button"
                className="combat-close-btn"
                onClick={handleResetPosition}
                title="Riporta al centro"
                aria-label="Riporta la finestra combattimento al centro"
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="combat-close-btn"
              onClick={onClose}
              aria-label="Chiudi risultato combattimento"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

      {/* Main 2-column battle stage: Dice on top, Colored Territory Names directly underneath */}
      <div className="combat-stage-grid">
        {/* Attacker column */}
        <div className="combat-side">
          <div className="combat-dice-tray">
            {displayAttDice.map((d, i) => {
              const defDie = combat.defenderDice[i];
              const outcome =
                defDie === undefined ? 'none' : d > defDie ? 'win' : 'lose';
              return (
                <PipDie
                  key={`a-${i}`}
                  value={d}
                  side="att"
                  rolling={isRolling}
                  outcome={outcome}
                  delayMs={i * 75}
                />
              );
            })}
          </div>
          {/* Attacking territory name directly under attacker dice in attacker's player color */}
          <div
            className="combat-terr-badge"
            style={{
              background: attColor.fill,
              borderColor: attColor.dark,
            }}
          >
            <span className="combat-role-tag">ATT</span>
            <strong className="combat-terr-name">{fromTerr?.shortName ?? combat.fromId}</strong>
          </div>
          <span className="combat-player-sub">{attackerName}</span>
        </div>

        {/* Center VS sword divider */}
        <div className="combat-vs-col" aria-hidden="true">
          <span className={`combat-vs-badge ${isRolling ? 'is-clashing' : ''}`}>⚔️</span>
        </div>

        {/* Defender column */}
        <div className="combat-side">
          <div className="combat-dice-tray">
            {displayDefDice.map((d, i) => {
              const attDie = combat.attackerDice[i];
              const outcome =
                attDie === undefined ? 'none' : d >= attDie ? 'win' : 'lose';
              return (
                <PipDie
                  key={`d-${i}`}
                  value={d}
                  side="def"
                  rolling={isRolling}
                  outcome={outcome}
                  delayMs={i * 75 + 45}
                />
              );
            })}
          </div>
          {/* Defending territory name directly under defender dice in defender's player color */}
          <div
            className="combat-terr-badge"
            style={{
              background: defColor.fill,
              borderColor: defColor.dark,
            }}
          >
            <span className="combat-role-tag">DIF</span>
            <strong className="combat-terr-name">{toTerr?.shortName ?? combat.toId}</strong>
          </div>
          <span className="combat-player-sub">{defenderName}</span>
        </div>
      </div>

      {/* Clear On-Screen Battle Outcome Strip */}
      <div
        className={`combat-outcome-bar ${
          isRolling
            ? 'outcome-pending'
            : combat.conquered
              ? 'outcome-conquest'
              : combat.defenderLosses > combat.attackerLosses
                ? 'outcome-att-adv'
                : 'outcome-def-adv'
        }`}
      >
        {isRolling ? (
          <span>🎲 I dadi stanno rotolando...</span>
        ) : combat.conquered ? (
          <>
            <Flag size={15} aria-hidden="true" />
            <span>
              <strong>CONQUISTATO!</strong> {fromTerr?.shortName} prende {toTerr?.shortName} (Att -
              {attTotalLoss} · Dif -{defTotalLoss})
            </span>
          </>
        ) : (
          <span>
            <strong>ESITO:</strong> {fromTerr?.shortName}{' '}
            <span className="loss-num">-{attTotalLoss}</span> · {toTerr?.shortName}{' '}
            <span className="loss-num">-{defTotalLoss}</span>
            {attTotalLoss === 0
              ? ' — Attacco perfetto!'
              : defTotalLoss === 0
                ? ' — Difesa respinge!'
                : ''}
          </span>
        )}
      </div>
      </div>
    </div>
  );
};
