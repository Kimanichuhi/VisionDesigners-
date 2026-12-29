export type { FabricRoll, FabricType } from './types';
export { FABRIC_TYPES } from './types';
export { addFabricRoll, adjustFabricStock, fabricsRemote, isLowStock, LOW_STOCK_METERS } from './services/inventory.service';
export { InventoryManager } from './components/InventoryManager';
export { InventoryStat } from './components/InventoryStat';
export { inventoryOutbox } from './services/inventory.service';
