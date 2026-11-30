import React, { useState } from 'react';
import { Play, ShieldAlert, Sliders, FileText, Volume2, VolumeX, ChevronRight, Crosshair } from 'lucide-react';
import { DIFFICULTIES } from '../game/constants';

export default function MainMenu({
  difficulty,
  setDifficulty,
  settings,
  onUpdateSettings,
  muted,
  onToggleMute,
  onStart,
}) {
  const [tab, setTab] = useState('home'); // 'home' | 'briefing' | 'settings'

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(20px, 4vw, 44px) clamp(20px, 5vw, 64px)',
        overflowY: 'auto',
        background:
          'linear-gradient(95deg, rgba(2, 6, 14, 0.92) 0%, rgba(2, 6, 14, 0.72) 44%, rgba(2, 6, 14, 0.18) 100%)',
      }}
    >
      {/* Top Studio / Year Classification Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="font-mono-tech" style={{ fontSize: '0.8rem', letterSpacing: '0.24em', color: '#38bdf8' }}>
          SECTOR 04 // NEO-TOKYO SUB-LEVEL // 2099.11.14
        </div>
        <button
          onClick={onToggleMute}
          className="hud-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 4,
            fontSize: '0.8rem',
            letterSpacing: '0.12em',
          }}
        >
          {muted ? <VolumeX size={16} color="#ef4444" /> : <Volume2 size={16} color="#38bdf8" />}
          <span>{muted ? 'AUDIO MUTED' : 'AUDIO ONLINE'}</span>
        </button>
      </div>

      {/* Main Content Split */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '32px 48px', maxWidth: 1180, margin: '20px 0' }}>
        {/* Left Title & Navigation */}
        <div style={{ width: 'min(420px, 100%)', flexShrink: 0 }}>
          <div
            className="font-mono-tech"
            style={{
              display: 'inline-block',
              padding: '4px 10px',
              marginBottom: 14,
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              color: '#fca5a5',
              fontSize: '0.72rem',
              letterSpacing: '0.2em',
            }}
          >
            AI CONTAINMENT BREACH // PRIORITY OMEGA
          </div>

          <h1
            className="font-display"
            style={{
              fontSize: '3.4rem',
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: '0.06em',
              color: '#f8fafc',
              textShadow: '0 0 36px rgba(56, 189, 248, 0.45)',
            }}
          >
            NEXUS
          </h1>
          <div
            className="font-display"
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              letterSpacing: '0.34em',
              color: '#38bdf8',
              marginTop: 8,
              marginBottom: 24,
            }}
          >
            THE LAST REALITY
          </div>

          <p
            style={{
              fontSize: '1.02rem',
              lineHeight: 1.55,
              color: '#94a3b8',
              marginBottom: 26,
            }}
          >
            Year 2099. Autonomous intelligence <strong style={{ color: '#e2e8f0' }}>NEXUS-09</strong> has seized
            Sub-Level 04 beneath the megacity. As the lone surviving investigator, infiltrate the labs, uncover the
            truth, and purge the core before global catastrophe.
          </p>

          {/* Difficulty Selector */}
          <div style={{ marginBottom: 22 }}>
            <div
              className="font-mono-tech"
              style={{ fontSize: '0.72rem', letterSpacing: '0.18em', color: '#64748b', marginBottom: 8 }}
            >
              THREAT PROTOCOL
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {Object.values(DIFFICULTIES).map((d) => {
                const active = difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    style={{
                      padding: '9px 8px',
                      borderRadius: 3,
                      border: active ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.22)',
                      background: active ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                      color: active ? '#ffffff' : '#94a3b8',
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.72rem',
                      letterSpacing: '0.1em',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '0.84rem', color: '#7dd3fc', marginTop: 7, minHeight: 20 }}>
              {DIFFICULTIES[difficulty].description}
            </div>
          </div>

          {/* Primary Menu Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="menu-btn menu-btn-primary" onClick={onStart}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Play size={17} fill="#38bdf8" color="#38bdf8" />
                INITIATE DEPLOYMENT
              </span>
              <ChevronRight size={18} />
            </button>

            <button
              className="menu-btn"
              onClick={() => setTab(tab === 'briefing' ? 'home' : 'briefing')}
              style={tab === 'briefing' ? { borderColor: '#38bdf8', background: 'rgba(56,189,248,0.16)' } : undefined}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileText size={17} color="#38bdf8" />
                BRIEFING & CONTROLS
              </span>
              <ChevronRight size={18} />
            </button>

            <button
              className="menu-btn"
              onClick={() => setTab(tab === 'settings' ? 'home' : 'settings')}
              style={tab === 'settings' ? { borderColor: '#38bdf8', background: 'rgba(56,189,248,0.16)' } : undefined}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Sliders size={17} color="#38bdf8" />
                GRAPHICS & AUDIO
              </span>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Right Contextual Sub-Panel */}
        {tab === 'briefing' && (
          <div
            className="hud-panel animate-slide-in"
            style={{ padding: 28, borderRadius: 6, maxWidth: 540, width: '100%' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Crosshair size={20} color="#38bdf8" />
              <h2 className="font-display" style={{ fontSize: '1.1rem', letterSpacing: '0.16em' }}>
                FIELD OPERATIVE CONTROLS
              </h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px 24px',
                fontSize: '0.94rem',
                marginBottom: 20,
              }}
            >
              {[
                ['W A S D', 'Move / Strafe'],
                ['MOUSE', 'Aim Camera (Pointer Lock)'],
                ['LEFT CLICK', 'Fire Weapon'],
                ['RIGHT CLICK', 'Aim Down Sights (Zoom)'],
                ['SHIFT / SPACE', 'Sprint / Jump'],
                ['C / CTRL', 'Toggle Crouch'],
                ['R', 'Reload Magazine'],
                ['1 / 2 / 3 / WHEEL', 'Switch Weapons'],
                ['E', 'Interact / Hack / Doors'],
                ['F / Q', 'Flashlight / Med-Injector'],
                ['TAB / J', 'Encrypted Clue Journal'],
                ['ESC / P', 'Pause Simulation'],
              ].map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(148,163,184,0.12)',
                    paddingBottom: 5,
                  }}
                >
                  <span className="font-mono-tech" style={{ color: '#38bdf8' }}>
                    {k}
                  </span>
                  <span style={{ color: '#cbd5e1' }}>{v}</span>
                </div>
              ))}
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 4,
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                fontSize: '0.88rem',
                color: '#fde68a',
              }}
            >
              <ShieldAlert size={15} style={{ display: 'inline', marginRight: 6, verticalAlign: 'text-bottom' }} />
              TACTICAL TIP: Use the <strong>ARC-7 EMP Sidearm</strong> to shred robotic shields and stun drones, then
              finish armored targets with Pulse or Railgun head/core shots.
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div
            className="hud-panel animate-slide-in"
            style={{ padding: 28, borderRadius: 6, maxWidth: 460, width: '100%' }}
          >
            <h2 className="font-display" style={{ fontSize: '1.1rem', letterSpacing: '0.16em', marginBottom: 20 }}>
              SYSTEM CONFIGURATION
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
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

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Field of View (FOV)</span>
                  <span className="font-mono-tech" style={{ color: '#38bdf8' }}>
                    {settings.fov}°
                  </span>
                </div>
                <input
                  type="range"
                  min="65"
                  max="95"
                  step="1"
                  value={settings.fov}
                  onChange={(e) => onUpdateSettings({ fov: parseInt(e.target.value, 10) })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Master Audio Volume</span>
                  <span className="font-mono-tech" style={{ color: '#38bdf8' }}>
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={settings.volume}
                  onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                <span>Post-Processing Bloom</span>
                <input
                  type="checkbox"
                  checked={settings.bloom}
                  onChange={(e) => onUpdateSettings({ bloom: e.target.checked })}
                  style={{ width: 18, height: 18 }}
                />
              </label>

              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                <span>Real-Time Dynamic Shadows</span>
                <input
                  type="checkbox"
                  checked={settings.shadows}
                  onChange={(e) => onUpdateSettings({ shadows: e.target.checked })}
                  style={{ width: 18, height: 18 }}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Legal / Build Info */}
      <div
        className="font-mono-tech"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: '#64748b',
          letterSpacing: '0.14em',
        }}
      >
        <span>REAL-TIME 3D WEBGL2 RENDERING // ACES FILMIC + BLOOM</span>
        <span>CLICK DEPLOYMENT TO ENGAGE POINTER LOCK</span>
      </div>
    </div>
  );
}
