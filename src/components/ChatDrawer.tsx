import React, { useEffect, useRef, useState } from 'react';
import { ChevronUp, MessageCircle, Send, X } from 'lucide-react';
import { COLOR_BY_ID, type ChatMessage } from '../game/types';

interface ChatDrawerProps {
  open: boolean;
  messages: ChatMessage[];
  myPlayerId: string;
  onSend: (text: string) => void;
  onClose: () => void;
  variant?: 'board' | 'lobby';
}

const QUICK_REPLIES = [
  '🤝 Tregua?',
  '⚔️ Attacco!',
  '😱 Nooo!',
  '😂 Grande!',
  '🔥 Forza Casteddu!',
  '🛡️ Difendo!',
];

function formatTime(ts: number): string {
  try {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  open,
  messages,
  myPlayerId,
  onSend,
  onClose,
  variant = 'board',
}) => {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to latest message when opened or when new messages arrive
  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [open, messages.length]);

  // Close with Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    onSend(clean);
    setDraft('');
  };

  return (
    <section
      className={`chat-tendina chat-tendina-${variant}`}
      role="region"
      aria-label="Chat di partita"
    >
      <div className="chat-tendina-header">
        <span className="chat-tendina-title">
          <MessageCircle size={15} aria-hidden="true" />
          Chat Stanza
          {messages.length > 0 && <span className="chat-count-pill">{messages.length}</span>}
        </span>
        <button
          type="button"
          className="chat-close-btn"
          onClick={onClose}
          aria-label="Chiudi tendina chat"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div ref={listRef} className="chat-messages-list" aria-live="polite">
        {messages.length === 0 ? (
          <p className="chat-empty-msg">
            Nessun messaggio ancora. Scrivi agli altri giocatori o usa una risposta rapida qui sotto!
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.playerId === myPlayerId;
            const col = COLOR_BY_ID[m.playerColor] ?? COLOR_BY_ID.blu;
            return (
              <div key={m.id} className={`chat-msg-row ${isMine ? 'is-mine' : 'is-other'}`}>
                <div
                  className="chat-bubble"
                  style={
                    isMine
                      ? { background: col.dark, color: '#ffffff' }
                      : { borderLeft: `3.5px solid ${col.fill}` }
                  }
                >
                  <div className="chat-bubble-meta">
                    <span
                      className="chat-author-dot"
                      style={{ background: col.fill }}
                      aria-hidden="true"
                    />
                    <strong className="chat-author-name">{isMine ? 'Tu' : m.playerName}</strong>
                    <span className="chat-msg-time">{formatTime(m.timestamp)}</span>
                  </div>
                  <p className="chat-bubble-text">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* One-tap quick replies for fast mobile play */}
      <div className="chat-quick-row" aria-label="Risposte rapide">
        {QUICK_REPLIES.map((qr) => (
          <button
            key={qr}
            type="button"
            className="chat-quick-chip"
            onClick={() => onSend(qr)}
          >
            {qr}
          </button>
        ))}
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-input"
          placeholder="Scrivi in chat..."
          maxLength={160}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Messaggio chat"
        />
        <button
          type="submit"
          className="chat-send-btn"
          disabled={!draft.trim()}
          aria-label="Invia messaggio"
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </form>

      <button
        type="button"
        className="chat-pull-handle"
        onClick={onClose}
        aria-label="Richiudi tendina chat"
      >
        <ChevronUp size={15} aria-hidden="true" />
        <span>Chiudi tendina</span>
      </button>
    </section>
  );
};
