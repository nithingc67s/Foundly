import { logger } from '../config/logger.js';

export async function dispatchNotificationEvent(eventType, payload) {
  logger.info('Notification event recorded', {
    eventType,
    itemReference: payload?.itemReference,
    claimReference: payload?.claimReference,
  });
  return { delivered: true, eventType };
}
