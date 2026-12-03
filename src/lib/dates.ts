import { edition } from '../data/christmas';

const formatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function dateParts(id: string) {
  const date = new Date(id);
  const parts = formatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((value) => value.type === type)?.value ?? '';
  return {
    day: part('day'),
    month: part('month'),
    year: part('year'),
    weekday: part('weekday'),
    label: formatter.format(date),
  };
}

export function shortDate(id: string) {
  const { day, month, year } = dateParts(id);
  return Number(year) !== edition.year ? `${day} de ${month} de ${year}` : `${day} de ${month}`;
}

