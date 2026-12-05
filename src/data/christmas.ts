export const edition = {
  year: 2026,
  demo: false,
};

export interface FamilyMember {
  id: string;
  name: string;
  photo?: string;
  photoPosition?: string;
}

export const family: FamilyMember[] = [
  { id: 'neus', name: 'Neus', photo: '/assets/neus.jpg', photoPosition: '50% 14%' },
  { id: 'miguel', name: 'Miguel', photo: '/assets/miguel.png', photoPosition: '50% 14%' },
  { id: 'jaume', name: 'Jaume', photo: '/assets/jaume.jpg', photoPosition: '50% 10%' },
  { id: 'albert', name: 'Albert', photo: '/assets/albert.jpg', photoPosition: '50% 8%' },
  { id: 'patri', name: 'Patri', photo: '/assets/Patri.jpg', photoPosition: '50% 24%' },
  { id: 'maria', name: 'Maria', photo: '/assets/maria.jpg', photoPosition: '50% 24%' },
  { id: 'maria_esperanza', name: 'Maria Esperanza', photo: '/assets/maria-esperanza.jpg', photoPosition: '50% 8%' },
  { id: 'biel_padre', name: 'Biel (padre)', photo: '/assets/biel-padre.jpg', photoPosition: '50% 18%' },
  { id: 'biel_hijo', name: 'Biel (hijo)', photo: '/assets/Biel (hijo).png', photoPosition: '50% 18%' },
  { id: 'predina_danita', name: 'Predina Danita', photo: '/assets/predina-danita.jpg', photoPosition: '50% 26%' },
  { id: 'jaime_adulto', name: 'Jaime (padre)', photo: '/assets/jaime-adulto.jpg', photoPosition: '50% 8%' },
  { id: 'tonyi', name: 'Tonyi', photo: '/assets/Tonyi.jpg', photoPosition: '50% 14%' },
];

export interface MeetingDate {
  id: string;
  occasion?: string;
}

export const meetingDates: MeetingDate[] = [
  { id: '2026-12-24', occasion: 'Nochebuena' },
  { id: '2026-12-25', occasion: 'Navidad' },
  { id: '2026-12-26', occasion: 'Segona Festa' },
  { id: '2026-12-31', occasion: 'Nochevieja' },
  { id: '2027-01-01', occasion: 'Año Nuevo' },
  { id: '2027-01-06', occasion: 'Día de Reyes' },
];

export const menuOptions = [
  { id: 'porcella', name: 'Porçella', description: 'Lechona' },
  { id: 'xot', name: 'Xot', description: 'Cordero' },
] as const;

export type MenuId = (typeof menuOptions)[number]['id'];
