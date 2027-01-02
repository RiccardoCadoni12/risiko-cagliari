import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bot,
  Check,
  Clock,
  Copy,
  Moon,
  Play,
  ScrollText,
  Sparkles,
  Sun,
  Swords,
  UserCheck,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type { AppTheme } from '../App';
import { TERRITORY_BY_ID, ZONES, ZONE_BY_ID, ZONE_TERRITORIES } from '../data/cagliariMap';
import {
  MISSION_BY_ID,
  evaluateCardTris,
  findBestTris,
  getControlledZones,
  getPlayerTerritories,
} from '../game/engine';
import {
  COLOR_BY_ID,
  type CardSymbol,
  type ClientGameView,
  type PublicPlayer,
  type TerritoryCard,
} from '../game/types';
import { CagliariShieldIcon, CardSymbolIcon } from './CagliariIcons';

interface NativeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  id: string;
  children: React.ReactNode;
}

export const NativeModal: React.FC<NativeModalProps> = ({ open, onClose, title, id, children }) => {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      id={id}
      className="app-modal"
      aria-labelledby={`${id}-title`}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (ref.current) ref.current.returnValue = '';
        onClose();
      }}
    >
      <div className="modal-header">
        <h1 id={`${id}-title`} className="modal-title">
          {title}
        </h1>
        <form method="dialog">
          <button type="submit" className="icon-close-btn" aria-label="Chiudi finestra">
            <X size={20} aria-hidden="true" />
          </button>
        </form>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
};

export const SYMBOL_META: Record<CardSymbol, { label: string; emoji: string; accent: string }> = {
  fante: { label: 'Carlo Felice', emoji: '🗿', accent: '#2D4A3E' },
  cavaliere: { label: 'Scudo Cagliari', emoji: '🛡️', accent: '#B91C2E' },
  cannone: { label: 'Ichnusa', emoji: '🍺', accent: '#9E4F16' },
  jolly: { label: 'Jolly', emoji: '⭐', accent: '#D4830A' },
};

const IllustratedCard: React.FC<{
  card: TerritoryCard;
  selected?: boolean;
  ownsTerritory?: boolean;
  onClick?: () => void;
}> = ({ card, selected = false, ownsTerritory = false, onClick }) => {
  const meta = SYMBOL_META[card.symbol];
  const terr = card.territoryId ? TERRITORY_BY_ID[card.territoryId] : null;
  const zone = terr ? ZONE_BY_ID[terr.zone] : null;

  const content = (
    <div className="rcard-inner-frame">
      <div
        className="rcard-top-stripe"
        style={{ background: zone ? zone.tint : meta.accent }}
      >
        <span>{zone ? zone.shortName : 'Carta Speciale'}</span>
      </div>
      <div className="rcard-emblem-halo" style={{ '--emblem-accent': meta.accent } as React.CSSProperties}>
        <div className="rcard-emblem" aria-hidden="true">
          <CardSymbolIcon symbol={card.symbol} size={42} />
        </div>
      </div>
      <div className="rcard-symbol">{meta.label}</div>
      <div className="rcard-name">{card.label}</div>
      {ownsTerritory && <span className="card-bonus-tag">+2 armate extra</span>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={`risiko-card ${selected ? 'selected' : ''}`}
        onClick={onClick}
        aria-pressed={selected}
      >
        {content}
      </button>
    );
  }
  return <div className="risiko-card is-static">{content}</div>;
};

interface StartBriefingModalProps {
  open: boolean;
  onClose: () => void;
  me: PublicPlayer | undefined;
  game: ClientGameView;
}

export const StartBriefingModal: React.FC<StartBriefingModalProps> = ({
  open,
  onClose,
  me,
  game,
}) => {
  const mission = me?.missionId ? MISSION_BY_ID[me.missionId] : null;
  const myColor = me ? COLOR_BY_ID[me.color] : COLOR_BY_ID.rosso;

  return (
    <NativeModal open={open} onClose={onClose} title="Pronto alla Battaglia!" id="briefing-modal">
      {me && (
        <div className="briefing-player-strip">
          <span className="player-dot-lg" style={{ background: myColor.fill }} aria-hidden="true" />
          <div>
            <strong>{me.name}</strong> — Armate <strong>{myColor.name}</strong>
          </div>
        </div>
      )}

      {mission && (
        <div className="mission-card-box">
          <div className="mission-badge">
            <Award size={18} aria-hidden="true" />
            <span>La tua Carta Obiettivo Segreto</span>
          </div>
          <h2 className="mission-heading">{mission.title}</h2>
          <p className="mission-desc">{mission.description}</p>
        </div>
      )}

      {me && me.cards.length > 0 && (
        <div className="briefing-card-section">
          <span className="field-label">La tua Carta Territorio iniziale</span>
          <div className="briefing-single-card">
            <IllustratedCard
              card={me.cards[0]}
              ownsTerritory={
                Boolean(me.cards[0].territoryId) &&
                game.territories[me.cards[0].territoryId!]?.ownerId === me.id
              }
            />
            <p className="modal-hint">
              Ogni volta che conquisti almeno 1 quartiere nel tuo turno peschi una nuova carta. Con{' '}
              <strong>3 carte</strong> giochi un <strong>Tris</strong> per ottenere fino a{' '}
              <strong>+16 armate</strong>!
            </p>
          </div>
        </div>
      )}

      <div className="briefing-howto">
        <span className="field-label">Come funziona il turno (3 passi)</span>
        <ol className="briefing-steps">
          <li>
            <strong>1. Rinforzi:</strong> tocca i tuoi quartieri con il segno <strong>+</strong> per
            piazzare le nuove armate.
          </li>
          <li>
            <strong>2. Attacca:</strong> tocca un tuo quartiere (≥2 armate) oppure direttamente un
            quartiere nemico confinante, poi premi <strong>Attacca</strong>!
          </li>
          <li>
            <strong>3. Sposta:</strong> fai 1 spostamento opzionale tra tuoi quartieri collegati e
            passa il turno.
          </li>
        </ol>
      </div>

      <button type="button" className="btn-primary full-width btn-lg" onClick={onClose} autoFocus>
        <Play size={18} aria-hidden="true" /> Inizia a Giocare
      </button>
    </NativeModal>
  );
};

interface CardsModalProps {
  open: boolean;
  onClose: () => void;
  me: PublicPlayer | undefined;
  game: ClientGameView;
  canTradeNow: boolean;
  onTrade: (cardIds: [string, string, string]) => void;
}

export const CardsModal: React.FC<CardsModalProps> = ({
  open,
  onClose,
  me,
  game,
  canTradeNow,
  onTrade,
}) => {
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (!open) setPicked([]);
  }, [open]);

  const ownedSet = useMemo(
    () => new Set(me ? getPlayerTerritories(game, me.id) : []),
    [game, me],
  );

  const selectedCards = useMemo(
    () => (me ? me.cards.filter((c) => picked.includes(c.id)) : []),
    [me, picked],
  );

  const evalResult = useMemo(
    () => evaluateCardTris(selectedCards, ownedSet),
    [selectedCards, ownedSet],
  );

  const bestTris = useMemo(
    () => (me ? findBestTris(me.cards, ownedSet) : null),
    [me, ownedSet],
  );

  const toggleCard = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <NativeModal
      open={open}
      onClose={onClose}
      title={`Le tue Carte (${me?.cards.length ?? 0})`}
      id="cards-modal"
    >
      <div className="tris-legend-bar">
        <span className="tris-legend-pill">
          <CardSymbolIcon symbol="cannone" size={16} />×3 = +4
        </span>
        <span className="tris-legend-pill">
          <CardSymbolIcon symbol="fante" size={16} />×3 = +6
        </span>
        <span className="tris-legend-pill">
          <CardSymbolIcon symbol="cavaliere" size={16} />×3 = +8
        </span>
        <span className="tris-legend-pill">3 diverse = +10</span>
        <span className="tris-legend-pill">
          <CardSymbolIcon symbol="jolly" size={15} />+2 uguali = +12
        </span>
      </div>

      {me && me.cards.length >= 5 && canTradeNow && (
        <div className="alert-banner" role="alert">
          <span>
            Hai {me.cards.length} carte: devi giocare un Tris prima di piazzare le armate!
          </span>
        </div>
      )}

      {bestTris && (
        <button
          type="button"
          className="btn-secondary full-width"
          onClick={() => setPicked(bestTris)}
        >
          <Wand2 size={16} aria-hidden="true" />
          Hai un Tris pronto! Tocca per selezionarlo automaticamente
        </button>
      )}

      {!me || me.cards.length === 0 ? (
        <div className="empty-box">
          Non hai ancora carte in mano. Conquista almeno un quartiere durante il tuo turno per
          pescarne una dal mazzo ({game.deckCount} carte nel mazzo)!
        </div>
      ) : (
        <>
          <div className="cards-grid">
            {me.cards.map((card) => {
              const isSelected = picked.includes(card.id);
              const ownsTerritory = card.territoryId ? ownedSet.has(card.territoryId) : false;
              return (
                <IllustratedCard
                  key={card.id}
                  card={card}
                  selected={isSelected}
                  ownsTerritory={ownsTerritory}
                  onClick={() => toggleCard(card.id)}
                />
              );
            })}
          </div>

          <div className="tris-footer">
            {picked.length === 3 ? (
              evalResult.valid ? (
                <button
                  type="button"
                  className="btn-primary full-width"
                  disabled={!canTradeNow}
                  onClick={() => {
                    onTrade(picked as [string, string, string]);
                    setPicked([]);
                    onClose();
                  }}
                >
                  <Sparkles size={18} aria-hidden="true" />
                  {canTradeNow
                    ? `Gioca Tris (${evalResult.label}) — +${evalResult.totalBonus} armate`
                    : `Tris valido (+${evalResult.totalBonus}) — giocabile nella fase 1 (Rinforzi)`}
                </button>
              ) : (
                <p className="error-inline">
                  Queste 3 carte non formano un tris valido. Scegli 3 simboli uguali, 3 tutti
                  diversi, oppure 1 Jolly + 2 uguali.
                </p>
              )
            ) : (
              <p className="modal-hint">
                {me.cards.length < 3
                  ? `Ti servono almeno 3 carte per un Tris (ne hai ${me.cards.length}). Conquista un quartiere nel tuo turno per pescarne una nuova!`
                  : `Tocca 3 carte per formare un Tris (${picked.length}/3 selezionate).`}
              </p>
            )}
          </div>
        </>
      )}
    </NativeModal>
  );
};

interface MissionModalProps {
  open: boolean;
  onClose: () => void;
  me: PublicPlayer | undefined;
  game: ClientGameView;
}

export const MissionModal: React.FC<MissionModalProps> = ({ open, onClose, me, game }) => {
  const mission = me?.missionId ? MISSION_BY_ID[me.missionId] : null;
  const owned = me ? getPlayerTerritories(game, me.id) : [];
  const ownedSet = new Set(owned);
  const controlledZones = me ? getControlledZones(game, me.id) : [];
  const controlledSet = new Set(controlledZones);
  const twoArmiesCount = owned.filter((id) => (game.territories[id]?.armies ?? 0) >= 2).length;
  const oneArmyTerritories = owned.filter((id) => (game.territories[id]?.armies ?? 0) < 2);

  const targetPlayer =
    mission?.type === 'eliminate_color' && mission.targetColor
      ? game.players.find((p) => p.color === mission.targetColor)
      : null;
  const targetRemainingTerrs = targetPlayer ? getPlayerTerritories(game, targetPlayer.id).length : 0;
  const eliminatedByOther = Boolean(
    targetPlayer && targetPlayer.eliminated && targetPlayer.eliminatedBy !== me?.id,
  );
  const iWon = game.phase === 'GAME_OVER' && game.winnerId === me?.id;

  return (
    <NativeModal open={open} onClose={onClose} title="Carta Obiettivo Segreto" id="mission-modal">
      {mission ? (
        <div className="mission-card-box">
          <div className="mission-badge">
            <Award size={20} aria-hidden="true" />
            <span>{iWon ? '🏆 OBIETTIVO COMPLETATO!' : 'Carta Segreta — solo sul tuo telefono'}</span>
          </div>
          <h2 className="mission-heading">{mission.title}</h2>
          <p className="mission-desc">{mission.description}</p>

          {mission.type === 'zones' && mission.requiredZones && (
            <ul className="mission-zones-checklist" role="list">
              {mission.requiredZones.map((zid) => {
                const tids = ZONE_TERRITORIES[zid];
                const ownedInZone = tids.filter((tid) => ownedSet.has(tid)).length;
                const missingNames = tids
                  .filter((tid) => !ownedSet.has(tid))
                  .map((tid) => TERRITORY_BY_ID[tid].shortName);
                const done = controlledSet.has(zid);
                return (
                  <li key={zid} className={`mission-zone-item ${done ? 'is-done' : ''}`}>
                    <div className="mission-zone-row">
                      <span>{done ? '✅' : '⬜'}</span>
                      <strong>{ZONE_BY_ID[zid].name}</strong>
                      <span className="mission-zone-count">
                        {ownedInZone}/{tids.length}
                      </span>
                    </div>
                    {!done && (
                      <span className="mission-missing-list">
                        Mancano: {missingNames.join(', ')}
                      </span>
                    )}
                  </li>
                );
              })}
              {mission.plusExtraZone && (
                <li
                  className={`mission-zone-item ${
                    controlledZones.length >= mission.requiredZones.length + 1 ? 'is-done' : ''
                  }`}
                >
                  <div className="mission-zone-row">
                    <span>
                      {controlledZones.length >= mission.requiredZones.length + 1 ? '✅' : '⬜'}
                    </span>
                    <strong>+ 1 altro continente completo a scelta</strong>
                  </div>
                </li>
              )}
            </ul>
          )}

          {mission.type === 'territories_count' && (
            <p className="mission-sub-status">
              Progresso conquista:{' '}
              <strong>
                {owned.length} / {mission.minTerritories ?? 24} territori
              </strong>
            </p>
          )}

          {mission.type === 'territories_two_armies' && (
            <div className="mission-sub-block">
              <p className="mission-sub-status">
                Territori presidiati con ≥2 armate:{' '}
                <strong>
                  {twoArmiesCount} / {mission.minTerritories ?? 18}
                </strong>
              </p>
              {owned.length >= (mission.minTerritories ?? 18) &&
                twoArmiesCount < (mission.minTerritories ?? 18) &&
                oneArmyTerritories.length > 0 && (
                  <span className="mission-missing-list">
                    Hai già {owned.length} territori! Aggiungi +1 armata su quelli con 1 armata:{' '}
                    {oneArmyTerritories
                      .slice(0, 6)
                      .map((id) => TERRITORY_BY_ID[id].shortName)
                      .join(', ')}
                  </span>
                )}
            </div>
          )}

          {mission.type === 'eliminate_color' && targetPlayer && !targetPlayer.eliminated && (
            <p className="mission-sub-status">
              Bersaglio: <strong>{targetPlayer.name}</strong> ({COLOR_BY_ID[targetPlayer.color].name})
              — <strong>{targetRemainingTerrs}</strong>{' '}
              {targetRemainingTerrs === 1 ? 'territorio rimasto' : 'territori rimasti'}
            </p>
          )}

          {eliminatedByOther && (
            <div className="alert-banner" role="status">
              <span>
                Il bersaglio è stato eliminato da un altro giocatore: il tuo obiettivo diventa
                conquistare {mission.minTerritories ?? 24} territori ({owned.length}/
                {mission.minTerritories ?? 24})!
              </span>
            </div>
          )}

          <div className="mission-progress">
            <span>
              I tuoi territori: <strong>{owned.length} / 42</strong>
            </span>
            <span>
              Continenti completi: <strong>{controlledZones.length} / 7</strong>
            </span>
          </div>
        </div>
      ) : (
        <p className="modal-hint">Nessun obiettivo disponibile.</p>
      )}
    </NativeModal>
  );
};

interface VictoryModalProps {
  open: boolean;
  onClose: () => void;
  game: ClientGameView;
  myPlayerId: string;
  durationLabel?: string;
  canRestart: boolean;
  onRestart: () => void;
  onLeave: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  open,
  onClose,
  game,
  myPlayerId,
  durationLabel,
  canRestart,
  onRestart,
  onLeave,
}) => {
  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const winnerColor = winner ? COLOR_BY_ID[winner.color] : COLOR_BY_ID.rosso;
  const winnerMission = winner?.missionId ? MISSION_BY_ID[winner.missionId] : null;
  const isMeWinner = Boolean(winner && winner.id === myPlayerId);

  return (
    <NativeModal
      open={open}
      onClose={onClose}
      title={isMeWinner ? '🏆 Hai vinto la partita!' : '🏆 Partita Terminata!'}
      id="victory-modal"
    >
      {winner && (
        <div className="victory-hero-card" style={{ '--win-col': winnerColor.fill } as React.CSSProperties}>
          <div className="victory-confetti-layer" aria-hidden="true">
            {Array.from({ length: 22 }).map((_, idx) => {
              const palette = [winnerColor.fill, '#FFE066', '#B91C2E', '#1B5AA8', '#34D399', '#FFFFFF'];
              return (
                <span
                  key={idx}
                  className="confetti-piece"
                  style={
                    {
                      '--cf-x': `${(idx * 4.7 + (idx % 3) * 2) % 98}%`,
                      '--cf-delay': `${(idx % 7) * 0.22}s`,
                      '--cf-dur': `${2.4 + (idx % 5) * 0.35}s`,
                      '--cf-col': palette[idx % palette.length],
                      '--cf-rot': `${(idx * 37) % 360}deg`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
          <div className="victory-trophy-badge" aria-hidden="true">
            🏆
          </div>
          <h2 className="victory-winner-name">
            {isMeWinner ? `Vittoria, ${winner.name}!` : `${winner.name} ha vinto!`}
          </h2>
          <span className="victory-color-tag">{winnerColor.name}</span>
          {durationLabel && (
            <span className="victory-duration-pill">
              <Clock size={13} aria-hidden="true" /> Durata: {durationLabel} · Turno {game.turnNumber}
            </span>
          )}
          <p className="victory-reason-text">{game.winReason}</p>
          {winnerMission && (
            <div className="victory-mission-reveal">
              <span className="eyebrow-dark">Obiettivo completato</span>
              <strong>{winnerMission.title}</strong>
              <p>{winnerMission.description}</p>
            </div>
          )}
        </div>
      )}

      <div className="victory-all-missions">
        <span className="field-label">Obiettivi segreti rivelati</span>
        <ul className="players-score-list">
          {game.players.map((p) => {
            const m = p.missionId ? MISSION_BY_ID[p.missionId] : null;
            const terrs = getPlayerTerritories(game, p.id);
            const armies = terrs.reduce((sum, id) => sum + (game.territories[id]?.armies ?? 0), 0);
            const isWin = p.id === game.winnerId;
            return (
              <li key={p.id} className={`score-row ${isWin ? 'is-winner-row' : ''}`}>
                <span
                  className="player-dot"
                  style={{ background: COLOR_BY_ID[p.color].fill }}
                  aria-hidden="true"
                />
                <div className="score-name">
                  <strong>
                    {isWin ? '🏆 ' : ''}
                    {p.name} ({terrs.length} terr. · {armies} arm.)
                  </strong>
                  <span>{m ? `${m.title}: ${m.description}` : 'Obiettivo'}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="victory-modal-actions">
        {canRestart && (
          <button
            type="button"
            className="btn-primary full-width btn-lg"
            onClick={() => {
              onClose();
              onRestart();
            }}
          >
            <Play size={18} aria-hidden="true" /> Gioca Nuova Partita
          </button>
        )}
        <div className="dock-btn-row">
          <button type="button" className="btn-secondary flex-1" onClick={onClose}>
            Guarda Mappa
          </button>
          <button type="button" className="btn-danger flex-1" onClick={onLeave}>
            Torna al Menu
          </button>
        </div>
      </div>
    </NativeModal>
  );
};

interface ZonesModalProps {
  open: boolean;
  onClose: () => void;
  game: ClientGameView;
}

export const ZonesModal: React.FC<ZonesModalProps> = ({ open, onClose, game }) => {
  return (
    <NativeModal
      open={open}
      onClose={onClose}
      title="Continenti (Comuni & Costa) — Bonus"
      id="zones-modal"
    >
      <p className="modal-hint">
        Controlla tutti i territori di un continente (Cagliari, Quartu, Sestu, Quartucciu,
        Capoterra o Costa Sud-Est / Villasimius) all’inizio del turno per ottenere le armate bonus:
      </p>
      <ul className="zones-list" role="list">
        {ZONES.map((z) => {
          const tids = ZONE_TERRITORIES[z.id];
          const firstOwner = game.territories[tids[0]]?.ownerId;
          const allSame = tids.every((id) => game.territories[id]?.ownerId === firstOwner);
          const owner = allSame ? game.players.find((p) => p.id === firstOwner) : null;
          return (
            <li key={z.id} className="zone-row">
              <span className="zone-swatch" style={{ background: z.tint }} aria-hidden="true" />
              <div className="zone-info">
                <div className="zone-row-top">
                  <strong>{z.name}</strong>
                  <span className="zone-bonus-pill">+{z.bonus} armate</span>
                </div>
                <p className="zone-quartieri">
                  {tids.map((id) => TERRITORY_BY_ID[id].shortName).join(' · ')}
                </p>
                {owner && (
                  <span
                    className="zone-owner-chip"
                    style={{ background: COLOR_BY_ID[owner.color].fill }}
                  >
                    Controllata da {owner.name}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </NativeModal>
  );
};

interface LogAndPlayersModalProps {
  open: boolean;
  onClose: () => void;
  game: ClientGameView;
  roomCode: string;
  durationLabel?: string;
  isOnline: boolean;
  isHost: boolean;
  myPlayerId: string;
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onToggleBotTakeover?: (playerId: string) => void;
  onPreviewEasterEgg?: (territoryId: string) => void;
  onLeave: () => void;
}

export const RoomInfoModal: React.FC<LogAndPlayersModalProps> = ({
  open,
  onClose,
  game,
  roomCode,
  durationLabel,
  isOnline,
  isHost,
  myPlayerId,
  theme = 'night',
  onToggleTheme,
  onToggleBotTakeover,
  onPreviewEasterEgg,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    if (!open) setConfirmLeave(false);
  }, [open]);

  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <NativeModal open={open} onClose={onClose} title="Stanza, Giocatori & Cronaca" id="info-modal">
      {onToggleTheme && (
        <div className="info-theme-bar">
          <span className="info-duration-left">
            {theme === 'night' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
            <span>Aspetto Plancia</span>
            <strong>{theme === 'night' ? 'Notte sul Golfo' : 'Calcare & Sole'}</strong>
          </span>
          <button type="button" className="btn-secondary btn-compact" onClick={onToggleTheme}>
            {theme === 'night' ? '☀️ Giorno' : '🌙 Notte'}
          </button>
        </div>
      )}
      {isOnline && (
        <div className="share-strip">
          <div>
            <span className="share-label">Codice Stanza</span>
            <strong className="room-code-inline">{roomCode}</strong>
          </div>
          <button type="button" className="btn-secondary" onClick={copyLink}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? 'Copiato!' : 'Copia Link'}
          </button>
        </div>
      )}

      {durationLabel && (
        <div className="info-duration-bar">
          <span className="info-duration-left">
            <Clock size={15} aria-hidden="true" />
            <span>Durata partita</span>
            <strong className="info-duration-value">{durationLabel}</strong>
          </span>
          <span className="info-duration-turn">
            {game.phase === 'GAME_OVER' ? 'Terminata' : `Turno ${game.turnNumber}`}
          </span>
        </div>
      )}

      <h2 className="section-mini-title">
        <Users size={16} aria-hidden="true" /> Classifica Giocatori
      </h2>
      <ul className="players-score-list" role="list">
        {game.players.map((p, idx) => {
          const terrs = getPlayerTerritories(game, p.id);
          const armies = terrs.reduce((sum, id) => sum + (game.territories[id]?.armies ?? 0), 0);
          const isTurn = idx === game.currentPlayerIndex && game.phase !== 'GAME_OVER';
          const canHostToggleBot =
            isHost &&
            Boolean(onToggleBotTakeover) &&
            !p.isBot &&
            !p.eliminated &&
            p.id !== myPlayerId &&
            game.phase !== 'GAME_OVER';

          return (
            <li
              key={p.id}
              className={`score-row ${isTurn ? 'is-turn' : ''} ${p.eliminated ? 'is-out' : ''}`}
            >
              <span
                className="player-dot"
                style={{ background: COLOR_BY_ID[p.color].fill }}
                aria-hidden="true"
              />
              <div className="score-name">
                <strong>
                  {p.name}{' '}
                  {p.isBot ? '(Bot)' : p.botTakeover ? '(Bot IA temp.)' : ''}
                </strong>
                <span>
                  {p.eliminated
                    ? 'Eliminato'
                    : `${terrs.length} territori · ${armies} armate · ${p.cardCount} carte`}
                </span>
              </div>
              {canHostToggleBot && (
                <button
                  type="button"
                  className={`bot-takeover-btn ${p.botTakeover ? 'active' : !p.connected ? 'urgent' : ''}`}
                  onClick={() => onToggleBotTakeover?.(p.id)}
                  aria-label={
                    p.botTakeover
                      ? `Restituisci il controllo umano a ${p.name}`
                      : `Attiva Bot IA al posto di ${p.name}`
                  }
                >
                  {p.botTakeover ? (
                    <>
                      <UserCheck size={14} aria-hidden="true" /> Umano
                    </>
                  ) : (
                    <>
                      <Bot size={14} aria-hidden="true" /> Bot
                    </>
                  )}
                </button>
              )}
              {isOnline && !p.isBot && (
                <span
                  className={`conn-dot ${p.connected ? 'on' : 'off'}`}
                  title={p.connected ? 'Online' : 'Disconnesso'}
                  aria-label={p.connected ? 'Online' : 'Disconnesso'}
                />
              )}
            </li>
          );
        })}
      </ul>

      {isHost && isOnline && (
        <p className="modal-hint">
          Se un amico si disconnette durante la partita, tocca <strong>Bot</strong> accanto al suo
          nome per non bloccare il turno. Appena si riconnette, riprenderà subito il controllo!
        </p>
      )}

      {onPreviewEasterEgg && (
        <>
          <h2 className="section-mini-title">
            <Sparkles size={16} aria-hidden="true" /> Effetti Speciali Attacco Zone
          </h2>
          <div className="egg-preview-grid">
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('san_michele')}
            >
              🧈 San Michele (Kekkeddu)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('genneruxi')}
            >
              🎤 Genneruxi (Sgribaz)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('sant_elia_poetto')}
            >
              🔴🔵 S. Elia (Sconvolts)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('torre_stelle')}
            >
              🌅 Torre Stelle (Cool Caddish)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('san_benedetto')}
            >
              🪙 S. Benedetto (Sonia 2€)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('villanova')}
            >
              🔥 Villanova (PDB)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('quartu_centro')}
            >
              🤯 Quartu (In testa)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('mulinu_becciu')}
            >
              🃏 Mulinu Becciu (UNO)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('sestu_centro')}
            >
              😤 Sestu (Fashtidio)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('capoterra_centro')}
            >
              🌲 Capoterra (Ceh Ceh Ceh)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('quartucciu_centro')}
            >
              ⛵ Quartucciu (Alle Vele)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('villasimius')}
            >
              🍹 Villasimius (Primo Molo)
            </button>
            <button
              type="button"
              className="egg-preview-btn"
              onClick={() => onPreviewEasterEgg('pirri_centro')}
            >
              🌊 Pirri (Cascata)
            </button>
          </div>
        </>
      )}

      <h2 className="section-mini-title">
        <ScrollText size={16} aria-hidden="true" /> Ultime Mosse
      </h2>
      <ul className="event-log-list" role="list">
        {game.log.slice(0, 14).map((entry) => (
          <li key={entry.id} className={`log-item log-${entry.tone}`}>
            {entry.text}
          </li>
        ))}
      </ul>

      <div className="modal-actions-end">
        {confirmLeave ? (
          <div className="leave-confirm-box">
            <div className="leave-confirm-msg">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                {isHost && isOnline
                  ? "Sei l'Host: uscire chiuderà la partita per tutti i giocatori."
                  : 'Vuoi davvero uscire dalla partita in corso?'}
              </span>
            </div>
            <div className="dock-btn-row">
              <button
                type="button"
                className="btn-secondary flex-1"
                onClick={() => setConfirmLeave(false)}
              >
                Annulla
              </button>
              <button type="button" className="btn-danger flex-1" onClick={onLeave}>
                Conferma Uscita
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-danger" onClick={() => setConfirmLeave(true)}>
            Esci dalla partita
          </button>
        )}
      </div>
    </NativeModal>
  );
};

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => (
  <NativeModal open={open} onClose={onClose} title="Come si gioca a Risiko Cagliari" id="rules-modal">
    <ol className="rules-list">
      <li>
        <CagliariShieldIcon size={18} />
        <div>
          <strong>1. Rinforzi:</strong> All’inizio del turno ricevi <strong>1 armata ogni 3 quartieri</strong>{' '}
          (minimo 1, es. 6–8 quartieri = 2 armate, 9–11 = 3 armate) + bonus Zone intere + eventuali
          Tris di Carte. Tocca i tuoi quartieri con il segno <strong>+</strong> sulla mappa per
          schierarle.
        </div>
      </li>
      <li>
        <Swords size={17} aria-hidden="true" />
        <div>
          <strong>2. Attacco:</strong> Tocca un tuo quartiere con almeno 2 armate (oppure tocca
          direttamente un quartiere nemico confinante): appariranno i bersagli <strong>⚔️</strong> e
          il pulsante rosso <strong>Lancia Dadi</strong>. Attacco e difesa tirano fino a 3 dadi; in
          caso di parità vince la difesa.
        </div>
      </li>
      <li>
        <Award size={17} aria-hidden="true" />
        <div>
          <strong>3. Spostamento & Carte:</strong> Alla fine puoi spostare armate tra due tuoi
          quartieri collegati. Se hai conquistato almeno 1 quartiere, peschi 1 Carta Territorio!
        </div>
      </li>
    </ol>
  </NativeModal>
);
