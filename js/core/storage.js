// Persistent player save data in localStorage (V6: All 8 Garage vehicles unlocked to drive immediately!)
const STORAGE_KEY = 'bangla_drive_dhaka_save_v6';

const ALL_UNLOCKED = [
  'valkyrie', 'tempest', 'stratos', 'sovereign', 'aventis', 'hypercar', 'gt_coupe', 'supercar', 'fighter_jet', 'airplane', 'helicopter',
  'motorcycle', 'street_bike', 'army_jeep', 'army_truck', 'car', 'suv', 'jeep', 'bus', 'cng', 'pickup', 'ambulance',
];

const DEFAULT_SAVE = {
  money: 5000,
  ownedVehicles: [...ALL_UNLOCKED],
  selectedVehicle: 'valkyrie',
  vehicleColors: {
    valkyrie: '#06b6d4',
    tempest: '#2563eb',
    stratos: '#eab308',
    sovereign: '#1e293b',
    aventis: '#84cc16',
    gt_coupe: '#e11d48',
    supercar: '#facc15',
    hypercar: '#f97316',
    airplane: '#f8fafc',
    fighter_jet: '#475569',
    helicopter: '#36462b',
    army_jeep: '#36462b',
    army_truck: '#334227',
    car: '#f8fafc',
    suv: '#dc2626',
    jeep: '#363b32',
    bus: '#2563eb',
    cng: '#009e60',
    motorcycle: '#dc2626',
    street_bike: '#f97316',
    pickup: '#f1f5f9',
    ambulance: '#f8fafc',
  },
  completedMissions: [],
  bestRaceTime: null,
  starsTotal: 0,
  settings: {
    quality: 'medium',
    sound: true,
    touch: 'auto',
    lang: 'en',
  },
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      vehicleColors: { ...DEFAULT_SAVE.vehicleColors, ...(parsed.vehicleColors || {}) },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
      ownedVehicles: Array.from(new Set([...ALL_UNLOCKED, ...(Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : [])])),
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveGame(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  saveGame(fresh);
  return fresh;
}
