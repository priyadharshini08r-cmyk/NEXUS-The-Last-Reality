import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/GameEngine';
import { audioEngine } from './game/AudioEngine';
import MainMenu from './components/MainMenu';
import HUD from './components/HUD';
import TerminalPuzzleModal from './components/TerminalPuzzleModal';
import DatapadModal from './components/DatapadModal';
import PauseMenu from './components/PauseMenu';
import GameOverScreen from './components/GameOverScreen';
import VictoryScreen from './components/VictoryScreen';

export default function App() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const terminalResolveRef = useRef(null);

  const [screen, setScreen] = useState('menu'); // 'menu' | 'playing' | 'paused' | 'terminal' | 'datapad' | 'gameover' | 'victory'
  const [difficulty, setDifficulty] = useState('OPERATIVE');
  const [settings, setSettings] = useState({
    sensitivity: 0.0021,
    fov: 75,
    bloom: true,
    shadows: true,
    volume: 0.72,
  });
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState(null);
  const [clueToast, setClueToast] = useState(null);
  const [deathReason, setDeathReason] = useState('');
  const [victoryStats, setVictoryStats] = useState(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new GameEngine(mountRef.current, {
      onHudUpdate: (data) => setHud(data),
      onPause: () => setScreen('paused'),
      onOpenTerminal: (onSolvedCb) => {
        terminalResolveRef.current = onSolvedCb;
        setScreen('terminal');
      },
      onToggleDatapad: () => setScreen('datapad'),
      onGameOver: (reason) => {
        setDeathReason(reason);
        setScreen('gameover');
      },
      onVictory: (stats) => {
        setVictoryStats(stats);
        setScreen('victory');
      },
      onCluePickup: (clue) => {
        setClueToast(clue);
        setTimeout(() => {
          setClueToast((prev) => (prev?.id === clue.id ? null : prev));
        }, 5500);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleUpdateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      engineRef.current?.applySettings(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    audioEngine.init();
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    setClueToast(null);
    setScreen('playing');
    engineRef.current?.startNewGame(difficulty);
  }, [difficulty]);

  const handleResume = useCallback(() => {
    setScreen('playing');
    engineRef.current?.resumeGame();
  }, []);

  const handleQuit = useCallback(() => {
    setScreen('menu');
    setHud(null);
    engineRef.current?.quitToMenu();
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: '#020612' }}>
      {/* Live 3D WebGL Viewport */}
      <div ref={mountRef} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />

      {/* Subtle Atmospheric Scanline & Vignette Overlays */}
      <div className="vignette-overlay" style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
      <div className="crt-scanlines" style={{ position: 'fixed', inset: 0, zIndex: 11, opacity: 0.32 }} />

      {screen === 'menu' && (
        <MainMenu
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStart={handleStart}
        />
      )}

      {(screen === 'playing' || screen === 'terminal' || screen === 'datapad') && (
        <HUD hud={hud} clueToast={clueToast} />
      )}

      {screen === 'terminal' && (
        <TerminalPuzzleModal
          cluesFound={hud?.cluesFound || []}
          onSolved={() => {
            setScreen('playing');
            terminalResolveRef.current?.();
          }}
          onClose={() => {
            setScreen('playing');
            engineRef.current?.resumeGame();
          }}
        />
      )}

      {screen === 'datapad' && (
        <DatapadModal
          cluesFound={hud?.cluesFound || []}
          onClose={() => {
            setScreen('playing');
            engineRef.current?.resumeGame();
          }}
        />
      )}

      {screen === 'paused' && (
        <PauseMenu
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          muted={muted}
          onToggleMute={handleToggleMute}
          onResume={handleResume}
          onRestart={handleStart}
          onQuit={handleQuit}
        />
      )}

      {screen === 'gameover' && (
        <GameOverScreen reason={deathReason} onRestart={handleStart} onQuit={handleQuit} />
      )}

      {screen === 'victory' && (
        <VictoryScreen stats={victoryStats} onRestart={handleStart} onQuit={handleQuit} />
      )}
    </div>
  );
}
