export const FABRIC_TYPES = ['Wool', 'Linen', 'Velvet', 'Mohair'] as const;
export type FabricType = (typeof FABRIC_TYPES)[number];

export interface FabricRoll {
  code: string;
  name: string;
  type: FabricType;
  color: string;
  meters: number;
  /** KES per meter */
  price: number;
}
