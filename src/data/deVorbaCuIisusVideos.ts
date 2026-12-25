export interface ShowVideoItem {
  id: string;
  title: string;
  seriesLabel?: string;
  publishedAt: string;
  dateLabel: string;
  summary: string;
  thumbnailUrl: string;
  /** Opțional: link direct MP4/WebM găzduit propriu (redare nativă fără logo extern) */
  videoUrl?: string;
}

export const FALLBACK_DE_VORBA_CU_IISUS_VIDEOS: ShowVideoItem[] = [
  {
    id: 'KWHlOsXaVn4',
    title: 'Devotați rugăciunii',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-31T04:00:06+00:00',
    dateLabel: '31 iulie 2026',
    summary:
      '„Stăruiți în rugăciune, vegheați în ea cu mulțumiri.” (Coloseni 4:2) A vă dedica rugăciunii înseamnă a urmări o relație intenționată, vie și constantă cu Creatorul vostru.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/KWHlOsXaVn4',
  },
  {
    id: '8KgW71hyNBA',
    title: 'Renunțarea',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-30T04:00:06+00:00',
    dateLabel: '30 iulie 2026',
    summary:
      '„Cel fără prihană rămâne totuși tare pe calea lui, cel cu mâinile curate se întărește tot mai mult.” (Iov 17:9) Cuvântul lui Dumnezeu ne călăuzește și ne dă putere să biruim ispitele.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/8KgW71hyNBA',
  },
  {
    id: 'HMNE0CU8k3Q',
    title: 'Dragoste statornică',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-29T04:00:06+00:00',
    dateLabel: '29 iulie 2026',
    summary:
      '„Să nu te părăsească bunătatea și credincioșia: leagă-ți-le la gât, scrie-le pe tăblița inimii tale!” (Proverbe 3:3) O reflecție despre loialitate, legământ și dragoste statornică.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/HMNE0CU8k3Q',
  },
  {
    id: 'mpxuaBNCkxg',
    title: 'Bucurați-vă întotdeauna',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-28T04:00:06+00:00',
    dateLabel: '28 iulie 2026',
    summary:
      '„Bucurați-vă întotdeauna în Domnul. Vă spun din nou: Bucurați-vă!” (Filipeni 4:4) Bucuria este un dar măreț pe care Dumnezeu l-a pus în inimile celor care Îl urmează.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/mpxuaBNCkxg',
  },
  {
    id: 'et4Z7lRggq0',
    title: 'Zile Fericite',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-27T04:00:06+00:00',
    dateLabel: '27 iulie 2026',
    summary:
      '„Plânsul își are vremea lui, și râsul își are vremea lui; bocitul își are vremea lui, și jucatul își are vremea lui.” (Eclesiastul 3:4) Să prețuim fiecare anotimp alături de Domnul.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/et4Z7lRggq0',
  },
  {
    id: 'ajETNoQC2zI',
    title: 'Conversații de dimineață',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-26T04:00:06+00:00',
    dateLabel: '26 iulie 2026',
    summary:
      '„Doamne, auzi-mi glasul dimineața! Dimineața, eu îmi îndrept rugăciunea spre Tine și aștept.” (Psalmul 5:3) Începe fiecare zi în liniște și părtășie cu Dumnezeu.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/ajETNoQC2zI',
  },
  {
    id: 'AnI13nS36Uw',
    title: 'Recunoștință întotdeauna',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-25T04:00:06+00:00',
    dateLabel: '25 iulie 2026',
    summary:
      '„Mulțumiți întotdeauna lui Dumnezeu și Tatăl pentru toate lucrurile, în numele Domnului nostru Isus Hristos.” (Efeseni 5:20) Puterea unei inimi mulțumitoare în fiecare zi.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/AnI13nS36Uw',
  },
  {
    id: 'CqZqOXOGHzw',
    title: 'Slujim împreună',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-24T04:00:06+00:00',
    dateLabel: '24 iulie 2026',
    summary:
      'Chemarea biblică la slujire și sprijin reciproc în familie și în comunitate, urmând exemplul Domnului Isus de a-i ajuta cu dragoste pe cei slabi.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/CqZqOXOGHzw',
  },
  {
    id: 'eapaAjDabsg',
    title: 'Decizia lui Dumnezeu',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-23T04:00:06+00:00',
    dateLabel: '23 iulie 2026',
    summary:
      '„Eu, zice Domnul, te voi învăța și-ți voi arăta calea pe care trebuie s-o urmezi, te voi sfătui și voi avea privirea îndreptată asupra ta.” (Psalmul 32:8)',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/eapaAjDabsg',
  },
  {
    id: 'EciiTFPyjys',
    title: 'Regula de Aur',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-22T04:00:06+00:00',
    dateLabel: '22 iulie 2026',
    summary:
      '„Ce voiți să vă facă vouă oamenii, faceți-le și voi la fel.” (Luca 6:31) Un cuvânt direct, aflat în inima mesajului creștin și a relațiilor sănătoase.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/EciiTFPyjys',
  },
  {
    id: 'ixrRxZN4NMo',
    title: 'Dragoste întotdeauna',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-21T04:00:06+00:00',
    dateLabel: '21 iulie 2026',
    summary:
      '„Dragostea acoperă totul, crede totul, nădăjduiește totul, suferă totul.” (1 Corinteni 13:7) O invitație la iubire răbdătoare și statornică.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/ixrRxZN4NMo',
  },
  {
    id: 'NgsA5JF2usw',
    title: 'Fiți un încurajator',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-20T04:00:06+00:00',
    dateLabel: '20 iulie 2026',
    summary:
      '„De aceea, mângâiați-vă și întăriți-vă unii pe alții, cum și faceți în adevăr.” (1 Tesaloniceni 5:11) Cum aducem lumină și nădejde prin cuvintele noastre.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/NgsA5JF2usw',
  },
  {
    id: 'MuuLsIHU1VY',
    title: 'Împreună în durere',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-19T04:00:26+00:00',
    dateLabel: '19 iulie 2026',
    summary:
      '„Fericiți cei ce plâng, căci aceia vor fi mângâiați.” (Matei 5:4) Prezența și mângâierea Domnului chiar și în cele mai grele clipe ale vieții.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/MuuLsIHU1VY',
  },
  {
    id: '0U0pdebLjZI',
    title: 'Mesajul direct',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-18T04:00:06+00:00',
    dateLabel: '18 iulie 2026',
    summary:
      '„Ferice de omul care… își găsește plăcerea în Legea Domnului.” (Psalmul 1:1-2) Despre binecuvântarea de a umbla zilnic în adevărul Scripturii.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/0U0pdebLjZI',
  },
  {
    id: 'AGkE9W02Gbg',
    title: 'Distinct și unic',
    seriesLabel: 'Familia după inima Lui!',
    publishedAt: '2026-07-17T04:00:06+00:00',
    dateLabel: '17 iulie 2026',
    summary:
      '„Am să-i fac un ajutor potrivit pentru el.” (Geneza 2:18) Cum Dumnezeu a creat fiecare om și fiecare familie cu un scop unic și frumos.',
    thumbnailUrl: '/api/shows/de-vorba-cu-iisus/thumbnail/AGkE9W02Gbg',
  },
];
