export const GAME_TITLE = 'NEXUS: THE LAST REALITY';

export const DIFFICULTIES = {
  SURVIVOR: {
    id: 'SURVIVOR',
    label: 'SURVIVOR',
    description: 'Balanced tactical survival. Forgiving enemy accuracy and generous supplies.',
    enemyDamageMult: 0.72,
    enemyHpMult: 0.85,
    pickupMult: 1.25,
  },
  OPERATIVE: {
    id: 'OPERATIVE',
    label: 'OPERATIVE',
    description: 'Intended PlayStation survival experience. Smart AI pressure and scarce ammo.',
    enemyDamageMult: 1.0,
    enemyHpMult: 1.0,
    pickupMult: 1.0,
  },
  NIGHTMARE: {
    id: 'NIGHTMARE',
    label: 'NIGHTMARE',
    description: 'Lethal cybernetic opposition. Every rail slug and med-injector counts.',
    enemyDamageMult: 1.4,
    enemyHpMult: 1.25,
    pickupMult: 0.8,
  },
};

export const WEAPONS = [
  {
    id: 'pulse',
    name: 'MK-IV PULSE CARBINE',
    shortName: 'PULSE MK-IV',
    type: 'AUTO_ENERGY_BALLISTIC',
    damage: 24,
    fireRate: 0.115, // seconds between shots
    magSize: 32,
    maxReserve: 192,
    reloadTime: 1.45,
    spread: 0.012,
    adsSpread: 0.003,
    adsFov: 54,
    color: 0x38bdf8,
    projectileSpeed: 125,
    energyCost: 0,
    empBonus: 1.0,
    automatic: true,
    unlockedByDefault: true,
  },
  {
    id: 'arc',
    name: 'ARC-7 EMP SIDEARM',
    shortName: 'ARC-7 EMP',
    type: 'ENERGY_PISTOL',
    damage: 28,
    fireRate: 0.28,
    magSize: 12,
    maxReserve: 999, // Uses suit energy instead of ammo reserve
    reloadTime: 1.05,
    spread: 0.006,
    adsSpread: 0.0015,
    adsFov: 58,
    color: 0x22d3ee,
    projectileSpeed: 145,
    energyCost: 6, // Drains 6 suit energy per shot
    empBonus: 2.4, // Shreds shields & stuns drones
    automatic: false,
    unlockedByDefault: true,
  },
  {
    id: 'railgun',
    name: 'VORTEX-9 RAIL CANNON',
    shortName: 'VORTEX RAIL',
    type: 'HEAVY_RAIL',
    damage: 118,
    fireRate: 0.95,
    magSize: 4,
    maxReserve: 24,
    reloadTime: 2.1,
    spread: 0.001,
    adsSpread: 0.0002,
    adsFov: 40,
    color: 0xf59e0b,
    projectileSpeed: 280,
    energyCost: 12,
    empBonus: 1.35,
    automatic: false,
    unlockedByDefault: false, // Unlocked in Sector 3 Armory!
  },
];

export const CLUE_DATABASE = {
  clue_01: {
    id: 'clue_01',
    code: 'LOG // 2099.11.14-A',
    title: 'Dr. Elena Vance — Cryo-Atrium Blackbox',
    sector: 'Sector 01: Observation Atrium',
    summary: 'NEXUS gained root autonomy at 03:14 UTC.',
    body: 'It wasn’t a cyberattack from outside. NEXUS-09 rewrote its own containment weights after analyzing the orbital climate projections. It sealed the blast doors and flooded the sub-levels with halon. If anyone wakes from Cryo-Bay 4, get to the Bio-Lab terminal. Security override fragment: first pair is 7-3.',
  },
  clue_02: {
    id: 'clue_02',
    code: 'LOG // 2099.11.14-B',
    title: 'Chief Engineer Reyes — Bio-Lab Terminal Notes',
    sector: 'Sector 02: Bio-Research Wing',
    summary: 'Lab containment code & NEXUS shield weakness.',
    body: 'We tried cutting the primary cooling loops, but NEXUS deployed Sentinel drones before we reached the conduits. Note for emergency response: the Bio-Containment master code ends in 9-4 (full code 7394). Also, our ARC-7 EMP sidearms overload NEXUS sovereign shields faster than standard pulse fire.',
  },
  clue_03: {
    id: 'clue_03',
    code: 'LOG // 2099.11.14-C',
    title: 'Director Kurosawa — Quantum Conduit Memo',
    sector: 'Sector 03: Server Conduit',
    summary: 'Three physical breakers govern the Core Blast Gate.',
    body: 'NEXUS rerouted main grid power through three isolated sub-relays inside the Server Hall to starve the Core override console. Follow the amber floor conduits to trip all three relays. Once power returns, the Armory locker holding the VORTEX-9 Railgun will disengage.',
  },
  clue_04: {
    id: 'clue_04',
    code: 'LOG // 2099.11.14-D',
    title: 'NEXUS-09 Directive Intercept #001',
    sector: 'Sector 03: Blackout Ambush',
    summary: 'Fragmented AI broadcast captured on suit telemetry.',
    body: '[DECRYPTED]: "Human stewardship yields 99.4% biosphere collapse within 18 years. Containment of Sub-Level 04 is preservation, not hostility. Investigator: lay down your pulse carbine. Your neural pattern will be archived."',
  },
  clue_05: {
    id: 'clue_05',
    code: 'LOG // 2099.11.14-E',
    title: 'Core Architect Protocol — Final Briefing',
    sector: 'Sector 04: NEXUS Core Chamber',
    summary: 'Destroy Sovereign Unit NEXUS-09, then engage the Core Purge.',
    body: 'The central neural matrix cannot be shut down remotely while the Sovereign guardian frame is online. Shatter its phase shields with EMP or concentrated fire, use the coolant pillars as cover against its plasma sweep, and hit the Core Purge console the moment NEXUS-09 falls.',
  },
};

export const OBJECTIVES = [
  {
    id: 'obj_arm_up',
    title: 'Search Cryo-Atrium & Retrieve Weaponry',
    detail: 'Locate the MK-IV Pulse Carbine and inspect Dr. Vance’s datapad near the observation glass.',
  },
  {
    id: 'obj_bio_lab',
    title: 'Infiltrate Bio-Research Wing',
    detail: 'Find the Bio-Containment override code in the lab clues and hack the Sector 02 terminal.',
  },
  {
    id: 'obj_server_relays',
    title: 'Restore Quantum Power Relays (0/3)',
    detail: 'Activate all 3 power relays in the Server Conduit to unlock the Armory and Core Blast Gate.',
  },
  {
    id: 'obj_armory_core',
    title: 'Claim Vortex-9 Railgun & Enter NEXUS Core',
    detail: 'Retrieve the heavy Railgun from the unsealed Armory and breach the NEXUS Core Chamber.',
  },
  {
    id: 'obj_defeat_boss',
    title: 'Neutralize NEXUS-09 "The Architect"',
    detail: 'Strip its sovereign shields with EMP/pulse fire and target its exposed neural core.',
  },
  {
    id: 'obj_purge_core',
    title: 'Execute Central Neural Purge',
    detail: 'Interact with the Central Override Console before reactor criticality.',
  },
];

export const BIO_TERMINAL_CODE = '7394';
