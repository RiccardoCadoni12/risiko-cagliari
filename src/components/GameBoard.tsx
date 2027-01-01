import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Dices,
  Flame,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { TERRITORY_BY_ID, ZONE_BY_ID } from '../data/cagliariMap';
import { areConnectedOwned, getPlayerTerritories } from '../game/engine';
import { COLOR_BY_ID, type ClientGameView } from '../game/types';
import type { RoomManager, SessionSnapshot } from '../net/p2pRoom';
import { CagliariMap } from './CagliariMap';
import { CardsModal, MissionModal, RoomInfoModal, ZonesModal } from './Modals';

interface GameBoardProps {
  snapshot: SessionSnapshot;
  game: ClientGameView;
  manager: RoomManager;
}

const PHASE_LABEL: Record<ClientGameView['phase'], string> = {
  REINFORCE: 'Rinforzi',
  ATTACK: 'Attacco',
  FORTIFY: 'Spostamento',
  GAME_OVER: 'Vittoria',
};

export const GameBoard: React.FC<GameBoardProps> = ({ snapshot, game, manager }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [placeStep, setPlaceStep] = useState<number>(1);
  const [moveAmount, setMoveAmount] = useState<number>(1);

  const [openModal, setOpenModal] = useState<'none' | 'cards' | 'mission' | 'zones' | 'info'>(
    'none',
  );
  const [showCombatToast, setShowCombatToast] = useState(false);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const isMyTurn =
    Boolean(currentPlayer) &&
    currentPlayer.id === snapshot.myPlayerId &&
    !currentPlayer.isBot &&
    game.phase !== 'GAME_OVER';

  const me = game.players.find((p) => p.id === snapshot.myPlayerId);
  const activeColor = currentPlayer ? COLOR_BY_ID[currentPlayer.color] : COLOR_BY_ID.rosso;

  // Clear selection when turn or phase changes
  useEffect(() => {
    setSelectedId(null);
    setTargetId(null);
  }, [game.currentPlayerIndex, game.phase]);

  // Vibrate lightly on mobile when it becomes your turn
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

  // Show live dice combat banner whenever lastCombat changes
  useEffect(() => {
    if (!game.lastCombat) return;
    setShowCombatToast(true);
    const t = window.setTimeout(() => setShowCombatToast(false), 6500);
    return () => window.clearTimeout(t);
  }, [game.lastCombat?.id]);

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

  // Compute highlight sets for the map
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
        if ((game.territories[id]?.armies ?? 0) >= 2) selectable.add(id);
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

  const handleSelectTerritory = (tid: string) => {
    if (game.pendingConquest) return;

    // Inspection mode when not your turn
    if (!isMyTurn) {
      setSelectedId((prev) => (prev === tid ? null : tid));
      return;
    }

    const ownerId = game.territories[tid]?.ownerId;

    if (game.phase === 'REINFORCE') {
      if (ownerId === snapshot.myPlayerId) {
        if ((me?.cards.length ?? 0) >= 5) {
          setOpenModal('cards');
          return;
        }
        const amt = placeStep === 99 ? game.reinforcementsLeft : Math.min(placeStep, game.reinforcementsLeft);
        manager.dispatchAction({ type: 'PLACE_ARMIES', territoryId: tid, amount: amt });
        setSelectedId(tid);
      } else {
        setSelectedId(tid);
      }
      return;
    }

    if (game.phase === 'ATTACK') {
      // If tapping a valid enemy target of the selected attacker -> pick target
      if (selectedId && targetIds.has(tid)) {
        setTargetId(tid);
        return;
      }
      // Otherwise if tapping own territory with >= 2 armies -> select attacker
      if (ownerId === snapshot.myPlayerId && (game.territories[tid]?.armies ?? 0) >= 2) {
        setSelectedId(tid);
        setTargetId(null);
      } else {
        setSelectedId(tid);
        setTargetId(null);
      }
      return;
    }

    if (game.phase === 'FORTIFY') {
      if (selectedId && targetIds.has(tid)) {
        setTargetId(tid);
        return;
      }
      if (ownerId === snapshot.myPlayerId && (game.territories[tid]?.armies ?? 0) >= 2) {
        setSelectedId(tid);
        setTargetId(null);
      } else {
        setSelectedId(tid);
        setTargetId(null);
      }
    }
  };

  // Validate active attack target is still valid (enemy + attacker has >=2 armies)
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

  const selectedDef = selectedId ? TERRITORY_BY_ID[selectedId] : null;
  const selectedState = selectedId ? game.territories[selectedId] : null;
  const selectedOwner = selectedState
    ? game.players.find((p) => p.id === selectedState.ownerId)
    : null;

  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const mustTradeCards = isMyTurn && game.phase === 'REINFORCE' && (me?.cards.length ?? 0) >= 5;

  return (
    <div className="game-shell">
      {/* TOP HUD BAR */}
      <header className="game-topbar">
        <div className="turn-identity">
          <span
            className="turn-color-pip"
            style={{ background: activeColor.fill }}
            aria-hidden="true"
          />
          <div className="turn-text">
            <div className="turn-player-line">
              <strong>{currentPlayer?.name}</strong>
              {isMyTurn && <span className="your-turn-chip">Tocca a te</span>}
            </div>
            <span className="turn-phase-line">
              Turno {game.turnNumber} · {PHASE_LABEL[game.phase]}
              {game.phase === 'REINFORCE' ? ` (+${game.reinforcementsLeft})` : ''}
            </span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setOpenModal('mission')}
            aria-label="Obiettivo segreto"
            title="Obiettivo"
          >
            <Award size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`hud-icon-btn ${mustTradeCards ? 'pulse-alert' : ''}`}
            onClick={() => setOpenModal('cards')}
            aria-label={`Carte territorio (${me?.cards.length ?? 0})`}
            title="Carte"
          >
            <Sparkles size={18} aria-hidden="true" />
            {(me?.cards.length ?? 0) > 0 && (
              <span className="hud-badge">{me?.cards.length}</span>
            )}
          </button>

          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setOpenModal('zones')}
            aria-label="Bonus Zone di Cagliari"
            title="Zone"
          >
            <Layers size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setOpenModal('info')}
            aria-label="Stanza, classifica e cronaca"
            title="Stanza & Log"
          >
            <Users size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* FLOATING ERROR TOAST */}
      {snapshot.error && (
        <div className="map-toast error-toast" role="alert">
          <span>{snapshot.error}</span>
          <button type="button" onClick={() => manager.clearError()} aria-label="Chiudi errore">
            ×
          </button>
        </div>
      )}

      {/* LIVE COMBAT DICE BANNER */}
      {showCombatToast && game.lastCombat && (
        <div className="combat-banner" role="status" aria-live="polite">
          <div className="combat-banner-header">
            <span>
              <strong>{TERRITORY_BY_ID[game.lastCombat.fromId]?.shortName}</strong> →{' '}
              <strong>{TERRITORY_BY_ID[game.lastCombat.toId]?.shortName}</strong>
            </span>
            {game.lastCombat.conquered ? (
              <span className="conquest-pill">Conquistato!</span>
            ) : (
              <span className="losses-pill">
                Att -{game.lastCombat.attackerLosses} · Dif -{game.lastCombat.defenderLosses}
              </span>
            )}
          </div>
          <div className="dice-row">
            <div className="dice-group">
              <span className="dice-tag">Att</span>
              {game.lastCombat.attackerDice.map((d, i) => (
                <span key={`a-${i}`} className="die die-att">
                  {d}
                </span>
              ))}
            </div>
            <span className="dice-vs">vs</span>
            <div className="dice-group">
              <span className="dice-tag">Dif</span>
              {game.lastCombat.defenderDice.map((d, i) => (
                <span key={`d-${i}`} className="die die-def">
                  {d}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE CAGLIARI MAP */}
      <CagliariMap
        game={game}
        selectedId={selectedId}
        targetIds={targetIds}
        selectableIds={selectableIds}
        onSelectTerritory={handleSelectTerritory}
      />

      {/* BOTTOM CONTEXTUAL ACTION BAR (ONE-HANDED MOBILE UX) */}
      <section className="bottom-dock" aria-label="Azioni di gioco">
        {/* VICTORY STATE */}
        {game.phase === 'GAME_OVER' && winner ? (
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
        ) : game.pendingConquest && isMyTurn ? (
          /* PENDING CONQUEST TROOP ADVANCE */
          <div className="dock-stack">
            <div className="dock-info-line">
              <Swords size={16} aria-hidden="true" />
              <span>
                Hai conquistato{' '}
                <strong>{TERRITORY_BY_ID[game.pendingConquest.toId]?.name}</strong>! Quante armate
                avanzano?
              </span>
            </div>
            <div className="slider-row">
              <input
                type="range"
                min={game.pendingConquest.minMove}
                max={game.pendingConquest.maxMove}
                value={Math.max(
                  game.pendingConquest.minMove,
                  Math.min(moveAmount, game.pendingConquest.maxMove),
                )}
                onChange={(e) => setMoveAmount(Number(e.target.value))}
                aria-label="Numero armate da spostare nel quartiere conquistato"
              />
              <strong className="slider-val">
                {Math.max(
                  game.pendingConquest.minMove,
                  Math.min(moveAmount, game.pendingConquest.maxMove),
                )}
              </strong>
            </div>
            <button
              type="button"
              className="btn-primary full-width"
              onClick={() => {
                manager.dispatchAction({ type: 'CONQUEST_MOVE', amount: moveAmount });
                setSelectedId(game.pendingConquest?.toId ?? null);
                setTargetId(null);
              }}
            >
              <Check size={18} aria-hidden="true" /> Conferma Avanzata
            </button>
          </div>
        ) : !isMyTurn ? (
          /* WAITING FOR OTHER PLAYER / BOT */
          <div className="dock-stack">
            {selectedDef && selectedState && selectedOwner ? (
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
                  Sta giocando <strong>{currentPlayer?.name}</strong> ({PHASE_LABEL[game.phase]}).
                  Tocca un quartiere per i dettagli.
                </span>
              </div>
            )}
          </div>
        ) : game.phase === 'REINFORCE' ? (
          /* REINFORCE PHASE */
          <div className="dock-stack">
            {mustTradeCards ? (
              <button
                type="button"
                className="btn-primary full-width"
                onClick={() => setOpenModal('cards')}
              >
                <Sparkles size={18} aria-hidden="true" />
                Hai {me?.cards.length} carte: gioca un Tris obbligatorio!
              </button>
            ) : (
              <>
                <div className="reinforce-header">
                  <span className="reinforce-prompt">
                    <Shield size={16} aria-hidden="true" />
                    Tocca un tuo quartiere — <strong>{game.reinforcementsLeft}</strong> rimaste
                  </span>
                  <div className="step-pills" aria-label="Quantità rinforzo per tocco">
                    {[
                      { v: 1, label: '+1' },
                      { v: 3, label: '+3' },
                      { v: 99, label: 'Tutte' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        className={`mini-pill ${placeStep === opt.v ? 'active' : ''}`}
                        onClick={() => setPlaceStep(opt.v)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : game.phase === 'ATTACK' ? (
          /* ATTACK PHASE */
          <div className="dock-stack">
            {validAttackPair && selectedId && targetId ? (
              <>
                <div className="battle-matchup">
                  <span>
                    <strong>{TERRITORY_BY_ID[selectedId].shortName}</strong> (
                    {game.territories[selectedId].armies})
                  </span>
                  <Swords size={16} className="battle-vs-ico" aria-hidden="true" />
                  <span>
                    <strong>{TERRITORY_BY_ID[targetId].shortName}</strong> (
                    {game.territories[targetId].armies})
                  </span>
                </div>
                <div className="dock-btn-row">
                  <button
                    type="button"
                    className="btn-danger flex-1"
                    onClick={() =>
                      manager.dispatchAction({
                        type: 'ATTACK',
                        fromId: selectedId,
                        toId: targetId,
                      })
                    }
                  >
                    <Dices size={18} aria-hidden="true" /> Attacca (1 lancio)
                  </button>
                  <button
                    type="button"
                    className="btn-primary flex-1"
                    onClick={() =>
                      manager.dispatchAction({
                        type: 'BLITZ_ATTACK',
                        fromId: selectedId,
                        toId: targetId,
                      })
                    }
                  >
                    <Flame size={18} aria-hidden="true" /> Blitz
                  </button>
                </div>
              </>
            ) : (
              <div className="dock-inline-bar">
                <span className="dock-instruction">
                  {selectedId && selectableIds.has(selectedId)
                    ? `Da ${TERRITORY_BY_ID[selectedId].shortName}: tocca un quartiere nemico evidenziato`
                    : 'Tocca un tuo quartiere (≥2 armate) per attaccare'}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => manager.dispatchAction({ type: 'END_ATTACK_PHASE' })}
                >
                  Spostamento <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* FORTIFY PHASE */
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
                    ? `Da ${TERRITORY_BY_ID[selectedId].shortName}: tocca un tuo quartiere collegato`
                    : 'Spostamento opzionale tra tuoi quartieri collegati'}
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => manager.dispatchAction({ type: 'END_TURN' })}
                >
                  Fine Turno <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* NATIVE ACCESSIBLE DIALOG MODALS */}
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
        isOnline={snapshot.kind !== 'local'}
        onLeave={() => {
          setOpenModal('none');
          manager.leaveRoom();
        }}
      />
    </div>
  );
};
