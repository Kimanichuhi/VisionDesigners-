/** The five tailoring stages an order moves through (also shown on "Track My Suit"). */
export const ORDER_STAGES = ['Measured', 'Fabric Cut', 'Basted Fitting', 'Final Finishing', 'Ready for Pickup'] as const;
export type OrderStage = (typeof ORDER_STAGES)[number];

/** The 22 body measurements recorded for every client, always stored in inches. */
export const MEASUREMENT_FIELDS = [
  'Neck', 'Shoulder', 'Chest', 'Upper Chest', 'Waist', 'Stomach',
  'Hip', 'Jacket Length', 'Sleeve Length', 'Bicep', 'Wrist', 'Back Width',
  'Front Length', 'Trouser Waist', 'Trouser Hip', 'Thigh', 'Knee', 'Bottom',
  'Inseam', 'Outseam', 'Rise', 'Crotch',
] as const;
export type MeasurementField = (typeof MEASUREMENT_FIELDS)[number];
export type Measurements = Partial<Record<MeasurementField, number>>;

/** A client together with their current order. */
export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  order: string;
  total: number;
  paid: number;
  mpesa?: string;
  due?: string;
  status: OrderStage;
  measurements: Measurements;
}

export type ClientInput = Omit<ClientRecord, 'id'> & { id?: string };
