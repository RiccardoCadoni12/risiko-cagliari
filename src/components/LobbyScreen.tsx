import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  HelpCircle,
  MessageCircle,
  Moon,
  Play,
  Share2,
  Smartphone,
  Sun,
  Trash2,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AppTheme } from '../App';
import {
  COLOR_BY_ID,
  MAX_PLAYERS,
  PLAYER_COLORS,
  type GameMode,
  type PlayerColorId,
} from '../game/types';
import {
  getSavedPlayerName,
  type RoomManager,
  type SessionSnapshot,
} from '../net/p2pRoom';
import { CagliariSunsetBackdrop, RisikoCagliariCrest } from './CagliariIcons';
import { ChatDrawer } from './ChatDrawer';

interface LobbyScreenProps {
  snapshot: SessionSnapshot;
  manager: RoomManager;
  initialRoomCode: string;
  onOpenRules: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  snapshot,
  manager,
  initialRoomCode,
  onOpenRules,
  theme,
  onToggleTheme,
}) => {
  const [name, setName] = useState(() => getSavedPlayerName() || '');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [activeTab, setActiveTab] = useState<'create' | 'join' | 'local'>(
    initialRoomCode ? 'join' : 'create',
  );
  const [selectedMode, setSelectedMode] = useState<GameMode>('missions');
  const [localHumans, setLocalHumans] = useState(1);
  const [localBots, setLocalBots] = useState(3);
  const [copied, setCopied] = useState(false);
  const [lobbyChatOpen, setLobbyChatOpen] = useState(false);
  const [lastReadLobbyChatId, setLastReadLobbyChatId] = useState(0);

  const room = snapshot.room;
  const isHost = snapshot.kind === 'online-host';
  const lobbyChat = room?.chat ?? [];
  const latestLobbyChatId = lobbyChat.length > 0 ? lobbyChat[lobbyChat.length - 1].id : 0;

  useEffect(() => {
    if (lobbyChatOpen && latestLobbyChatId > lastReadLobbyChatId) {
      setLastReadLobbyChatId(latestLobbyChatId);
    }
  }, [lobbyChatOpen, latestLobbyChatId, lastReadLobbyChatId]);

  const lobbyUnreadCount = lobbyChatOpen
    ? 0
    : lobbyChat.filter((m) => m.id > lastReadLobbyChatId && m.playerId !== snapshot.myPlayerId)
        .length;

  const shareUrl = useMemo(() => {
    if (!room) return '';
    return `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`;
  }, [room]);

  const handleCopyInvite = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback: nothing
    }
  };

  const handleNativeShare = async () => {
    if (!room || !shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Risiko Cagliari — Unisciti alla partita!',
          text: `Entra nella mia stanza Risiko Cagliari! Codice: ${room.roomCode}`,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled
      }
    }
    handleCopyInvite();
  };

  // === ACTIVE ONLINE LOBBY VIEW ===
  if (room && room.status === 'lobby') {
    const me = room.lobbyPlayers.find((p) => p.id === snapshot.myPlayerId);
    return (
      <main className="lobby-shell">
        <CagliariSunsetBackdrop />
        <div className="lobby-card">
          <header className="lobby-topbar">
            <div className="brand-inline">
              <RisikoCagliariCrest size={30} />
              <span>Risiko Cagliari</span>
            </div>
            <div className="lobby-topbar-right">
              <button
                type="button"
                className="theme-pill-btn"
                onClick={onToggleTheme}
                aria-label={theme === 'night' ? 'Passa al tema Giorno' : 'Passa al tema Notte sul Golfo'}
                title={theme === 'night' ? 'Tema: Notte sul Golfo' : 'Tema: Giorno'}
              >
                {theme === 'night' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className={`lobby-chat-btn ${lobbyChatOpen ? 'active' : ''}`}
                onClick={() => setLobbyChatOpen((v) => !v)}
                aria-expanded={lobbyChatOpen}
                aria-label="Apri tendina chat della stanza"
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>Chat</span>
                {lobbyUnreadCount > 0 && (
                  <span className="lobby-chat-badge">{lobbyUnreadCount}</span>
                )}
              </button>
              <span
                className={`conn-pill conn-${snapshot.status}`}
                aria-live="polite"
              >
                {snapshot.status === 'connected' ? (
                  <Wifi size={14} aria-hidden="true" />
                ) : (
                  <WifiOff size={14} aria-hidden="true" />
                )}
                {snapshot.status === 'connected'
                  ? 'Online'
                  : snapshot.status === 'connecting'
                    ? 'Connessione...'
                    : snapshot.status === 'reconnecting'
                      ? 'Riconnessione...'
                      : 'Errore'}
              </span>
            </div>
          </header>

          <ChatDrawer
            open={lobbyChatOpen}
            messages={lobbyChat}
            myPlayerId={snapshot.myPlayerId}
            onSend={(text) => manager.sendChatMessage(text)}
            onClose={() => setLobbyChatOpen(false)}
            variant="lobby"
          />

          <section className="room-code-hero" aria-label="Codice invito stanza">
            <span className="eyebrow-label">Codice Stanza Online</span>
            <div className="room-code-display">{room.roomCode}</div>
            <p className="room-code-sub">
              Invia il link ai tuoi amici su WhatsApp: si collegheranno dal loro cellulare in un
              tocco!
            </p>
            <div className="invite-actions">
              <button type="button" className="btn-primary" onClick={handleNativeShare}>
                <Share2 size={17} aria-hidden="true" />
                Condividi Invito
              </button>
              <button type="button" className="btn-secondary" onClick={handleCopyInvite}>
                {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                {copied ? 'Link Copiato!' : 'Copia Link'}
              </button>
            </div>
          </section>

          {snapshot.error && (
            <div className="alert-banner" role="alert">
              <span>{snapshot.error}</span>
              <button type="button" onClick={() => manager.clearError()} aria-label="Chiudi avviso">
                ×
              </button>
            </div>
          )}

          {/* Color picker for current user — colors chosen by other players are locked */}
          {me && (
            <section className="color-picker-block">
              <span className="field-label">Il tuo colore armate (esclusivo)</span>
              <div className="color-swatches">
                {PLAYER_COLORS.map((c) => {
                  const isMine = me.color === c.id;
                  const takenBy = room.lobbyPlayers.find(
                    (p) => p.color === c.id && p.id !== me.id,
                  );
                  const isTaken = Boolean(takenBy);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isTaken}
                      className={`color-swatch-btn ${isMine ? 'selected' : ''} ${isTaken ? 'is-taken' : ''}`}
                      style={{ '--swatch': c.fill } as React.CSSProperties}
                      onClick={() => {
                        if (!isTaken) manager.selectColor(c.id as PlayerColorId);
                      }}
                      aria-label={
                        isTaken && takenBy
                          ? `${c.name} già scelto da ${takenBy.name}`
                          : `Scegli colore ${c.name}`
                      }
                      aria-pressed={isMine}
                      title={
                        isTaken && takenBy
                          ? `Già scelto da ${takenBy.name}`
                          : `Scegli ${c.name}`
                      }
                    >
                      <span className="swatch-top-row">
                        <span className="swatch-dot" />
                        <span>{c.name.split(' ')[0]}</span>
                        {isMine && <Check size={13} className="swatch-check" aria-hidden="true" />}
                      </span>
                      {isTaken && takenBy && (
                        <span className="swatch-taken-tag">🔒 {takenBy.name}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Players in room */}
          <section className="players-block">
            <div className="players-header">
              <h2 className="section-heading">
                <Users size={17} aria-hidden="true" /> Giocatori ({room.lobbyPlayers.length}/{MAX_PLAYERS})
              </h2>
              {isHost && room.lobbyPlayers.length < MAX_PLAYERS && (
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => manager.addBot()}
                >
                  <Bot size={15} aria-hidden="true" /> + Aggiungi Bot
                </button>
              )}
            </div>

            <ul className="lobby-players-list" role="list">
              {room.lobbyPlayers.map((p) => {
                const col = COLOR_BY_ID[p.color];
                return (
                  <li key={p.id} className="lobby-player-item">
                    <span
                      className="player-avatar"
                      style={{ background: col.fill }}
                      aria-hidden="true"
                    >
                      {p.isBot ? <Bot size={16} /> : p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="lobby-player-meta">
                      <strong>
                        {p.name}
                        {p.id === snapshot.myPlayerId ? ' (Tu)' : ''}
                      </strong>
                      <span>
                        {col.name} · {p.isHost ? 'Host' : p.isBot ? 'IA Bot' : p.connected ? 'Connesso' : 'Offline'}
                      </span>
                    </div>
                    {isHost && !p.isHost && (
                      <button
                        type="button"
                        className="icon-remove-btn"
                        onClick={() => manager.removePlayer(p.id)}
                        aria-label={`Rimuovi ${p.name}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}

              {room.lobbyPlayers.length < MAX_PLAYERS && (
                <li className="lobby-player-item empty-slot">
                  <span className="player-avatar empty-avatar" aria-hidden="true">
                    <UserPlus size={16} />
                  </span>
                  <div className="lobby-player-meta">
                    <strong>
                      {MAX_PLAYERS - room.lobbyPlayers.length === 1
                        ? '1 posto libero'
                        : `${MAX_PLAYERS - room.lobbyPlayers.length} posti liberi (fino a ${MAX_PLAYERS} giocatori)`}
                    </strong>
                    <span>Apri il link da un altro cellulare, tablet o PC — oppure aggiungi un Bot</span>
                  </div>
                </li>
              )}
            </ul>
          </section>

          {/* Game mode toggle (Host only) */}
          <section className="mode-block">
            <span className="field-label">Modalità Vittoria</span>
            <div className="mode-pills">
              <button
                type="button"
                className={`mode-pill ${room.mode === 'missions' ? 'active' : ''}`}
                disabled={!isHost}
                onClick={() => manager.setGameMode('missions')}
              >
                Obiettivi Segreti
              </button>
              <button
                type="button"
                className={`mode-pill ${room.mode === 'domination' ? 'active' : ''}`}
                disabled={!isHost}
                onClick={() => manager.setGameMode('domination')}
              >
                Dominio Totale
              </button>
            </div>
          </section>

          <footer className="lobby-footer-actions">
            {isHost ? (
              <button
                type="button"
                className="btn-primary full-width btn-lg"
                disabled={room.lobbyPlayers.length < 2}
                onClick={() => manager.startGame()}
              >
                <Play size={18} aria-hidden="true" />
                {room.lobbyPlayers.length < 2
                  ? 'Attendi almeno 1 altro giocatore (o aggiungi un Bot)'
                  : `Inizia Partita (${room.lobbyPlayers.length} giocatori)`}
              </button>
            ) : (
              <div className="waiting-host-note">
                In attesa che l’host avvii la battaglia per Cagliari...
              </div>
            )}

            <button
              type="button"
              className="btn-link"
              onClick={() => manager.leaveRoom()}
            >
              Esci dalla stanza
            </button>
          </footer>
        </div>
      </main>
    );
  }

  // === HOME / LANDING SCREEN ===
  return (
    <main className="lobby-shell">
      <CagliariSunsetBackdrop />
      <div className="lobby-card home-card">
        <div className="home-top-utility">
          <span className="home-edition-tag">EDIZIONE CASTEDDU · 2–6 GIOCATORI</span>
          <button
            type="button"
            className="theme-pill-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'night' ? 'Passa al tema Giorno' : 'Passa al tema Notte sul Golfo'}
          >
            {theme === 'night' ? (
              <>
                <Sun size={13} aria-hidden="true" /> Giorno
              </>
            ) : (
              <>
                <Moon size={13} aria-hidden="true" /> Notte
              </>
            )}
          </button>
        </div>

        <header className="home-hero">
          <div className="crest-mark crest-heraldic" aria-hidden="true">
            <RisikoCagliariCrest size={78} />
          </div>
          <h1 className="home-title">Risiko Cagliari</h1>
          <p className="home-subtitle">
            <strong>42 territori</strong> (come il Risiko classico) divisi in{' '}
            <strong>7 Continenti</strong>: Cagliari, Quartu, Sestu, Quartucciu, Capoterra e la
            Costa Sud-Est fino a Geremeas e Villasimius.
          </p>
        </header>

        {snapshot.error && (
          <div className="alert-banner" role="alert">
            <span>{snapshot.error}</span>
            <button type="button" onClick={() => manager.clearError()} aria-label="Chiudi avviso">
              ×
            </button>
          </div>
        )}

        <div className="field-group">
          <label htmlFor="player-name-input" className="field-label">
            Il tuo nome comandante
          </label>
          <input
            id="player-name-input"
            type="text"
            className="text-input"
            placeholder="Es. Efisio, Eleonora, Gigi..."
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="nickname"
          />
        </div>

        <nav className="segmented-tabs" aria-label="Modalità di gioco">
          <button
            type="button"
            className={`seg-tab ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            <Smartphone size={16} aria-hidden="true" />
            Crea Online
          </button>
          <button
            type="button"
            className={`seg-tab ${activeTab === 'join' ? 'active' : ''}`}
            onClick={() => setActiveTab('join')}
          >
            <Users size={16} aria-hidden="true" />
            Entra
          </button>
          <button
            type="button"
            className={`seg-tab ${activeTab === 'local' ? 'active' : ''}`}
            onClick={() => setActiveTab('local')}
          >
            <Bot size={16} aria-hidden="true" />
            Locale / Bot
          </button>
        </nav>

        {activeTab === 'create' && (
          <section className="tab-panel">
            <div className="mode-pills">
              <button
                type="button"
                className={`mode-pill ${selectedMode === 'missions' ? 'active' : ''}`}
                onClick={() => setSelectedMode('missions')}
              >
                Obiettivi Segreti
              </button>
              <button
                type="button"
                className={`mode-pill ${selectedMode === 'domination' ? 'active' : ''}`}
                onClick={() => setSelectedMode('domination')}
              >
                Dominio Totale
              </button>
            </div>
            <p className="panel-note">
              Crea una stanza gratuita con codice a 4 lettere e invita fino a 5 amici (da 2 a 6
              giocatori) da smartphone, tablet o PC tramite link WhatsApp.
            </p>
            <button
              type="button"
              className="btn-primary full-width btn-lg"
              disabled={snapshot.status === 'connecting'}
              onClick={() => manager.hostOnlineRoom(name || 'Giocatore 1', selectedMode)}
            >
              <Play size={18} aria-hidden="true" />
              {snapshot.status === 'connecting'
                ? 'Creazione stanza...'
                : 'Crea Stanza (2–6 Giocatori)'}
            </button>
          </section>
        )}

        {activeTab === 'join' && (
          <form
            className="tab-panel"
            onSubmit={(e) => {
              e.preventDefault();
              if (snapshot.status !== 'connecting' && joinCode.trim().length >= 4) {
                manager.joinOnlineRoom(joinCode, name || 'Giocatore');
              }
            }}
          >
            <div className="field-group">
              <label htmlFor="room-code-input" className="field-label">
                Codice stanza (4 caratteri)
              </label>
              <input
                id="room-code-input"
                type="text"
                className="text-input code-input"
                placeholder="ES. CA7K"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>
            <button
              type="submit"
              className="btn-primary full-width btn-lg"
              disabled={snapshot.status === 'connecting' || joinCode.trim().length < 4}
            >
              <Users size={18} aria-hidden="true" />
              {snapshot.status === 'connecting' ? 'Connessione alla stanza...' : 'Entra nella Stanza'}
            </button>
          </form>
        )}

        {activeTab === 'local' && (
          <section className="tab-panel">
            <div className="mode-pills" role="group" aria-label="Modalità di vittoria">
              <button
                type="button"
                className={`mode-pill ${selectedMode === 'missions' ? 'active' : ''}`}
                aria-pressed={selectedMode === 'missions'}
                onClick={() => setSelectedMode('missions')}
              >
                Obiettivi Segreti
              </button>
              <button
                type="button"
                className={`mode-pill ${selectedMode === 'domination' ? 'active' : ''}`}
                aria-pressed={selectedMode === 'domination'}
                onClick={() => setSelectedMode('domination')}
              >
                Dominio Totale
              </button>
            </div>
            <div className="local-pickers">
              <div className="picker-row">
                <span>Giocatori umani (stesso dispositivo)</span>
                <div className="stepper stepper-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`step-btn ${localHumans === n ? 'active' : ''}`}
                      aria-pressed={localHumans === n}
                      onClick={() => {
                        setLocalHumans(n);
                        setLocalBots((b) => {
                          const maxB = MAX_PLAYERS - n;
                          const minB = n === 1 ? 1 : 0;
                          return Math.max(minB, Math.min(b, maxB));
                        });
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="picker-row">
                <span>Avversari Bot IA</span>
                <div className="stepper stepper-6">
                  {[0, 1, 2, 3, 4, 5].map((b) => {
                    const disabled = localHumans + b > MAX_PLAYERS || localHumans + b < 2;
                    return (
                      <button
                        key={b}
                        type="button"
                        disabled={disabled}
                        className={`step-btn ${localBots === b ? 'active' : ''}`}
                        aria-pressed={localBots === b}
                        onClick={() => setLocalBots(b)}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-primary full-width btn-lg"
              disabled={localHumans + localBots < 2}
              onClick={() =>
                manager.startLocalLobby(name || 'Comandante', localHumans, localBots, selectedMode)
              }
            >
              <Play size={18} aria-hidden="true" />
              Avvia Partita ({localHumans + localBots} giocatori)
            </button>
          </section>
        )}

        <footer className="home-footer">
          <button type="button" className="btn-link" onClick={onOpenRules}>
            <HelpCircle size={16} aria-hidden="true" />
            Regole rapide & Zone di Cagliari
          </button>
        </footer>
      </div>
    </main>
  );
};
