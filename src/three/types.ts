export type ExhibitId = 'core' | 'marketplace' | 'services' | 'games' | 'gallery' | 'vault';

export type MaterialFinish = 'obsidian' | 'titanium' | 'bronze';

export interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

export interface ExhibitDefinition {
  id: ExhibitId;
  code: string;
  label: { en: string; ru: string; ka: string };
  subtitle: { en: string; ru: string; ka: string };
  camera: CameraPreset;
  /** Offset when 2D page overlay covers the left/center so the 3D subject stays visually balanced */
  ambientCamera: CameraPreset;
}

export const EXHIBIT_DEFINITIONS: ExhibitDefinition[] = [
  {
    id: 'core',
    code: '01',
    label: { en: 'Core Monolith', ru: 'Монолит Ядра', ka: 'ბირთვის მონოლითი' },
    subtitle: {
      en: 'Flagship kinetic prism & gimbal array',
      ru: 'Флагманский кинетический кристалл и кольца',
      ka: 'მთავარი კინეტიკური პრიზმა და რგოლები',
    },
    camera: { pos: [5.4, 3.2, 6.2], target: [0, 1.55, 0] },
    ambientCamera: { pos: [5.8, 3.0, 6.6], target: [-1.45, 1.55, 0] },
  },
  {
    id: 'marketplace',
    code: '02',
    label: { en: 'Software Stack', ru: 'Стек Программ', ka: 'პროგრამების სტეკი' },
    subtitle: {
      en: 'Modular layered release architecture',
      ru: 'Многослойная архитектура релизов и сборок',
      ka: 'რელიზების მრავალშრიანი არქიტექტურა',
    },
    camera: { pos: [5.1, 3.3, 5.4], target: [0, 1.55, 0] },
    ambientCamera: { pos: [6.0, 3.2, 6.2], target: [-1.3, 1.55, 0] },
  },
  {
    id: 'services',
    code: '03',
    label: { en: 'Precision Forge', ru: 'Механика Услуг', ka: 'სერვისების მექანიზმი' },
    subtitle: {
      en: 'Interlocking engineering gear assembly',
      ru: 'Взаимосвязанный инженерный механизм',
      ka: 'დაკავშირებული საინჟინრო მექანიზმი',
    },
    camera: { pos: [4.8, 3.4, 5.8], target: [0, 1.5, 0] },
    ambientCamera: { pos: [5.9, 3.4, 6.3], target: [-1.2, 1.5, 0] },
  },
  {
    id: 'games',
    code: '04',
    label: { en: 'Arcade Matrix', ru: 'Игровая Матрица', ka: 'თამაშების მატრიცა' },
    subtitle: {
      en: 'Spatial voxel cube & orbital rings',
      ru: 'Пространственный воксельный куб и орбиты',
      ka: 'სივრცითი ვოქსელის კუბი და ორბიტები',
    },
    camera: { pos: [5.2, 2.9, 5.6], target: [0, 1.65, 0] },
    ambientCamera: { pos: [6.0, 3.0, 6.2], target: [-1.2, 1.6, 0] },
  },
  {
    id: 'gallery',
    code: '05',
    label: { en: 'NFT Vault', ru: 'Галерея Артефактов', ka: 'არტეფაქტების გალერეა' },
    subtitle: {
      en: 'Display crystal & collectible plinth',
      ru: 'Выставочный кристалл на подиуме',
      ka: 'საგამოფენო კრისტალი პოდიუმზე',
    },
    camera: { pos: [4.6, 2.8, 5.2], target: [0, 1.6, 0] },
    ambientCamera: { pos: [5.8, 2.9, 6.0], target: [-1.2, 1.55, 0] },
  },
  {
    id: 'vault',
    code: '06',
    label: { en: 'Ledger Safe', ru: 'Крипто Хранилище', ka: 'კრიპტო საცავი' },
    subtitle: {
      en: 'Hardware security ring & tumbler core',
      ru: 'Аппаратное кольцо защиты и замок',
      ka: 'უსაფრთხოების რგოლი და ბირთვი',
    },
    camera: { pos: [4.9, 3.0, 5.5], target: [0, 1.5, 0] },
    ambientCamera: { pos: [6.0, 3.1, 6.1], target: [-1.25, 1.5, 0] },
  },
];

export const FINISH_OPTIONS: {
  id: MaterialFinish;
  swatch: string;
  accent: string;
  label: { en: string; ru: string; ka: string };
}[] = [
  {
    id: 'obsidian',
    swatch: '#191D26',
    accent: '#94A3B8',
    label: { en: 'Obsidian', ru: 'Обсидиан', ka: 'ობსიდიანი' },
  },
  {
    id: 'titanium',
    swatch: '#CBD5E1',
    accent: '#7DD3FC',
    label: { en: 'Titanium', ru: 'Титан', ka: 'ტიტანი' },
  },
  {
    id: 'bronze',
    swatch: '#B07E4E',
    accent: '#F59E0B',
    label: { en: 'Bronze', ru: 'Бронза', ka: 'ბრინჯაო' },
  },
];
