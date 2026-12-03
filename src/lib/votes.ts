import { family, meetingDates } from '../data/christmas';

export interface Vote {
  personId: string;
  dateIds: string[];
}

const knownPeople = new Set(family.map(({ id }) => id));
const knownDates = new Set(meetingDates.map(({ id }) => id));

export function isFamilyMember(id: unknown): id is string {
  return typeof id === 'string' && knownPeople.has(id);
}

export function isVote(value: unknown): value is Vote {
  if (!value || typeof value !== 'object' || !('personId' in value) || !('dateIds' in value)) {
    return false;
  }
  const { personId, dateIds } = value;
  return isFamilyMember(personId)
    && Array.isArray(dateIds)
    && dateIds.length <= knownDates.size
    && new Set(dateIds).size === dateIds.length
    && dateIds.every((id) => typeof id === 'string' && knownDates.has(id));
}

export function summarizeVotes(votes: Vote[]) {
  const voted = new Map(votes.map((vote) => [vote.personId, vote.dateIds]));
  const pending = family.filter(({ id }) => !voted.has(id));
  const dates = meetingDates.map((date) => ({
    ...date,
    available: family.filter(({ id }) => voted.get(id)?.includes(date.id)),
  }));
  const highestCount = Math.max(0, ...dates.map(({ available }) => available.length));

  return {
    total: family.length,
    participated: family.length - pending.length,
    pending,
    dates,
    leaders: dates.filter(({ available }) => highestCount > 0 && available.length === highestCount),
  };
}

export type VotingResults = ReturnType<typeof summarizeVotes>;
