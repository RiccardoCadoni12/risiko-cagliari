import React, { useEffect, useRef, useState } from 'react';
import { Flag, Swords, X } from 'lucide-react';
import { TERRITORY_BY_ID } from '../data/cagliariMap';
import { COLOR_BY_ID, type CombatEvent } from '../game/types';
import { playConquestFanfare, playDiceRattle, playSwordClash } from '../utils/soundFx';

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

  const latestCombatRef = useRef(combat);
  latestCombatRef.current = combat;
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const lastStartedIdRef = useRef<number | null>(null);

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

  return (
    <div
      className={`combat-banner ${isRolling ? 'is-rolling' : 'is-settled'} ${
        !isRolling && combat.conquered ? 'is-conquest' : ''
      }`}
      role="status"
      aria-live="assertive"
    >
      {/* Top header with sword status + close button */}
      <div className="combat-banner-header">
        <span className="combat-status-title">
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

        <button
          type="button"
          className="combat-close-btn"
          onClick={onClose}
          aria-label="Chiudi risultato combattimento"
        >
          <X size={15} aria-hidden="true" />
        </button>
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
  );
};
