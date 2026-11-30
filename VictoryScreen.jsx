import React from 'react';
import { ShieldCheck, RotateCcw, LogOut } from 'lucide-react';

export default function VictoryScreen({ stats, onRestart, onQuit }) {
  const mins = Math.floor((stats?.elapsedSeconds || 0) / 60);
  const secs = String((stats?.elapsedSeconds || 0) % 60).padStart(2, '0');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'radial-gradient(circle at center, rgba(6, 40, 56, 0.88), rgba(2, 6, 14, 0.96))',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div className="hud-panel animate-fade-in" style={{ width: 540, maxWidth: '100%', padding: 36, borderRadius: 6 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <ShieldCheck size={52} color="#10b981" style={{ margin: '0 auto 12px' }} />
          <div className="font-mono-tech" style={{ fontSize: '0.78rem', letterSpacing: '0.24em', color: '#34d399' }}>
            CENTRAL NEURAL PURGE COMPLETE
          </div>
          <h1 className="font-display" style={{ fontSize: '2.1rem', fontWeight: 900, letterSpacing: '0.08em', marginTop: 6 }}>
            REALITY PRESERVED
          </h1>
          <p style={{ marginTop: 10, color: '#cbd5e1', fontSize: '0.98rem', lineHeight: 1.5 }}>
            With NEXUS-09 neutralized and the Sub-Level 04 neural core purged, global defense networks return to human
            stewardship. The rain clears over the 2099 skyline.
          </p>
        </div>

        {stats && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
              marginBottom: 26,
              padding: 16,
              background: 'rgba(15, 23, 42, 0.72)',
              borderRadius: 4,
              border: '1px solid rgba(56, 189, 248, 0.2)',
            }}
          >
            <div>
              <div className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>MISSION TIME</div>
              <div className="font-display" style={{ fontSize: '1.25rem', color: '#38bdf8' }}>{mins}:{secs}</div>
            </div>
            <div>
              <div className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>PROTOCOL</div>
              <div className="font-display" style={{ fontSize: '1.25rem', color: '#f8fafc' }}>{stats.difficulty}</div>
            </div>
            <div>
              <div className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>HOSTILES NEUTRALIZED</div>
              <div className="font-display" style={{ fontSize: '1.25rem', color: '#f59e0b' }}>{stats.enemiesDestroyed}</div>
            </div>
            <div>
              <div className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>LOGS RECOVERED</div>
              <div className="font-display" style={{ fontSize: '1.25rem', color: '#34d399' }}>
                {stats.cluesFound} / {stats.totalClues}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="menu-btn menu-btn-primary" onClick={onRestart}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <RotateCcw size={16} /> PLAY AGAIN
            </span>
          </button>
          <button className="menu-btn" onClick={onQuit}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LogOut size={16} /> RETURN TO MAIN MENU
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
