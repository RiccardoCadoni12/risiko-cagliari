import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Copy, ScrollText, Shield, Sparkles, Swords, Users, X } from 'lucide-react';
import { TERRITORY_BY_ID, ZONES, ZONE_TERRITORIES } from '../data/cagliariMap';
import {
  MISSION_BY_ID,
  evaluateCardTris,
  getControlledZones,
  getPlayerTerritories,
} from '../game/engine';
import {
  COLOR_BY_ID,
  type CardSymbol,
  type ClientGameView,
  type PublicPlayer,
} from '../game/types';

interface NativeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  id: string;
  children: React.ReactNode;
}

// Native <dialog> component following Modern Web Guidance (showModal, closedby="any" + fallback)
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

  // Progressive enhancement fallback for light dismiss where closedby="any" is unsupported (Safari)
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

const SYMBOL_META: Record<CardSymbol, { label: string; emoji: string }> = {
  fante: { label: 'Fante', emoji: '🛡️' },
  cavaliere: { label: 'Cavaliere', emoji: '🐎' },
  cannone: { label: 'Cannone', emoji: '💣' },
  jolly: { label: 'Jolly', emoji: '⭐' },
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

  const toggleCard = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <NativeModal open={open} onClose={onClose} title="Carte Territorio" id="cards-modal">
      <p className="modal-hint">
        Combina 3 carte nella fase <strong>Rinforzi</strong>: 3 Cannoni (+4), 3 Fanti (+6), 3
        Cavalieri (+8), 3 diverse (+10), Jolly + 2 uguali (+12). +2 armate extra per ogni quartiere
        sulla carta che possiedi!
      </p>

      {!me || me.cards.length === 0 ? (
        <div className="empty-box">
          Non hai ancora carte. Conquista almeno un quartiere in un turno per pescarne una!
        </div>
      ) : (
        <>
          <div className="cards-grid">
            {me.cards.map((card) => {
              const isSelected = picked.includes(card.id);
              const ownsTerritory = card.territoryId ? ownedSet.has(card.territoryId) : false;
              const meta = SYMBOL_META[card.symbol];
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`territory-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleCard(card.id)}
                  aria-pressed={isSelected}
                >
                  <span className="card-emoji" aria-hidden="true">
                    {meta.emoji}
                  </span>
                  <span className="card-symbol">{meta.label}</span>
                  <span className="card-name">{card.label}</span>
                  {ownsTerritory && <span className="card-bonus-tag">+2 posseduto</span>}
                </button>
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
                    : `Tris valido (+${evalResult.totalBonus}) — usabile in fase Rinforzi`}
                </button>
              ) : (
                <p className="error-inline">Queste 3 carte non formano un tris valido.</p>
              )
            ) : (
              <p className="modal-hint">Seleziona 3 carte ({picked.length}/3 selezionate).</p>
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
  const controlledZones = me ? getControlledZones(game, me.id) : [];

  return (
    <NativeModal open={open} onClose={onClose} title="Obiettivo Segreto" id="mission-modal">
      {mission ? (
        <div className="mission-card-box">
          <div className="mission-badge">
            <Award size={20} aria-hidden="true" />
            <span>Carta Segreta — solo per i tuoi occhi</span>
          </div>
          <h2 className="mission-heading">{mission.title}</h2>
          <p className="mission-desc">{mission.description}</p>
          <div className="mission-progress">
            <span>
              I tuoi quartieri: <strong>{owned.length} / 32</strong>
            </span>
            <span>
              Zone complete: <strong>{controlledZones.length} / 6</strong>
            </span>
          </div>
        </div>
      ) : (
        <p className="modal-hint">Nessun obiettivo disponibile.</p>
      )}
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
    <NativeModal open={open} onClose={onClose} title="Zone di Cagliari & Bonus" id="zones-modal">
      <p className="modal-hint">
        Controlla tutti i quartieri di una zona all’inizio del tuo turno per ricevere le armate
        bonus extra:
      </p>
      <ul className="zones-list">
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
  isOnline: boolean;
  onLeave: () => void;
}

export const RoomInfoModal: React.FC<LogAndPlayersModalProps> = ({
  open,
  onClose,
  game,
  roomCode,
  isOnline,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);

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

      <h2 className="section-mini-title">
        <Users size={16} aria-hidden="true" /> Classifica Giocatori
      </h2>
      <ul className="players-score-list">
        {game.players.map((p, idx) => {
          const terrs = getPlayerTerritories(game, p.id);
          const armies = terrs.reduce((sum, id) => sum + (game.territories[id]?.armies ?? 0), 0);
          const isTurn = idx === game.currentPlayerIndex && game.phase !== 'GAME_OVER';
          return (
            <li key={p.id} className={`score-row ${isTurn ? 'is-turn' : ''} ${p.eliminated ? 'is-out' : ''}`}>
              <span
                className="player-dot"
                style={{ background: COLOR_BY_ID[p.color].fill }}
                aria-hidden="true"
              />
              <div className="score-name">
                <strong>
                  {p.name} {p.isBot ? '(Bot)' : ''}
                </strong>
                <span>
                  {p.eliminated
                    ? 'Eliminato'
                    : `${terrs.length} quartieri · ${armies} armate · ${p.cardCount} carte`}
                </span>
              </div>
              {isOnline && !p.isBot && (
                <span className={`conn-dot ${p.connected ? 'on' : 'off'}`} title={p.connected ? 'Online' : 'Disconnesso'} />
              )}
            </li>
          );
        })}
      </ul>

      <h2 className="section-mini-title">
        <ScrollText size={16} aria-hidden="true" /> Ultime Mosse
      </h2>
      <ul className="event-log-list">
        {game.log.slice(0, 14).map((entry) => (
          <li key={entry.id} className={`log-item log-${entry.tone}`}>
            {entry.text}
          </li>
        ))}
      </ul>

      <div className="modal-actions-end">
        <button type="button" className="btn-danger" onClick={onLeave}>
          Esci dalla partita
        </button>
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
        <Shield size={17} aria-hidden="true" />
        <div>
          <strong>1. Rinforzi:</strong> All’inizio del turno ricevi armate (minimo 3, oppure 1 ogni
          3 quartieri posseduti + bonus Zone intere + eventuali Tris di Carte). Tocca i tuoi
          quartieri sulla mappa per schierarle.
        </div>
      </li>
      <li>
        <Swords size={17} aria-hidden="true" />
        <div>
          <strong>2. Attacco:</strong> Tocca un tuo quartiere con almeno 2 armate, poi tocca un
          quartiere nemico confinante (o collegato via ponte/mare). Attaccante e difensore lanciano
          fino a 3 dadi; in caso di parità vince la difesa.
        </div>
      </li>
      <li>
        <Award size={17} aria-hidden="true" />
        <div>
          <strong>3. Spostamento & Carta:</strong> Alla fine puoi fare 1 spostamento strategico tra
          due tuoi quartieri collegati. Se hai conquistato almeno un quartiere, peschi 1 Carta
          Territorio!
        </div>
      </li>
    </ol>
  </NativeModal>
);
