import React from 'react';
import { Skull, RotateCcw, LogOut } from 'lucide-react';

export default function GameOverScreen({ reason, onRestart, onQuit }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'radial-gradient(circle at center, rgba(45, 8, 14, 0.86), rgba(4, 2, 6, 0.96))',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div className="hud-panel-danger animate-fade-in" style={{ width: 480, maxWidth: '100%', padding: 36, borderRadius: 6, textAlign: 'center' }}>
        <Skull size={48} color="#ef4444" style={{ margin: '0 auto 14px' }} />
        <div className="font-mono-tech" style={{ fontSize: '0.78rem', letterSpacing: '0.24em', color: '#fca5a5' }}>
          CRITICAL SUIT FAILURE // SIGNAL LOST
        </div>
        <h1 className="font-display" style={{ fontSize: '2.2rem', fontWeight: 900, letterSpacing: '0.1em', color: '#ffffff', marginTop: 6 }}>
          SIGNAL TERMINATED
        </h1>
        <p style={{ marginTop: 12, marginBottom: 28, color: '#fecaca', fontSize: '1rem' }}>
          {reason || 'NEXUS-09 security forces neutralized the investigator.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="menu-btn menu-btn-primary" onClick={onRestart}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <RotateCcw size={16} /> REDEPLOY OPERATIVE
            </span>
          </button>
          <button className="menu-btn menu-btn-danger" onClick={onQuit}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LogOut size={16} /> RETURN TO MAIN MENU
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
