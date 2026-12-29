export type { Wedding, WeddingInput, WeddingStatus, WeddingTotals } from './types';
export { WEDDING_STATUSES } from './types';
export { deleteWedding, discounted, membersOf, recordGroupPayment, saveWedding, weddingsRemote, weddingTotals } from './services/weddings.service';
export { WeddingsManager } from './components/WeddingsManager';
