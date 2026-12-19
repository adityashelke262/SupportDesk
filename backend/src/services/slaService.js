import { SlaPolicy } from '../models/index.js';
import { ACTIVE_STATUSES, DEFAULT_SLA_HOURS } from '../utils/constants.js';
import { HOUR } from '../utils/dates.js';

const addHours = (date, hours) => new Date(new Date(date).getTime() + hours * HOUR);

// Saved targets win; priorities that were never edited use the defaults.
export async function listPolicies() {
  const saved = await SlaPolicy.find();
  return Object.entries(DEFAULT_SLA_HOURS).map(([priority, defaults]) => {
    const { responseHours, resolutionHours } =
      saved.find((policy) => policy.priority === priority) ?? defaults;
    return { priority, responseHours, resolutionHours };
  });
}

export async function getPolicy(priority) {
  return (await listPolicies()).find((policy) => policy.priority === priority);
}

export async function updatePolicy(priority, { responseHours, resolutionHours }) {
  await SlaPolicy.updateOne(
    { priority },
    { $set: { responseHours, resolutionHours } },
    { upsert: true, runValidators: true },
  );
  return getPolicy(priority);
}

// The response clock starts at creation. The resolution clock restarts when a ticket is reopened.
export function calculateDeadlines({ createdAt, slaStartedAt }, { responseHours, resolutionHours }) {
  return {
    firstResponseDueAt: addHours(createdAt, responseHours),
    resolutionDueAt: addHours(slaStartedAt, resolutionHours),
  };
}

// The next deadline that still matters, or null when the work is done.
export function nextDeadline({ status, firstRespondedAt, firstResponseDueAt, resolutionDueAt }) {
  if (!ACTIVE_STATUSES.includes(status) || !resolutionDueAt) return null;
  if (firstRespondedAt) return resolutionDueAt;
  return firstResponseDueAt < resolutionDueAt ? firstResponseDueAt : resolutionDueAt;
}
