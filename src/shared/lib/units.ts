/** Inches <-> cm helpers. Measurements are always stored in inches. */
export type Unit = 'in' | 'cm';

export const CM_PER_INCH = 2.54;

export const inToCm = (inches: number): number => inches * CM_PER_INCH;
export const cmToIn = (cm: number): number => cm / CM_PER_INCH;

export const unitLabel = (unit: Unit): string => (unit === 'in' ? 'Inches' : 'cm');

export function formatMeasurement(inches: number | null | undefined, unit: Unit): string {
  if (inches === null || inches === undefined || Number.isNaN(Number(inches))) return '-';
  return unit === 'in' ? `${inches}"` : `${inToCm(Number(inches)).toFixed(1)}cm`;
}
