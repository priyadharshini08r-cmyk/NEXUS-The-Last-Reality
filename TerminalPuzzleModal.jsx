import React, { useState } from 'react';
import { Lock, Unlock, Terminal, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { BIO_TERMINAL_CODE } from '../game/constants';
import { audioEngine } from '../game/AudioEngine';

export default function TerminalPuzzleModal({ cluesFound, onSolved, onClose }) {
  const [stage, setStage] = useState(1); // 1: 4-digit code, 2: Frequency Alignment
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [freqs, setFreqs] = useState([28, 72, 40]);
  const targets = [64, 38, 82];

  const hasClue1 = cluesFound.includes('clue_01');
  const hasClue2 = cluesFound.includes('clue_02');

  const pressDigit = (d) => {
    audioEngine.playUiBeep('click');
    setError('');
    if (code.length < 4) setCode((c) => c + d);
  };

  const submitCode = () => {
    if (code === BIO_TERMINAL_CODE) {
      audioEngine.playUiBeep('success');
      setError('');
      setStage(2);
    } else {
      audioEngine.playUiBeep('error');
      setError('INVALID CONTAINMENT KEY — CHECK LAB DATAPADS');
      setCode('');
    }
  };

  const allAligned = freqs.every((val, i) => Math.abs(val - targets[i]) <= 6);

  const handleComplete = () => {
    if (!allAligned) {
      audioEngine.playUiBeep('error');
      setError('HARMONIC CHANNELS OUT OF SYNC (ALIGN WITHIN GREEN BAND)');
      return;
    }
    audioEngine.playUiBeep('success');
    onSolved();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(2, 6, 14, 0.84)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div className="hud-panel animate-fade-in" style={{ width: 520, maxWidth: '100%', padding: 28, borderRadius: 6 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Terminal size={20} color="#38bdf8" />
            <div>
              <div className="font-display" style={{ fontSize: '1rem', letterSpacing: '0.14em' }}>
                BIO-CONTAINMENT TERMINAL // SEC-02
              </div>
              <div className="font-mono-tech" style={{ fontSize: '0.72rem', color: '#64748b' }}>
                PROTOCOL STAGE {stage} OF 2
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 6, color: '#94a3b8', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Decrypted Clue Hints Bar */}
        <div
          className="font-mono-tech"
          style={{
            padding: '10px 12px',
            marginBottom: 18,
            borderRadius: 4,
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid rgba(56, 189, 248, 0.2)',
            fontSize: '0.78rem',
            color: '#94a3b8',
          }}
        >
          <div style={{ color: '#38bdf8', marginBottom: 4 }}>SUIT DATAPAD RECOVERY:</div>
          <div>
            • Cryo Log 01: {hasClue1 ? <span style={{ color: '#34d399' }}>Prefix "7-3-X-X" recovered</span> : 'Not recovered (Optional)'}
          </div>
          <div>
            • Bio-Lab Log 02: {hasClue2 ? <span style={{ color: '#34d399' }}>Full Code "7394" recovered</span> : 'Check desk east of specimen vats'}
          </div>
        </div>

        {stage === 1 ? (
          <div>
            {/* Keypad Display */}
            <div
              className="font-display"
              style={{
                padding: '14px 16px',
                background: '#020617',
                border: '1px solid rgba(56,189,248,0.4)',
                borderRadius: 4,
                textAlign: 'center',
                fontSize: '2rem',
                letterSpacing: '0.45em',
                color: '#7dd3fc',
                marginBottom: 16,
              }}
            >
              {code.padEnd(4, '_')}
            </div>

            {error && (
              <div
                className="font-mono-tech"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#fca5a5',
                  fontSize: '0.78rem',
                  marginBottom: 12,
                }}
              >
                <AlertCircle size={15} /> {error}
              </div>
            )}

            {/* Keypad Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    if (k === 'CLR') {
                      setCode('');
                      setError('');
                    } else if (k === 'OK') {
                      submitCode();
                    } else {
                      pressDigit(k);
                    }
                  }}
                  style={{
                    padding: '13px 0',
                    borderRadius: 4,
                    background: k === 'OK' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(15, 23, 42, 0.85)',
                    border: k === 'OK' ? '1px solid #10b981' : '1px solid rgba(56, 189, 248, 0.25)',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1rem',
                    color: k === 'OK' ? '#34d399' : '#f8fafc',
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: 16 }}>
              Security PIN accepted. Align all three <strong style={{ color: '#38bdf8' }}>Neural Harmonic Channels</strong>{' '}
              into their green resonance zones to disengage the Sector 03 blast lock.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
              {['ALPHA WAVE', 'BETA WAVE', 'GAMMA WAVE'].map((label, idx) => {
                const val = freqs[idx];
                const target = targets[idx];
                const locked = Math.abs(val - target) <= 6;
                return (
                  <div key={label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                      <span className="font-mono-tech">{label}</span>
                      <span className="font-mono-tech" style={{ color: locked ? '#34d399' : '#f59e0b' }}>
                        {val} Hz {locked ? '[LOCKED]' : '[UNSYNCED]'}
                      </span>
                    </div>
                    <div style={{ position: 'relative', height: 22, background: '#020617', borderRadius: 3, border: '1px solid rgba(148,163,184,0.2)', marginBottom: 6 }}>
                      {/* Target green zone */}
                      <div
                        style={{
                          position: 'absolute',
                          left: `${target - 6}%`,
                          width: '12%',
                          top: 0,
                          bottom: 0,
                          background: 'rgba(16, 185, 129, 0.28)',
                          borderLeft: '1px solid #10b981',
                          borderRight: '1px solid #10b981',
                        }}
                      />
                      {/* Player cursor */}
                      <div
                        style={{
                          position: 'absolute',
                          left: `${val}%`,
                          top: 2,
                          bottom: 2,
                          width: 4,
                          transform: 'translateX(-50%)',
                          background: locked ? '#34d399' : '#38bdf8',
                          boxShadow: `0 0 10px ${locked ? '#34d399' : '#38bdf8'}`,
                        }}
                      />
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={val}
                      onChange={(e) => {
                        const next = [...freqs];
                        next[idx] = parseInt(e.target.value, 10);
                        setFreqs(next);
                        setError('');
                      }}
                      style={{ width: '100%' }}
                    />
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="font-mono-tech" style={{ color: '#fca5a5', fontSize: '0.78rem', marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button className="menu-btn menu-btn-primary" onClick={handleComplete}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {allAligned ? <Unlock size={17} color="#34d399" /> : <Lock size={17} color="#f59e0b" />}
                DISENGAGE SECTOR 03 BLAST SEAL
              </span>
              <CheckCircle2 size={18} color={allAligned ? '#34d399' : '#64748b'} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
