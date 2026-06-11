export interface LocalSettings {
  visibleHouseIds: string[]; // empty array = show all
}

const SETTINGS_KEY = 'evm-house-visibility';

export function getLocalSettings(): LocalSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (!raw) return { visibleHouseIds: [] };
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { visibleHouseIds: [] };
  }
}

export function saveLocalSettings(settings: LocalSettings): void {
  if (!settings.visibleHouseIds || settings.visibleHouseIds.length === 0) {
    localStorage.removeItem(SETTINGS_KEY);
  } else {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
}

export function isHouseVisible(houseId: string): boolean {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (!raw) return true;
  const settings = JSON.parse(raw);
  if (!settings.visibleHouseIds?.length) return true;
  return settings.visibleHouseIds.includes(houseId);
}

export function setVisibleHouses(houseIds: string[]): void {
  if (!houseIds || houseIds.length === 0) {
    localStorage.removeItem(SETTINGS_KEY);
    return;
  }
  const data = JSON.stringify({ visibleHouseIds: houseIds });
  localStorage.setItem(SETTINGS_KEY, data);
}

export function showAllHouses(): void {
  localStorage.removeItem(SETTINGS_KEY);
}
