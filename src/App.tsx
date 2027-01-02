import React, { useEffect, useMemo, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { LobbyScreen } from './components/LobbyScreen';
import { RulesModal } from './components/Modals';
import { RoomManager, type SessionSnapshot } from './net/p2pRoom';

export type AppTheme = 'night' | 'day';

const THEME_STORAGE_KEY = 'risiko_cagliari_theme';

function loadInitialTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'night') return saved;
  } catch {
    // ignore
  }
  return 'night';
}

export const App: React.FC = () => {
  const manager = useMemo(() => new RoomManager(), []);
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() => manager.getSnapshot());
  const [rulesOpen, setRulesOpen] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(() => loadInitialTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'night' ? 'day' : 'night'));

  const initialRoomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }, []);

  useEffect(() => {
    const unsub = manager.subscribe(setSnapshot);
    manager.tryRestoreOnReload();
    return () => {
      unsub();
      manager.dispose();
    };
  }, [manager]);

  const activeGame = snapshot.room?.status === 'playing' ? snapshot.room.game : null;

  return (
    <>
      {activeGame ? (
        <GameBoard
          snapshot={snapshot}
          game={activeGame}
          manager={manager}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <LobbyScreen
          snapshot={snapshot}
          manager={manager}
          initialRoomCode={initialRoomCode}
          onOpenRules={() => setRulesOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
};

export default App;
