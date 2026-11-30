import React from 'react';
import { BookOpen, Lock, X } from 'lucide-react';
import { CLUE_DATABASE } from '../game/constants';

export default function DatapadModal({ cluesFound, onClose }) {
  const allClues = Object.values(CLUE_DATABASE);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(2, 6, 14, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        className="hud-panel animate-fade-in"
        style={{ width: 680, maxWidth: '100%', maxHeight: '85vh', overflowY: 'auto', padding: 28, borderRadius: 6 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="#38bdf8" />
            <div>
              <h2 className="font-display" style={{ fontSize: '1.1rem', letterSpacing: '0.16em' }}>
                INVESTIGATOR DATAPAD // DECRYPTED LOGS
              </h2>
              <div className="font-mono-tech" style={{ fontSize: '0.74rem', color: '#64748b' }}>
                RECOVERED: {cluesFound.length} OF {allClues.length} RECORDS
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 6, color: '#94a3b8', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {allClues.map((clue) => {
            const unlocked = cluesFound.includes(clue.id);
            return (
              <div
                key={clue.id}
                style={{
                  padding: 16,
                  borderRadius: 4,
                  background: unlocked ? 'rgba(15, 23, 42, 0.82)' : 'rgba(8, 12, 22, 0.5)',
                  border: unlocked ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(148, 163, 184, 0.12)',
                }}
              >
                {unlocked ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span className="font-mono-tech" style={{ fontSize: '0.74rem', color: '#38bdf8' }}>
                        {clue.code}
                      </span>
                      <span className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {clue.sector}
                      </span>
                    </div>
                    <div className="font-display" style={{ fontSize: '0.96rem', marginBottom: 6, color: '#f8fafc' }}>
                      {clue.title}
                    </div>
                    <p style={{ fontSize: '0.94rem', lineHeight: 1.5, color: '#cbd5e1' }}>{clue.body}</p>
                  </>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#475569' }}>
                    <Lock size={16} />
                    <span className="font-mono-tech" style={{ fontSize: '0.82rem' }}>
                      ENCRYPTED RECORD // {clue.sector}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 20, textAlign: 'right' }}>
          <button
            className="menu-btn menu-btn-primary"
            style={{ width: 220, marginLeft: 'auto' }}
            onClick={onClose}
          >
            <span>RETURN TO FIELD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
