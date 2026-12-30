import stationsJson from './stations.json';
import type { StationVariantDef } from '../../contracts/types';

export const STATION_VARIANTS: StationVariantDef[] = stationsJson as StationVariantDef[];

export const DEFAULT_KETTLE_VARIANT = 'classic_brass';
export const DEFAULT_TABLE_VARIANT = 'cream_linen';

export function getStationVariants(stationType: 'kettle' | 'display_table'): StationVariantDef[] {
  return STATION_VARIANTS.filter((v) => v.stationType === stationType);
}

export function getStationVariant(
  stationType: 'kettle' | 'display_table',
  variantId?: string,
): StationVariantDef {
  const fallbackId = stationType === 'kettle' ? DEFAULT_KETTLE_VARIANT : DEFAULT_TABLE_VARIANT;
  return (
    STATION_VARIANTS.find((v) => v.stationType === stationType && v.id === (variantId ?? fallbackId)) ??
    STATION_VARIANTS.find((v) => v.stationType === stationType && v.id === fallbackId) ??
    STATION_VARIANTS[0]
  );
}
