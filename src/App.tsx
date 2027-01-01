import React, { useEffect, useMemo, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { LobbyScreen } from './components/LobbyScreen';
import { RulesModal } from './components/Modals';
import { RoomManager, type SessionSnapshot } from './net/p2pRoom';

export const App: React.FC = () => {
  const manager = useMemo(() => new RoomManager(), []);
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() => manager.getSnapshot());
  const [rulesOpen, setRulesOpen] = useState(false);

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
        <GameBoard snapshot={snapshot} game={activeGame} manager={manager} />
      ) : (
        <LobbyScreen
          snapshot={snapshot}
          manager={manager}
          initialRoomCode={initialRoomCode}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
};

export default App;
