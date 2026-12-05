import { family, meetingDates, menuOptions, type MenuId } from '../data/christmas';

export type Vote = { personId: string } & (
  | { dateIds: string[]; menuId?: MenuId }
  | { dateIds?: never; menuId: MenuId }
);

const knownPeople = new Set(family.map(({ id }) => id));
const knownDates = new Set(meetingDates.map(({ id }) => id));

export function isFamilyMember(id: unknown): id is string {
  return typeof id === 'string' && knownPeople.has(id);
}

export function isMenuId(id: unknown): id is MenuId {
  return menuOptions.some((option) => option.id === id);
}

export function isVote(value: unknown): value is Vote {
  if (!value || typeof value !== 'object' || !('personId' in value) || !isFamilyMember(value.personId)) return false;
  const hasMenu = 'menuId' in value;
  if (hasMenu && !isMenuId(value.menuId)) return false;
  if (!('dateIds' in value)) return hasMenu;
  const { dateIds } = value;
  return Array.isArray(dateIds)
    && dateIds.length <= knownDates.size
    && new Set(dateIds).size === dateIds.length
    && dateIds.every((id) => typeof id === 'string' && knownDates.has(id));
}

export function summarizeVotes(votes: Vote[]) {
  const voted = new Map(votes.map((vote) => [vote.personId, vote]));
  const voters = family.filter(({ id }) => voted.has(id));
  const pendingDates = family.filter(({ id }) => voted.get(id)?.dateIds === undefined);
  const pendingMenu = family.filter(({ id }) => voted.get(id)?.menuId === undefined);
  const dates = meetingDates.map((date) => ({
    ...date,
    available: voters.filter(({ id }) => voted.get(id)?.dateIds?.includes(date.id)),
  }));
  const highestCount = Math.max(0, ...dates.map(({ available }) => available.length));
  const menus = menuOptions.map((option) => ({
    ...option,
    voters: voters.filter(({ id }) => voted.get(id)?.menuId === option.id),
  }));

  return {
    total: family.length,
    participated: voters.length,
    voters,
    pendingDates,
    pendingMenu,
    dates,
    menus,
    leaders: dates.filter(({ available }) => highestCount > 0 && available.length === highestCount),
  };
}

export type VotingResults = ReturnType<typeof summarizeVotes>;
