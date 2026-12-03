export const edition = {
  year: 2026,
  demo: true,
};

export interface FamilyMember {
  id: string;
  name: string;
  photo?: string;
}

export const family: FamilyMember[] = [
  { id: 'neus', name: 'Neus' },
  { id: 'miguel', name: 'Miguel' },
  { id: 'jaume', name: 'Jaume' },
  { id: 'albert', name: 'Albert' },
  { id: 'patri', name: 'Patri' },
  { id: 'maria', name: 'Maria' },
  { id: 'maria_esperanza', name: 'Maria Esperanza' },
  { id: 'biel_padre', name: 'Biel (padre)' },
  { id: 'biel_hijo', name: 'Biel (hijo)' },
  { id: 'predina_danita', name: 'Predina Danita' },
];

export interface MeetingDate {
  id: string;
  occasion?: string;
}

export const meetingDates: MeetingDate[] = [
  { id: '2026-12-24', occasion: 'Nochebuena' },
  { id: '2026-12-25', occasion: 'Navidad' },
  { id: '2026-12-26' },
  { id: '2026-12-27' },
  { id: '2026-12-31', occasion: 'Nochevieja' },
  { id: '2027-01-01', occasion: 'Año Nuevo' },
];
