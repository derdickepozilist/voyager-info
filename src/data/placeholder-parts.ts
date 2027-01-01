import type { PartsFile, Probe } from './types';

// Platzhalter, bis src/data/parts.json vorliegt. Er hat dasselbe Schema und
// enthält nur die Schüssel.
const both: Probe[] = ['voyager-1', 'voyager-2'];

export const placeholderParts: PartsFile = {
  schemaVersion: 1,
  sources: {
    'press-kit-1980': {
      title: 'Voyager 1 Encounters Saturn, Pressemappe 80-159',
      publisher: 'NASA, 1980',
      url: 'https://ntrs.nasa.gov/api/citations/19810001583/downloads/19810001583.pdf',
      retrieved: '2027-01-01',
    },
    'descanso-4': {
      title: 'Voyager Telecommunications (DESCANSO Design and Performance Summary 4)',
      publisher: 'NASA/JPL',
      url: 'https://descanso.jpl.nasa.gov/DPSummary/Descanso4--Voyager_new.pdf',
      retrieved: '2027-01-01',
    },
    'pds-rss': {
      title: 'Voyager 1 Radio Science Subsystem, Instrumentbeschreibung',
      publisher: 'NASA Planetary Data System',
      url: 'https://pds.nasa.gov/data/pds3/releases/latest/2020/202007-ppi/VG1-S-RSS-1-ROCC-V1.0/zzold/VG1_RSS_INST.CAT',
      retrieved: '2027-01-01',
    },
  },
  parts: [
    {
      id: 'high-gain-antenna',
      name: { de: 'Hochgewinnantenne', en: 'High-gain antenna' },
      parentId: null,
      summary:
        'Die große Schüssel bündelt den Funkverkehr mit der Erde. Im Zentrum sitzt das Horn für das X-Band. Auf dem Dreibein darüber sitzen der Subreflektor und das Horn für das S-Band.',
      summarySourceIds: ['press-kit-1980', 'descanso-4'],
      specs: [
        { id: 'diameter', label: 'Durchmesser', value: 3.66, unit: 'm', appliesTo: both, certainty: 'documented', sourceIds: ['press-kit-1980', 'descanso-4'] },
        { id: 'construction', label: 'Aufbau', value: 'Wabenkern aus Aluminium, auf beiden Seiten Deckschichten aus Graphit-Epoxid', unit: null, appliesTo: both, certainty: 'documented', sourceIds: ['press-kit-1980'] },
        { id: 'gain-x', label: 'Gewinn im X-Band', value: 48, unit: 'dBi', appliesTo: both, certainty: 'approximate', sourceIds: ['descanso-4'], note: 'Das Planetary Data System nennt für Voyager 1 47 dB.' },
        { id: 'gain-s', label: 'Gewinn im S-Band', value: 36, unit: 'dBi', appliesTo: both, certainty: 'approximate', sourceIds: ['descanso-4'] },
        { id: 'beam-x', label: 'Halbe Strahlbreite im X-Band', value: 0.32, unit: '°', appliesTo: ['voyager-1'], certainty: 'documented', sourceIds: ['pds-rss'], note: 'Winkel von der Strahlmitte bis zum Abfall auf die halbe Leistung.' },
        { id: 'beam-s', label: 'Halbe Strahlbreite im S-Band', value: 1.1, unit: '°', appliesTo: ['voyager-1'], certainty: 'documented', sourceIds: ['pds-rss'] },
        { id: 'downlink-v1', label: 'Sendefrequenz im X-Band', value: 8420.432097, unit: 'MHz', appliesTo: ['voyager-1'], certainty: 'documented', sourceIds: ['descanso-4'] },
        { id: 'downlink-v2', label: 'Sendefrequenz im X-Band', value: 8415, unit: 'MHz', appliesTo: ['voyager-2'], certainty: 'documented', sourceIds: ['descanso-4'] },
        { id: 'power-x', label: 'Sendeleistung im X-Band', value: '12 oder 18', unit: 'W', appliesTo: both, certainty: 'documented', sourceIds: ['descanso-4'], note: 'Leistung, die an der Antenne ankommt, in niedriger und hoher Stufe.' },
        { id: 'data-rate', label: 'Übliche Datenrate im Reiseflug', value: 160, unit: 'bit/s', appliesTo: both, certainty: 'documented', sourceIds: ['descanso-4'] },
      ],
    },
  ],
};

// Namen der übrigen gezeichneten Teile, solange ihre Daten noch fehlen.
export const drawnPartNames: Record<string, string> = {
  'high-gain-antenna': 'Hochgewinnantenne',
  'low-gain-antenna': 'Niedriggewinnantenne',
  bus: 'Bus',
  'golden-record': 'Golden Record',
  rtg: 'Radioisotopengeneratoren',
  'magnetometer-boom': 'Magnetometerausleger',
  'science-boom': 'Instrumentenausleger',
  'scan-platform': 'Scanplattform',
  'radio-astronomy-antennas': 'Radioastronomie-Antennen',
};
