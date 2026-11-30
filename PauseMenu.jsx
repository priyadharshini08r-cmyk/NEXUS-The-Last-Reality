import React from 'react';
import { Play, RotateCcw, LogOut, Volume2, VolumeX } from 'lucide-react';

export default function PauseMenu({
  settings,
  onUpdateSettings,
  muted,
  onToggleMute,
  onResume,
  onRestart,
  onQuit,
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(2, 6, 14, 0.8)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div className="hud-panel animate-fade-in" style={{ width: 440, maxWidth: '100%', padding: 32, borderRadius: 6 }}>
        <div className="font-mono-tech" style={{ fontSize: '0.74rem', letterSpacing: '0.2em', color: '#38bdf8' }}>
          SIMULATION SUSPENDED
        </div>
        <h2 className="font-display" style={{ fontSize: '1.7rem', letterSpacing: '0.12em', marginTop: 4, marginBottom: 22 }}>
          MISSION PAUSED
        </h2>

        {/* Quick Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24, padding: 14, background: 'rgba(15,23,42,0.65)', borderRadius: 4 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 4 }}>
              <span>Mouse Sensitivity</span>
              <span className="font-mono-tech" style={{ color: '#38bdf8' }}>
                {(settings.sensitivity * 1000).toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min="0.0008"
              max="0.005"
              step="0.0001"
              value={settings.sensitivity}
              onChange={(e) => onUpdateSettings({ sensitivity: parseFloat(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem' }}>Audio Output</span>
            <button
              onClick={onToggleMute}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 4,
                border: '1px solid rgba(56,189,248,0.35)',
                fontSize: '0.78rem',
              }}
            >
              {muted ? <VolumeX size={14} color="#ef4444" /> : <Volume2 size={14} color="#38bdf8" />}
              {muted ? 'MUTED' : 'ACTIVE'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="menu-btn menu-btn-primary" onClick={onResume}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Play size={16} /> RESUME MISSION
            </span>
          </button>
          <button className="menu-btn" onClick={onRestart}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <RotateCcw size={16} /> RESTART DEPLOYMENT
            </span>
          </button>
          <button className="menu-btn menu-btn-danger" onClick={onQuit}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LogOut size={16} /> ABORT TO MAIN MENU
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
