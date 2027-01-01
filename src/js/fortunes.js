// ZINN-ORAKEL 2000 — the fortune deck.
// 12 classic Zinngießen/Bleigießen figures (the classes the tiny oracle
// was actually trained on — see src/assets/oracle-weights.json), German-first
// with English subtitles, grounded in traditional Silvester meanings.
// Glyphs are hand-cut woodcut-style strokes, viewBox 0 0 100 100,
// stroke="currentColor" — they double as tray figures, card ghosts,
// ledger marks and Deutungsbuch plates.

// ---- glyphs: every drawable figure (includes tray-only shapes) ----
export const GLYPHS = {
  cat: 'M50 24 a26 26 0 1 0 0.1 0 M32 34 L24 12 L46 26 M68 34 L76 12 L54 26 M50 46 h0.1 M38 56 h24 M24 60 L14 56 M24 68 L14 70 M76 60 L86 56 M76 68 L86 70',
  clock: 'M50 16 a34 34 0 1 0 0.1 0 M50 50 V30 M50 50 L64 58',
  crown: 'M16 62 L24 28 L38 46 L50 20 L62 46 L76 28 L84 62 Z M16 72 H84',
  fish: 'M20 50 Q46 26 70 50 Q46 74 20 50 Z M70 50 L88 36 L88 64 Z M36 46 a2.5 2.5 0 1 0 0.1 0',
  key: 'M30 48 a13 13 0 1 0 0.1 0 M40 40 L80 76 M70 66 L62 74 M80 76 L88 68',
  moon: 'M64 12 A40 40 0 1 0 64 88 A31 31 0 1 1 64 12 Z',
  mushroom: 'M16 48 Q16 14 50 14 Q84 14 84 48 Z M40 48 Q36 74 46 86 H56 Q64 68 60 48 M34 32 a3 3 0 1 0 0.1 0 M62 26 a3 3 0 1 0 0.1 0',
  pig: 'M20 60 Q18 34 46 32 Q74 30 74 56 Q74 76 46 76 Q20 76 20 60 Z M78 52 a8 7 0 1 0 0.1 0 M60 34 L70 20 L72 38 M20 58 Q6 52 12 40 M38 52 a2 2 0 1 0 0.1 0',
  sailboat: 'M14 66 H86 M20 66 L80 66 L70 78 L30 78 Z M50 10 L50 60 M50 14 L76 56 L50 56 M50 20 L28 56 L50 56',
  star: 'M50 10 L62 40 L94 40 L68 60 L78 90 L50 71 L22 90 L32 60 L6 40 L38 40 Z',
  swan: 'M24 76 Q20 50 44 44 Q70 38 68 20 Q80 22 76 38 Q84 42 82 50 Q74 56 60 54 Q40 52 38 76 Z M76 26 a2.5 2.5 0 1 0 0.1 0 M64 20 Q76 12 74 22',
  tree: 'M50 8 L74 42 H26 Z M50 30 L86 74 H14 Z M45 74 H55 V88 H45 Z',
  // tray-only cosmetic figures
  anchor: 'M50 84 C34 80 24 66 24 52 M50 84 C66 80 76 66 76 52 M50 32 V84 M30 44 H70 M40 22 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0',
  heart: 'M50 84 C22 62 14 42 22 30 C30 18 44 24 50 36 C56 24 70 18 78 30 C86 42 78 62 50 84 Z',
  kugel: 'M50 14 a36 36 0 1 0 0.1 0',
};

// ---- the oracle's 12 classes, in weights class order ----
export const FORTUNES = [
  {
    cls: 'cat', name: 'Die Katze', article: 'f',
    meaning: 'Eigensinn und Selbstvertrauen',
    meaning_en: 'Obstinacy & self-belief',
    de: 'Die Katze! Das Jahr gehört den Eigenwilligen. Du gehst deine Richtung, schnurrst über Zweifel hinweg, und am Ende sitzt du oben — auf dem Fensterbrett der Welt.',
    en: 'The cat! This year belongs to the headstrong. You take your own path, purr past doubt, and end up on top — on the windowsill of the world.',
    murmel: 'Neun Leben, ein Plan.',
  },
  {
    cls: 'clock', name: 'Die Uhr', article: 'f',
    meaning: 'Zeit und Wendepunkt',
    meaning_en: 'Time & turning points',
    de: 'Die Uhr! Die Zeit arbeitet dieses Mal für dich. Ein Moment kommt, den du erkennen wirst, wenn er klingelt — und dann: keine Angst, einfach durch die Tür.',
    en: 'The clock! Time is working for you this year. A moment will come that rings when it arrives — and then: no fear, straight through the door.',
    murmel: 'Tickt noch. Guter Zustand für eine Uhr.',
  },
  {
    cls: 'crown', name: 'Die Krone', article: 'f',
    meaning: 'Anerkennung und Erfolg',
    meaning_en: 'Recognition & success',
    de: 'Die Krone! Das Jahr kürt dich. Was du anpackst, gerät in gute Hände — und die anderen Hände applaudieren. Trag sie leicht: Sie gehört dir.',
    en: 'The crown! The year elects you. Whatever you take on lands in good hands — and the other hands applaud. Wear it lightly: it\u2019s yours.',
    murmel: 'Elf Prozent Krone, hundert Prozent Haltung.',
  },
  {
    cls: 'fish', name: 'Der Fisch', article: 'm',
    meaning: 'Geldsegen und Glück',
    meaning_en: 'Fortune & money',
    de: 'Der Fisch! Etwas Gutes schwimmt dir zu — Geld, Mut oder eine gute Nachricht. Steck die Angel nicht zu tief: Dies Jahr beißt auch der dicke Fisch an.',
    en: 'The fish! Something good is swimming your way — money, courage, or good news. Don\u2019t cast too deep: this year even the fat fish bites.',
    murmel: 'Schwimmt. Also praktisch fliegend.',
  },
  {
    cls: 'key', name: 'Der Schlüssel', article: 'm',
    meaning: 'Chancen und Lösungen',
    meaning_en: 'Chances & solutions',
    de: 'Der Schlüssel! Eine Tür, die zugeblieben wirkte, springt auf. Das Jahr hat die passenden Schlösser für alle deine absichtlich verschlossenen Türen — und zwar in der richtigen Reihenfolge.',
    en: 'The key! A door that seemed stuck shut springs open. The year has the right locks for every door you meant to keep shut — and in the right order, too.',
    murmel: 'Drei Zähne im Bart des Schlosses.',
  },
  {
    cls: 'moon', name: 'Der Mond', article: 'm',
    meaning: 'Träume und Geheimnisse',
    meaning_en: 'Dreams & secrets',
    de: 'Der Mond! Nicht alles zeigt sich bei Tag. Etwas in dir reift im Verborgenen, und wenn es aufsteigt, willst du es nicht mehr stoppen. Schlaf gut — das Jahr arbeitet nachts für dich.',
    en: 'The moon! Not everything shows itself at noon. Something in you ripens in the dark, and when it rises you won\u2019t want to stop it. Sleep well — the year works nights for you.',
    murmel: 'Nicht aus Käse. Fast sicher.',
  },
  {
    cls: 'mushroom', name: 'Der Pilz', article: 'm',
    meaning: 'Glück im Wachsen',
    meaning_en: 'Lucky growth',
    de: 'Der Pilz! Was klein anfängt, kann schnell stehen. Wachse ruhig ein bisschen über dich hinaus dies Jahr — nur auf die Giftpilze unterwegs verzichtest du besser.',
    en: 'The mushroom! What starts small can stand tall fast. Feel free to outgrow yourself a little this year — just skip the poisonous ones along the way.',
    murmel: 'Ein Pilz. Bedeutet: Waldgefühle.',
  },
  {
    cls: 'pig', name: 'Das Schwein', article: 'n',
    meaning: 'Glück pur — das Glücksschwein',
    meaning_en: 'Pure luck — the lucky pig',
    de: 'Das Schwein! Du hast es: das Glücksschwein des Jahres. Es bringt Wohlstand, Wurstwaren und die Fähigkeit, durch winzige Ritzen zu passen, wenn es darauf ankommt. Möge die Sau durchgehen!',
    en: 'The pig! You\u2019ve got it: the year\u2019s lucky pig. It brings prosperity, sausage, and the ability to fit through the tiniest gaps when it matters. Let the good times stampede!',
    murmel: 'Das Schwein ist sicher. Das Schwein ist immer sicher.',
  },
  {
    cls: 'sailboat', name: 'Das Schiff', article: 'n',
    meaning: 'Reise und Aufbruch',
    meaning_en: 'Journey & departure',
    de: 'Das Schiff! Das Jahr steht unter Segeln. Ein Wind kommt auf, der dich nimmt — pack das Nötigste, lass den Rest am Ufer, und stech in See. Land in Sicht heißt nur: neues Land.',
    en: 'The ship! The year is under sail. A wind is rising that will carry you — pack the essentials, leave the rest on the shore, and set out. Land ahoy just means: new land.',
    murmel: 'Sieben Prozent Rückenwind. Reicht.',
  },
  {
    cls: 'star', name: 'Der Stern', article: 'm',
    meaning: 'Hoffnung und Strahlkraft',
    meaning_en: 'Hope & radiance',
    de: 'Der Stern! Ein Wunsch von dir bekommt Leuchtkraft. Und wenn er aufgeht, siehst du: Die Nacht war nie gegen dich — sie war nur Kulisse.',
    en: 'The star! One of your wishes gets luminosity. And when it rises you\u2019ll see: the night was never against you — it was just scenery.',
    murmel: 'Vier Zacken mehr als ein Dreieck.',
  },
  {
    cls: 'swan', name: 'Der Schwan', article: 'm',
    meaning: 'Treue und Anmut',
    meaning_en: 'Fidelity & grace',
    de: 'Der Schwan! Was treu ist, bleibt treu. Dieses Jahr gleitest du durchs Wasser, als wäre es Seide — ruhig oben, kräftig unten, und wer dich sieht, vergisst dich nicht so schnell.',
    en: 'The swan! What is true stays true. This year you glide through the water as if it were silk — calm above, strong below, and whoever sees you won\u2019t forget you in a hurry.',
    murmel: 'Ruhig oben, wild unten. Klassischer Schwan.',
  },
  {
    cls: 'tree', name: 'Der Baum', article: 'm',
    meaning: 'Wachstum und Wurzeln',
    meaning_en: 'Growth & roots',
    de: 'Der Baum! Deine Wurzeln tragen, deine Krone will wachsen. Was du dies Jahr pflanzt, spendet Schatten, bevor du ihn nötig hast — aber der Stamm bleibt du.',
    en: 'The tree! Your roots hold, your crown wants room. What you plant this year gives shade before you need it — but the trunk stays you.',
    murmel: 'Blätter: 100 Prozent. Schätzung des Orakels.',
  },
];

export const BY_CLS = Object.fromEntries(FORTUNES.map((f) => [f.cls, f]));

// the four Zinnfiguren you can pick in the tray (cosmetic shape of the solid)
export const TRAY_FIGURES = [
  { glyphKey: 'pig', label: 'Das Schwein' },
  { glyphKey: 'heart', label: 'Das Herz' },
  { glyphKey: 'anchor', label: 'Der Anker' },
  { glyphKey: 'kugel', label: 'Die Kugel' },
];

export function glyphSvg(key, extra = '') {
  const d = GLYPHS[key] || GLYPHS.kugel;
  return `<svg viewBox="0 0 100 100" ${extra} fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}
