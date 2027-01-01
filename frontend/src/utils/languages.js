export const LANG_LOCALE_MAP = {
  Spanish: 'es-ES',
  French: 'fr-FR',
  Italian: 'it-IT',
  Portuguese: 'pt-BR',
  Romanian: 'ro-RO',
  English: 'en-US',
  German: 'de-DE',
  Dutch: 'nl-NL',
  Swedish: 'sv-SE',
  Norwegian: 'nb-NO',
  Danish: 'da-DK',
  Japanese: 'ja-JP',
  Mandarin: 'zh-CN',
  Korean: 'ko-KR',
  Russian: 'ru-RU',
  Polish: 'pl-PL',
  Ukrainian: 'uk-UA',
  Czech: 'cs-CZ',
  Greek: 'el-GR',
  Arabic: 'ar-SA',
  Turkish: 'tr-TR',
  Persian: 'fa-IR',
  Hebrew: 'he-IL',
  Hindi: 'hi-IN',
  Bengali: 'bn-BD',
  Urdu: 'ur-PK',
  Punjabi: 'pa-IN',
  Vietnamese: 'vi-VN',
  Thai: 'th-TH',
  Indonesian: 'id-ID',
  Tagalog: 'fil-PH',
  Swahili: 'sw-KE'
};

export const DEFAULT_SCENARIO = {
  id: 'generic_hotel',
  title: 'Hotel Reception Desk',
  description: 'Check in to your hotel, explain you have a reservation, ask about breakfast, and get your room key.',
  character_name: 'Alex (Receptionist)',
  goals: [
    'Greet the receptionist',
    'State you have a booking',
    'Ask about breakfast timings',
    'Ask for the key'
  ]
};
