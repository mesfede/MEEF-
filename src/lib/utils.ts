/// <reference types="vite/client" />
import type { Property } from '../types';
export const getAssetUrl = (path: string): string => {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${cleanPath}`;
};

/**
 * Cleanly formats location (zone & city) avoiding duplicate "General La Madrid, General La Madrid" strings.
 */
export const formatLocationName = (zone?: string, city?: string): string => {
  const cleanCity = (city || 'General La Madrid').trim();
  let cleanZone = (zone || '').trim();

  if (!cleanZone || cleanZone.toLowerCase() === cleanCity.toLowerCase()) {
    return cleanCity;
  }

  // Strip redundant prefix/suffix like "General La Madrid - "
  if (cleanZone.toLowerCase().startsWith(cleanCity.toLowerCase() + ' - ')) {
    cleanZone = cleanZone.slice(cleanCity.length + 3).trim();
  } else if (cleanZone.toLowerCase().startsWith(cleanCity.toLowerCase() + ' ')) {
    cleanZone = cleanZone.slice(cleanCity.length + 1).trim();
  } else if (cleanZone.toLowerCase().endsWith(' - ' + cleanCity.toLowerCase())) {
    cleanZone = cleanZone.slice(0, cleanZone.length - (cleanCity.length + 3)).trim();
  }

  if (!cleanZone || cleanZone.toLowerCase() === cleanCity.toLowerCase()) {
    return cleanCity;
  }

  return `${cleanZone}, ${cleanCity}`;
};

/**
 * Cleanly formats full street address + zone + city without repeating city or zone.
 */
export const formatFullAddress = (address?: string, zone?: string, city?: string): string => {
  const locName = formatLocationName(zone, city);
  const cleanAddr = (address || '').trim();

  if (!cleanAddr) return locName;

  // Avoid appending location if address already contains locality or zone
  if (cleanAddr.toLowerCase().includes(locName.toLowerCase())) {
    return cleanAddr;
  }

  return `${cleanAddr}, ${locName}`;
};

/**
 * Safely parses any date string (especially in Safari / mobile browsers)
 * to prevent NaN errors during sorting.
 */
export const parseSafeDate = (dateStr?: string): number => {
  if (!dateStr) return 0;
  const trimmed = dateStr.trim();
  // Handle date-only YYYY-MM-DD safely across Safari/mobile browsers
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [yearStr, monthStr, dayStr] = trimmed.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10) - 1;
    const day = parseInt(dayStr, 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  const parsed = Date.parse(trimmed);
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Computes a deterministic, strictly transitive base catalog order.
 * Respects explicit `displayOrder` among ordered properties, and merges
 * properties without `displayOrder` chronologically by `createdAt` instead
 * of pushing them to the end (999999).
 */
export const sortPropertiesByBaseOrder = (list: Property[]): Property[] => {
  const ordered: Property[] = [];
  const unordered: Property[] = [];

  for (const p of list) {
    if (p.displayOrder !== undefined && p.displayOrder !== null && !Number.isNaN(Number(p.displayOrder))) {
      ordered.push(p);
    } else {
      unordered.push(p);
    }
  }

  ordered.sort((a, b) => {
    const orderDiff = Number(a.displayOrder) - Number(b.displayOrder);
    if (orderDiff !== 0) return orderDiff;
    const timeDiff = parseSafeDate(b.createdAt) - parseSafeDate(a.createdAt);
    if (timeDiff !== 0) return timeDiff;
    const isCustomA = !a.id.startsWith('mef-10');
    const isCustomB = !b.id.startsWith('mef-10');
    if (isCustomA && !isCustomB) return -1;
    if (!isCustomA && isCustomB) return 1;
    return a.id.localeCompare(b.id);
  });

  unordered.sort((a, b) => {
    const timeDiff = parseSafeDate(b.createdAt) - parseSafeDate(a.createdAt);
    if (timeDiff !== 0) return timeDiff;
    const isCustomA = !a.id.startsWith('mef-10');
    const isCustomB = !b.id.startsWith('mef-10');
    if (isCustomA && !isCustomB) return -1;
    if (!isCustomA && isCustomB) return 1;
    return a.id.localeCompare(b.id);
  });

  const merged = [...ordered];
  let minSearchIndex = 0;
  for (const u of unordered) {
    const uTime = parseSafeDate(u.createdAt);
    let insertIdx = merged.length;
    if (uTime > 0) {
      for (let i = minSearchIndex; i < merged.length; i++) {
        if (parseSafeDate(merged[i].createdAt) <= uTime) {
          insertIdx = i;
          break;
        }
      }
    }
    merged.splice(insertIdx, 0, u);
    minSearchIndex = insertIdx + 1;
  }

  return merged;
};

export const RECENTLY_UPLOADED_DURATION_MS = 5 * 24 * 60 * 60 * 1000;

/**
 * Returns true only while the "Recién Subida" tag is within 5 days
 * from when it was applied (`recentlyUploadedAt`), or from `createdAt`
 * for older properties that don't yet have `recentlyUploadedAt`.
 */
export const isRecentlyUploadedActive = (
  property?: Pick<Property, 'isRecentlyUploaded' | 'recentlyUploadedAt' | 'createdAt'> | null,
  nowMs: number = Date.now()
): boolean => {
  if (!property?.isRecentlyUploaded) return false;
  const referenceDate = property.recentlyUploadedAt || property.createdAt;
  const startTime = parseSafeDate(referenceDate);
  if (startTime <= 0) return false;
  return nowMs - startTime < RECENTLY_UPLOADED_DURATION_MS;
};

export interface StatusBannerImageInfo {
  src: string;
  alt: string;
  variant: 'reservada' | 'vendida' | 'ultimos_lotes';
}

/**
 * Maps a property's statusBanner text to its corresponding graphic label asset.
 */
export const getStatusBannerImage = (statusBanner?: string): StatusBannerImageInfo | null => {
  if (!statusBanner || statusBanner === 'NINGUNA') return null;
  const normalized = statusBanner
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (normalized.includes('reservada')) {
    return {
      src: getAssetUrl('/assets/aistudio/reservada_12db83c3.png'),
      alt: 'Reservada',
      variant: 'reservada',
    };
  }
  if (normalized.includes('vendida')) {
    return {
      src: getAssetUrl('/assets/aistudio/vendida_9a3b4677.png'),
      alt: 'Vendida',
      variant: 'vendida',
    };
  }
  if (normalized.includes('ultimos') && normalized.includes('lote')) {
    return {
      src: getAssetUrl('/assets/aistudio/ultimos_lotes_265218f4.png'),
      alt: 'Últimos lotes',
      variant: 'ultimos_lotes',
    };
  }
  return null;
};
