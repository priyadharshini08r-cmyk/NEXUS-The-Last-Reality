import React from 'react';
import { Flashlight, Heart, Zap, BookOpen, Shield, AlertTriangle, Crosshair } from 'lucide-react';
import { WEAPONS } from '../game/constants';

export default function HUD({ hud, clueToast }) {
  if (!hud) return null;

  const healthPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const lowHealth = hud.health <= 30;

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 20 }}>
      {/* Damage Flash Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transition: 'opacity 0.14s ease',
          opacity: hud.damageFlash ? 0.72 : lowHealth ? 0.28 : 0,
          background: 'radial-gradient(circle at center, transparent 45%, rgba(220, 38, 38, 0.85) 100%)',
        }}
      />

      {/* Top Left: Objective & Clue Counter */}
      <div style={{ position: 'absolute', top: 18, left: 20, maxWidth: 'min(360px, 44vw)' }}>
        <div className="hud-panel" style={{ padding: '12px 16px', borderRadius: 4 }}>
          <div
            className="font-mono-tech"
            style={{ fontSize: '0.7rem', letterSpacing: '0.18em', color: '#38bdf8', marginBottom: 4 }}
          >
            ACTIVE DIRECTIVE
          </div>
          <div className="font-display" style={{ fontSize: '0.92rem', color: '#f8fafc', marginBottom: 4 }}>
            {hud.objectiveTitle}
          </div>
          <div style={{ fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.35 }}>{hud.objectiveDetail}</div>
        </div>

        <div
          className="hud-panel"
          style={{
            marginTop: 8,
            padding: '7px 12px',
            borderRadius: 4,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.8rem',
          }}
        >
          <BookOpen size={14} color="#38bdf8" />
          <span className="font-mono-tech">
            LOGS: {hud.cluesFound.length}/5 <span style={{ color: '#64748b' }}>[TAB]</span>
          </span>
        </div>
      </div>

      {/* Top Center: Boss Health & Shield Bar */}
      {hud.boss && (
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 480,
          }}
        >
          <div className="hud-panel-danger" style={{ padding: '10px 16px', borderRadius: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="font-display" style={{ fontSize: '0.85rem', letterSpacing: '0.14em', color: '#fca5a5' }}>
                {hud.boss.name}
              </span>
              <span className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#ef4444' }}>
                PHASE 0{hud.boss.phase}
              </span>
            </div>

            {hud.boss.shield > 0 && (
              <div
                style={{
                  height: 6,
                  background: 'rgba(15, 23, 42, 0.9)',
                  borderRadius: 2,
                  overflow: 'hidden',
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    width: `${(hud.boss.shield / hud.boss.maxShield) * 100}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #0ea5e9, #7dd3fc)',
                    transition: 'width 0.1s ease',
                  }}
                />
              </div>
            )}

            <div style={{ height: 10, background: 'rgba(15, 23, 42, 0.9)', borderRadius: 2, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #b91c1c, #ef4444, #f97316)',
                  transition: 'width 0.1s ease',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top Right: Controls Quick Hint & Weapon Loadout */}
      <div style={{ position: 'absolute', top: 18, right: 20, textAlign: 'right', maxWidth: '46vw' }}>
        <div
          className="hud-panel font-mono-tech"
          style={{ padding: '5px 10px', borderRadius: 4, fontSize: '0.7rem', color: '#94a3b8', marginBottom: 8, display: 'inline-block' }}
        >
          [ESC] PAUSE | [F] LIGHT | [C] CROUCH | [Q] MED
        </div>
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          {WEAPONS.map((w, idx) => {
            const unlocked = hud.unlockedWeapons[w.id];
            const active = hud.weaponId === w.id;
            return (
              <div
                key={w.id}
                className="hud-panel font-mono-tech"
                style={{
                  padding: '5px 10px',
                  borderRadius: 3,
                  fontSize: '0.72rem',
                  opacity: unlocked ? 1 : 0.3,
                  borderColor: active ? '#38bdf8' : 'rgba(56, 189, 248, 0.2)',
                  background: active ? 'rgba(56, 189, 248, 0.22)' : undefined,
                  color: active ? '#ffffff' : '#94a3b8',
                }}
              >
                [{idx + 1}] {w.shortName}
              </div>
            );
          })}
        </div>
      </div>

      {/* Clue Discovery Toast */}
      {clueToast && (
        <div
          className="hud-panel animate-slide-in"
          style={{
            position: 'absolute',
            top: 108,
            right: 26,
            width: 340,
            padding: '12px 16px',
            borderRadius: 4,
            borderLeft: '3px solid #38bdf8',
          }}
        >
          <div className="font-mono-tech" style={{ fontSize: '0.7rem', color: '#38bdf8', letterSpacing: '0.16em' }}>
            DATAPAD DECRYPTED // {clueToast.code}
          </div>
          <div className="font-display" style={{ fontSize: '0.88rem', marginTop: 4 }}>
            {clueToast.title}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: 4 }}>{clueToast.summary}</div>
        </div>
      )}

      {/* Center Reticle & Hitmarker */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Crosshair ticks */}
        <div style={{ position: 'relative', width: 22, height: 22 }}>
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: 3,
              height: 3,
              borderRadius: '50%',
              background: '#7dd3fc',
              transform: 'translate(-50%, -50%)',
            }}
          />
          <div style={{ position: 'absolute', top: 0, left: '50%', width: 1.5, height: 5, background: 'rgba(125,211,252,0.75)', transform: 'translateX(-50%)' }} />
          <div style={{ position: 'absolute', bottom: 0, left: '50%', width: 1.5, height: 5, background: 'rgba(125,211,252,0.75)', transform: 'translateX(-50%)' }} />
          <div style={{ position: 'absolute', left: 0, top: '50%', width: 5, height: 1.5, background: 'rgba(125,211,252,0.75)', transform: 'translateY(-50%)' }} />
          <div style={{ position: 'absolute', right: 0, top: '50%', width: 5, height: 1.5, background: 'rgba(125,211,252,0.75)', transform: 'translateY(-50%)' }} />
        </div>

        {/* Hitmarker X */}
        {hud.hitMarker && (
          <div
            style={{
              position: 'absolute',
              color: hud.hitMarkerCrit ? '#ef4444' : '#fbbf24',
              fontWeight: 900,
              fontSize: '1.3rem',
              textShadow: '0 0 8px currentColor',
            }}
          >
            <Crosshair size={26} style={{ transform: 'rotate(45deg)' }} />
          </div>
        )}

        {hud.reloading && (
          <div
            className="font-mono-tech"
            style={{
              position: 'absolute',
              top: 24,
              fontSize: '0.75rem',
              letterSpacing: '0.2em',
              color: '#f59e0b',
              whiteSpace: 'nowrap',
            }}
          >
            RELOADING...
          </div>
        )}
      </div>

      {/* Contextual Interaction Prompt */}
      {hud.nearby && (
        <div
          className="hud-panel"
          style={{
            position: 'absolute',
            bottom: 225,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 20px',
            borderRadius: 4,
            textAlign: 'center',
            borderColor: 'rgba(56, 189, 248, 0.55)',
          }}
        >
          <div className="font-display" style={{ fontSize: '0.86rem', letterSpacing: '0.12em', color: '#f8fafc' }}>
            {hud.nearby.label}
          </div>
          <div className="font-mono-tech" style={{ fontSize: '0.76rem', color: '#7dd3fc', marginTop: 2 }}>
            {hud.nearby.sublabel}
          </div>
        </div>
      )}

      {/* Transmission / AI Comms Box */}
      {hud.transmission && (
        <div
          className={hud.transmission.danger ? 'hud-panel-danger' : 'hud-panel'}
          style={{
            position: 'absolute',
            bottom: 138,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(500px, calc(100vw - 40px))',
            padding: '10px 18px',
            borderRadius: 4,
          }}
        >
          <div
            className="font-mono-tech"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.72rem',
              letterSpacing: '0.16em',
              color: hud.transmission.danger ? '#fca5a5' : '#38bdf8',
              marginBottom: 4,
            }}
          >
            {hud.transmission.danger && <AlertTriangle size={13} />}
            {hud.transmission.sender}
          </div>
          <div style={{ fontSize: '0.94rem', color: '#f1f5f9', lineHeight: 1.35 }}>{hud.transmission.text}</div>
        </div>
      )}

      {/* Bottom Left: Vitals, Energy, Medkits, Flashlight */}
      <div style={{ position: 'absolute', bottom: 20, left: 20, width: 'min(275px, 43vw)' }}>
        <div className="hud-panel" style={{ padding: '14px 16px', borderRadius: 4 }}>
          {/* Health */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: lowHealth ? '#fca5a5' : '#e2e8f0' }}>
              <Heart size={14} color={lowHealth ? '#ef4444' : '#10b981'} /> SUIT INTEGRITY
            </span>
            <span className="font-display" style={{ fontSize: '1.05rem', color: lowHealth ? '#ef4444' : '#10b981' }}>
              {hud.health}%
            </span>
          </div>
          <div style={{ height: 8, background: 'rgba(15, 23, 42, 0.85)', borderRadius: 2, overflow: 'hidden', marginBottom: 10 }}>
            <div
              style={{
                width: `${healthPct}%`,
                height: '100%',
                background: lowHealth ? 'linear-gradient(90deg, #dc2626, #f87171)' : 'linear-gradient(90deg, #059669, #34d399)',
                transition: 'width 0.15s ease',
              }}
            />
          </div>

          {/* Energy */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#cbd5e1' }}>
              <Zap size={14} color="#38bdf8" /> NEURAL ENERGY
            </span>
            <span className="font-mono-tech" style={{ fontSize: '0.9rem', color: '#38bdf8' }}>
              {hud.energy}%
            </span>
          </div>
          <div style={{ height: 6, background: 'rgba(15, 23, 42, 0.85)', borderRadius: 2, overflow: 'hidden', marginBottom: 12 }}>
            <div
              style={{
                width: `${energyPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                transition: 'width 0.1s ease',
              }}
            />
          </div>

          {/* Status Icons */}
          <div className="font-mono-tech" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#94a3b8' }}>
            <span style={{ color: hud.medkits > 0 ? '#34d399' : '#64748b' }}>
              <Shield size={12} style={{ display: 'inline', marginRight: 4 }} />
              MED [Q]: {hud.medkits}
            </span>
            <span style={{ color: hud.flashlightOn ? '#7dd3fc' : '#64748b' }}>
              <Flashlight size={12} style={{ display: 'inline', marginRight: 4 }} />
              {hud.flashlightOn ? 'LIGHT ON' : 'LIGHT OFF'}
            </span>
            <span>{hud.crouching ? 'CROUCH' : 'STAND'}</span>
          </div>
        </div>
      </div>

      {/* Bottom Right: Weapon & Ammo */}
      <div style={{ position: 'absolute', bottom: 20, right: 20, width: 'min(255px, 43vw)' }}>
        <div className="hud-panel" style={{ padding: '14px 18px', borderRadius: 4, textAlign: 'right' }}>
          <div className="font-mono-tech" style={{ fontSize: '0.72rem', letterSpacing: '0.16em', color: '#38bdf8' }}>
            ACTIVE ARMAMENT
          </div>
          <div className="font-display" style={{ fontSize: '0.94rem', color: '#f8fafc', marginTop: 2, marginBottom: 8 }}>
            {hud.weaponName}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'baseline', gap: 8 }}>
            <span
              className="font-display"
              style={{
                fontSize: '2.2rem',
                fontWeight: 900,
                color: hud.mag === 0 ? '#ef4444' : '#ffffff',
                lineHeight: 1,
              }}
            >
              {hud.mag}
            </span>
            <span className="font-mono-tech" style={{ fontSize: '1rem', color: '#64748b' }}>
              / {hud.reserve}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
