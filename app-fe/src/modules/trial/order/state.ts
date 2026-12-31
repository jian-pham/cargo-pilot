import type { Order, OrderAction, OrderState } from './types';

/** From which states each action goes. The backend decides; a button that would only be refused is grey. */
const FROM: Record<OrderAction, OrderState[]> = { confirm: ['DRAFT'], issue: ['CONFIRMED'], cancel: ['DRAFT', 'CONFIRMED', 'ISSUED'] };
export const allows = (order: Order, action: OrderAction) => FROM[action].includes(order.state);

/** Whether its fields can still be changed, and the order deleted. */
export const isOpen = ({ state }: Order) => state !== 'ISSUED' && state !== 'CANCELLED';
