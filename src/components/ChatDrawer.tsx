import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, MessageCircle, Send, X } from 'lucide-react';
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
  const quickRowRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startScrollLeft: number;
  }>({ active: false, moved: false, startX: 0, startScrollLeft: 0 });

  const updateQuickScrollState = useCallback(() => {
    const el = quickRowRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  // Auto-scroll to latest message when opened or when new messages arrive
  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [open, messages.length]);

  // Enable horizontal mouse-wheel scrolling on the quick-reply bar & keep scroll indicators synced
  useEffect(() => {
    if (!open) return;
    const el = quickRowRef.current;
    if (!el) return;

    updateQuickScrollState();

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta !== 0) {
        e.preventDefault();
        e.stopPropagation();
        el.scrollLeft += delta;
        updateQuickScrollState();
      }
    };

    const onResize = () => updateQuickScrollState();
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', updateQuickScrollState, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', updateQuickScrollState);
      window.removeEventListener('resize', onResize);
    };
  }, [open, updateQuickScrollState]);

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

  const scrollQuickBy = (delta: number) => {
    const el = quickRowRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleQuickMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = quickRowRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
  };

  const handleQuickMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = quickRowRef.current;
    if (!drag.active || !el) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 5) {
      drag.moved = true;
    }
    if (drag.moved) {
      e.preventDefault();
      el.scrollLeft = drag.startScrollLeft - dx;
      updateQuickScrollState();
    }
  };

  const handleQuickMouseEnd = () => {
    dragStateRef.current.active = false;
  };

  return (
    <section
      className={`chat-tendina chat-tendina-${variant}`}
      role="region"
      aria-label="Chat di partita"
      onWheel={(e) => e.stopPropagation()}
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

      {/* Quick replies: swipeable on touch, mouse-wheel/drag + clickable arrows on PC, never squished */}
      <div className="chat-quick-bar" aria-label="Risposte rapide">
        <button
          type="button"
          className="chat-quick-scroll-btn"
          onClick={() => scrollQuickBy(-150)}
          disabled={!canScrollLeft}
          aria-label="Scorri risposte rapide a sinistra"
          title="Scorri a sinistra"
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>
        <div
          ref={quickRowRef}
          className="chat-quick-row"
          onMouseDown={handleQuickMouseDown}
          onMouseMove={handleQuickMouseMove}
          onMouseUp={handleQuickMouseEnd}
          onMouseLeave={handleQuickMouseEnd}
        >
          {QUICK_REPLIES.map((qr) => (
            <button
              key={qr}
              type="button"
              className="chat-quick-chip"
              onClick={() => {
                if (dragStateRef.current.moved) {
                  dragStateRef.current.moved = false;
                  return;
                }
                onSend(qr);
              }}
            >
              {qr}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="chat-quick-scroll-btn"
          onClick={() => scrollQuickBy(150)}
          disabled={!canScrollRight}
          aria-label="Scorri risposte rapide a destra"
          title="Scorri a destra"
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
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
