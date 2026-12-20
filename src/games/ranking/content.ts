// Ranking – Themen und Einträge. Besitzer: Spiele-Agent "ranking".
// Trikots nur als eigene Illustration aus Farben/Muster (keine Logos, keine Fotos). Eigene Formulierungen.

export type Pattern =
  | 'uni'
  | 'streifen'
  | 'ringel'
  | 'schaerpe'
  | 'halb'
  | 'mittelstreifen'
  | 'querband'
  | 'brustring'
  | 'schach'
  | 'zacken'
  | 'sterne'
  | 'raute'
  | 'aermellos'
  | 'aermel';

export interface Kit {
  c1: string;
  c2: string;
  c3?: string;
  c4?: string;
  p: Pattern;
}

export interface Item {
  /** Name */
  n: string;
  /** Unterzeile */
  s?: string;
  /** Flagge (ISO alpha-2, klein) */
  f?: string;
  /** Trikot-Illustration */
  k?: Kit;
  /** Wappen aus Vereinsfarben */
  c?: [string, string];
  /** Jahr/Zahl groß */
  y?: string;
}

export interface Theme {
  id: string;
  cat: string;
  title: string;
  items: Item[];
}

const k = (c1: string, c2: string, p: Pattern, c3?: string, c4?: string): Kit => ({ c1, c2, p, c3, c4 });
const pl = (n: string, f: string, s?: string): Item => ({ n, f, s });
const cl = (n: string, c1: string, c2: string, s?: string): Item => ({ n, c: [c1, c2], s });
const ev = (n: string, y: string, s?: string): Item => ({ n, y, s });
const tx = (n: string, s?: string): Item => ({ n, s });

export const CATS = ['Trikots', 'Spieler', 'Vereine', 'Stadien', 'Momente', 'Wettbewerbe', 'Fankultur'];

export const THEMES: Theme[] = [
  /* ---------- Trikots ---------- */
  {
    id: 'nationaltrikots',
    cat: 'Trikots',
    title: 'Kult-Nationaltrikots',
    items: [
      { n: 'Deutschland 1990', s: 'Weiß mit Zacken in Schwarz-Rot-Gold', k: k('#ffffff', '#111111', 'zacken', '#dd0000', '#ffce00') },
      { n: 'Niederlande 1988', s: 'Orange mit Rautenmuster', k: k('#ff7a00', '#ffa24d', 'raute') },
      { n: 'Kamerun 2002', s: 'Afrika-Cup: grün und ärmellos', k: k('#00843d', '#ffd200', 'aermellos') },
      { n: 'Kroatien', s: 'Rot-weißes Schachbrett', k: k('#ffffff', '#e1001a', 'schach') },
      { n: 'Nigeria 2018', s: 'Weiß, Ärmel mit grün-schwarzem Zickzack', k: k('#ffffff', '#00a651', 'aermel', '#111111') },
      { n: 'Mexiko 1998', s: 'Grün mit Azteken-Muster', k: k('#006847', '#2f8f63', 'raute') },
      { n: 'USA 1994', s: 'Auswärts: Jeans-Blau mit Sternen', k: k('#2a4a8c', '#ffffff', 'sterne') },
      { n: 'Dänemark 1986', s: 'Rot und Weiß in zwei Hälften', k: k('#c8102e', '#ffffff', 'halb') },
      { n: 'Argentinien', s: 'Himmelblau-weiß gestreift', k: k('#ffffff', '#75aadb', 'streifen') },
      { n: 'Peru', s: 'Weiß mit roter Schärpe', k: k('#ffffff', '#d91023', 'schaerpe') }
    ]
  },
  {
    id: 'vereinstrikots',
    cat: 'Trikots',
    title: 'Trikot-Klassiker der Welt',
    items: [
      { n: 'Juventus Turin', s: 'Schwarz-weiß gestreift', k: k('#ffffff', '#111111', 'streifen') },
      { n: 'Inter Mailand', s: 'Schwarz-blau gestreift', k: k('#0068a8', '#111111', 'streifen') },
      { n: 'AC Mailand', s: 'Rot-schwarz gestreift', k: k('#fb090b', '#111111', 'streifen') },
      { n: 'Boca Juniors', s: 'Blau mit gelbem Querband', k: k('#103f79', '#f3b229', 'querband') },
      { n: 'River Plate', s: 'Weiß mit roter Schärpe', k: k('#ffffff', '#e30613', 'schaerpe') },
      { n: 'Celtic Glasgow', s: 'Grün-weiß geringelt', k: k('#ffffff', '#018749', 'ringel') },
      { n: 'Ajax Amsterdam', s: 'Weiß mit breitem roten Mittelstreifen', k: k('#ffffff', '#d2122e', 'mittelstreifen') },
      { n: 'FC Barcelona', s: 'Blau-rot gestreift', k: k('#004d98', '#a50044', 'streifen') },
      { n: 'Athletic Bilbao', s: 'Rot-weiß gestreift', k: k('#ffffff', '#ee2523', 'streifen') },
      { n: 'Galatasaray', s: 'Gelb und Rot geteilt', k: k('#fdb912', '#a90432', 'halb') }
    ]
  },
  {
    id: 'vereinsfarben',
    cat: 'Trikots',
    title: 'Vereinsfarben Deutschland',
    items: [
      { n: 'Borussia Dortmund', s: 'Schwarz-Gelb', k: k('#fde100', '#111111', 'uni') },
      { n: 'FC Schalke 04', s: 'Königsblau-Weiß', k: k('#004d9d', '#ffffff', 'uni') },
      { n: 'Werder Bremen', s: 'Grün-Weiß', k: k('#1d9053', '#ffffff', 'uni') },
      { n: 'FC St. Pauli', s: 'Braun-Weiß', k: k('#5b3a29', '#ffffff', 'uni') },
      { n: 'VfB Stuttgart', s: 'Weiß mit rotem Brustring', k: k('#ffffff', '#e32219', 'brustring') },
      { n: '1. FC Köln', s: 'Rot-Weiß', k: k('#ffffff', '#ed1c24', 'uni') },
      { n: 'Borussia Mönchengladbach', s: 'Schwarz-Weiß-Grün', k: k('#ffffff', '#111111', 'uni') },
      { n: '1. FC Union Berlin', s: 'Rot-Weiß', k: k('#eb1923', '#ffffff', 'uni') },
      { n: 'FC Bayern München', s: 'Rot-Weiß', k: k('#dc052d', '#ffffff', 'uni') },
      { n: '1. FC Kaiserslautern', s: 'Rot-Weiß', k: k('#c8102e', '#ffffff', 'uni') }
    ]
  },

  /* ---------- Spieler ---------- */
  {
    id: 'weltfussballer',
    cat: 'Spieler',
    title: 'Weltfußballer',
    items: [
      pl('Lionel Messi', 'ar'),
      pl('Cristiano Ronaldo', 'pt'),
      pl('Ronaldinho', 'br'),
      pl('Zinédine Zidane', 'fr'),
      pl('Ronaldo', 'br', 'Der Brasilianer, „O Fenômeno“'),
      pl('Kaká', 'br'),
      pl('Luka Modrić', 'hr'),
      pl('Lothar Matthäus', 'de'),
      pl('Fabio Cannavaro', 'it'),
      pl('Rivaldo', 'br')
    ]
  },
  {
    id: 'torhueter',
    cat: 'Spieler',
    title: 'Torhüter-Legenden',
    items: [
      pl('Oliver Kahn', 'de'),
      pl('Manuel Neuer', 'de'),
      pl('Gianluigi Buffon', 'it'),
      pl('Iker Casillas', 'es'),
      pl('Peter Schmeichel', 'dk'),
      pl('Lew Jaschin', 'ru', 'Sowjetunion'),
      pl('Sepp Maier', 'de'),
      pl('Edwin van der Sar', 'nl'),
      pl('Petr Čech', 'cz'),
      pl('Thibaut Courtois', 'be')
    ]
  },
  {
    id: 'stuermer',
    cat: 'Spieler',
    title: 'Deutsche Stürmer',
    items: [
      pl('Gerd Müller', 'de'),
      pl('Miroslav Klose', 'de'),
      pl('Rudi Völler', 'de'),
      pl('Jürgen Klinsmann', 'de'),
      pl('Karl-Heinz Rummenigge', 'de'),
      pl('Uwe Seeler', 'de'),
      pl('Oliver Bierhoff', 'de'),
      pl('Mario Gomez', 'de'),
      pl('Lukas Podolski', 'de'),
      pl('Niclas Füllkrug', 'de')
    ]
  },
  {
    id: 'spielmacher',
    cat: 'Spieler',
    title: 'Spielmacher',
    items: [
      pl('Zinédine Zidane', 'fr'),
      pl('Xavi', 'es'),
      pl('Andrés Iniesta', 'es'),
      pl('Toni Kroos', 'de'),
      pl('Mesut Özil', 'de'),
      pl('Andrea Pirlo', 'it'),
      pl('Kevin De Bruyne', 'be'),
      pl('Luka Modrić', 'hr'),
      pl('Juan Román Riquelme', 'ar'),
      pl('Michael Ballack', 'de')
    ]
  },
  {
    id: 'dribbler',
    cat: 'Spieler',
    title: 'Dribbelkünstler',
    items: [
      pl('Lionel Messi', 'ar'),
      pl('Ronaldinho', 'br'),
      pl('Neymar', 'br'),
      pl('Franck Ribéry', 'fr'),
      pl('Arjen Robben', 'nl'),
      pl('Jay-Jay Okocha', 'ng'),
      pl('Eden Hazard', 'be'),
      pl('Jamal Musiala', 'de'),
      pl('Garrincha', 'br'),
      pl('Kylian Mbappé', 'fr')
    ]
  },
  {
    id: 'abwehr',
    cat: 'Spieler',
    title: 'Abwehrchefs',
    items: [
      pl('Franz Beckenbauer', 'de'),
      pl('Paolo Maldini', 'it'),
      pl('Sergio Ramos', 'es'),
      pl('Virgil van Dijk', 'nl'),
      pl('Fabio Cannavaro', 'it'),
      pl('Carles Puyol', 'es'),
      pl('John Terry', 'gb-eng'),
      pl('Mats Hummels', 'de'),
      pl('Jérôme Boateng', 'de'),
      pl('Philipp Lahm', 'de')
    ]
  },
  {
    id: 'wm2014',
    cat: 'Spieler',
    title: 'Weltmeister 2014',
    items: ['Manuel Neuer', 'Philipp Lahm', 'Mats Hummels', 'Jérôme Boateng', 'Bastian Schweinsteiger', 'Toni Kroos', 'Thomas Müller', 'Mesut Özil', 'Mario Götze', 'Miroslav Klose'].map((n) =>
      pl(n, 'de')
    )
  },
  {
    id: 'bayern',
    cat: 'Spieler',
    title: 'Bayern-Legenden',
    items: [
      pl('Gerd Müller', 'de'),
      pl('Franz Beckenbauer', 'de'),
      pl('Sepp Maier', 'de'),
      pl('Lothar Matthäus', 'de'),
      pl('Oliver Kahn', 'de'),
      pl('Philipp Lahm', 'de'),
      pl('Bastian Schweinsteiger', 'de'),
      pl('Thomas Müller', 'de'),
      pl('Franck Ribéry', 'fr'),
      pl('Arjen Robben', 'nl')
    ]
  },
  {
    id: 'bvb',
    cat: 'Spieler',
    title: 'BVB-Legenden',
    items: [
      pl('Michael Zorc', 'de'),
      pl('Lars Ricken', 'de'),
      pl('Matthias Sammer', 'de'),
      pl('Jürgen Kohler', 'de'),
      pl('Roman Weidenfeller', 'de'),
      pl('Marco Reus', 'de'),
      pl('Robert Lewandowski', 'pl'),
      pl('Mats Hummels', 'de'),
      pl('Łukasz Piszczek', 'pl'),
      pl('Stéphane Chapuisat', 'ch')
    ]
  },
  {
    id: 'kultfiguren',
    cat: 'Spieler',
    title: 'Bundesliga-Kultfiguren',
    items: [
      pl('Mario Basler', 'de'),
      pl('Ailton', 'br'),
      pl('Stefan Effenberg', 'de'),
      pl('Claudio Pizarro', 'pe'),
      pl('Raúl', 'es'),
      pl('Kevin Großkreutz', 'de'),
      pl('Hans Sarpei', 'gh'),
      pl('Ansgar Brinkmann', 'de'),
      pl('Thomas Müller', 'de'),
      pl('Max Kruse', 'de')
    ]
  },
  {
    id: 'trainer',
    cat: 'Spieler',
    title: 'Kulttrainer',
    items: [
      pl('Jürgen Klopp', 'de'),
      pl('Pep Guardiola', 'es'),
      pl('José Mourinho', 'pt'),
      pl('Carlo Ancelotti', 'it'),
      pl('Otto Rehhagel', 'de'),
      pl('Felix Magath', 'de'),
      pl('Christian Streich', 'de'),
      pl('Huub Stevens', 'nl'),
      pl('Sir Alex Ferguson', 'gb-sct'),
      pl('Giovanni Trapattoni', 'it')
    ]
  },
  {
    id: 'freistoss',
    cat: 'Spieler',
    title: 'Freistoß-Spezialisten',
    items: [
      pl('Juninho Pernambucano', 'br'),
      pl('David Beckham', 'gb-eng'),
      pl('Andrea Pirlo', 'it'),
      pl('Roberto Carlos', 'br'),
      pl('Ronaldinho', 'br'),
      pl('Cristiano Ronaldo', 'pt'),
      pl('Siniša Mihajlović', 'rs'),
      pl('Mario Basler', 'de'),
      pl('Lionel Messi', 'ar'),
      pl('Hakan Çalhanoğlu', 'tr')
    ]
  },
  {
    id: 'frisuren',
    cat: 'Spieler',
    title: 'Frisuren-Legenden',
    items: [
      pl('Carlos Valderrama', 'co', 'Blonde Lockenmähne'),
      pl('Roberto Baggio', 'it', 'Der Zopf'),
      pl('Ronaldo', 'br', 'Haarbüschel vorn, WM 2002'),
      pl('Paul Breitner', 'de', 'Afro der 70er'),
      pl('Rudi Völler', 'de', 'Locken und Schnauzer'),
      pl('David Beckham', 'gb-eng', 'Irokese, WM 2002'),
      pl('Marouane Fellaini', 'be', 'Riesiger Afro'),
      pl('Paul Pogba', 'fr', 'Muster und Farben'),
      pl('Abel Xavier', 'pt', 'Platinblond mit Bart'),
      pl('Taribo West', 'ng', 'Grüne Zöpfe, WM 1998')
    ]
  },
  {
    id: 'torjubel',
    cat: 'Spieler',
    title: 'Torjubel',
    items: [
      pl('Sprung mit „Siu“-Schrei', 'pt', 'Cristiano Ronaldo'),
      pl('Hechtsprung auf den Rasen', 'de', 'Jürgen Klinsmann'),
      pl('Baby-Wiege', 'br', 'Bebeto, WM 1994'),
      pl('Tanz an der Eckfahne', 'cm', 'Roger Milla, WM 1990'),
      pl('Meditation im Schneidersitz', 'no', 'Erling Haaland'),
      pl('Verschränkte Arme', 'fr', 'Kylian Mbappé'),
      pl('Roboter-Tanz', 'gb-eng', 'Peter Crouch'),
      pl('Salto', 'de', 'Miroslav Klose'),
      pl('„Why always me?“-Shirt', 'it', 'Mario Balotelli'),
      pl('Herz mit den Händen', 'gb-wls', 'Gareth Bale')
    ]
  },

  /* ---------- Vereine ---------- */
  {
    id: 'sympathie',
    cat: 'Vereine',
    title: 'Sympathie-Check Deutschland',
    items: [
      cl('FC Bayern München', '#dc052d', '#ffffff', 'München'),
      cl('Borussia Dortmund', '#fde100', '#111111', 'Dortmund'),
      cl('Bayer 04 Leverkusen', '#e32221', '#111111', 'Leverkusen'),
      cl('RB Leipzig', '#ffffff', '#dd0741', 'Leipzig'),
      cl('1. FC Union Berlin', '#eb1923', '#ffffff', 'Berlin'),
      cl('SC Freiburg', '#e2001a', '#111111', 'Freiburg'),
      cl('Eintracht Frankfurt', '#111111', '#e1000f', 'Frankfurt'),
      cl('VfB Stuttgart', '#ffffff', '#e32219', 'Stuttgart'),
      cl('FC St. Pauli', '#5b3a29', '#ffffff', 'Hamburg'),
      cl('Werder Bremen', '#1d9053', '#ffffff', 'Bremen')
    ]
  },
  {
    id: 'tradition',
    cat: 'Vereine',
    title: 'Traditionsvereine',
    items: [
      cl('FC Schalke 04', '#004d9d', '#ffffff', 'Gelsenkirchen'),
      cl('Hamburger SV', '#0a3f86', '#ffffff', 'Hamburg'),
      cl('Hertha BSC', '#005ca9', '#ffffff', 'Berlin'),
      cl('1. FC Kaiserslautern', '#c8102e', '#ffffff', 'Kaiserslautern'),
      cl('1. FC Nürnberg', '#aa1124', '#111111', 'Nürnberg'),
      cl('Fortuna Düsseldorf', '#da251d', '#ffffff', 'Düsseldorf'),
      cl('Hannover 96', '#111111', '#00a54f', 'Hannover'),
      cl('Karlsruher SC', '#0033a0', '#ffffff', 'Karlsruhe'),
      cl('TSV 1860 München', '#6cace4', '#ffffff', 'München'),
      cl('Dynamo Dresden', '#fdd800', '#111111', 'Dresden')
    ]
  },
  {
    id: 'topklubs',
    cat: 'Vereine',
    title: 'Europas Topklubs',
    items: [
      cl('Real Madrid', '#ffffff', '#febe10', 'Spanien'),
      cl('FC Barcelona', '#a50044', '#004d98', 'Spanien'),
      cl('Manchester United', '#da291c', '#fbe122', 'England'),
      cl('FC Liverpool', '#c8102e', '#ffffff', 'England'),
      cl('Juventus Turin', '#111111', '#ffffff', 'Italien'),
      cl('AC Mailand', '#fb090b', '#111111', 'Italien'),
      cl('Inter Mailand', '#0068a8', '#111111', 'Italien'),
      cl('Paris Saint-Germain', '#004170', '#da291c', 'Frankreich'),
      cl('Manchester City', '#6cabdd', '#ffffff', 'England'),
      cl('FC Chelsea', '#034694', '#ffffff', 'England')
    ]
  },
  {
    id: 'kultklubs',
    cat: 'Vereine',
    title: 'Kultklubs weltweit',
    items: [
      cl('Boca Juniors', '#103f79', '#f3b229', 'Argentinien'),
      cl('River Plate', '#ffffff', '#e30613', 'Argentinien'),
      cl('Celtic Glasgow', '#018749', '#ffffff', 'Schottland'),
      cl('SSC Neapel', '#12a0d7', '#ffffff', 'Italien'),
      cl('Galatasaray', '#fdb912', '#a90432', 'Türkei'),
      cl('Flamengo', '#c4161c', '#111111', 'Brasilien'),
      cl('Olympique Marseille', '#2faee0', '#ffffff', 'Frankreich'),
      cl('Athletic Bilbao', '#ee2523', '#ffffff', 'Spanien'),
      cl('Feyenoord', '#e3000f', '#ffffff', 'Niederlande'),
      cl('Beşiktaş', '#111111', '#ffffff', 'Türkei')
    ]
  },
  {
    id: 'nationalteams',
    cat: 'Vereine',
    title: 'Nationalmannschaften',
    items: [
      pl('Deutschland', 'de'),
      pl('Brasilien', 'br'),
      pl('Argentinien', 'ar'),
      pl('Frankreich', 'fr'),
      pl('Spanien', 'es'),
      pl('Italien', 'it'),
      pl('England', 'gb-eng'),
      pl('Niederlande', 'nl'),
      pl('Portugal', 'pt'),
      pl('Kroatien', 'hr')
    ]
  },

  /* ---------- Stadien ---------- */
  {
    id: 'stadien-welt',
    cat: 'Stadien',
    title: 'Stadien der Welt',
    items: [
      pl('Maracanã', 'br', 'Rio de Janeiro'),
      pl('La Bombonera', 'ar', 'Buenos Aires'),
      pl('Camp Nou', 'es', 'Barcelona'),
      pl('Santiago Bernabéu', 'es', 'Madrid'),
      pl('Anfield', 'gb-eng', 'Liverpool'),
      pl('Old Trafford', 'gb-eng', 'Manchester'),
      pl('San Siro', 'it', 'Mailand'),
      pl('Wembley', 'gb-eng', 'London'),
      pl('Celtic Park', 'gb-sct', 'Glasgow'),
      pl('Estadio Azteca', 'mx', 'Mexiko-Stadt')
    ]
  },
  {
    id: 'stadien-de',
    cat: 'Stadien',
    title: 'Stadien in Deutschland',
    items: [
      pl('Signal Iduna Park', 'de', 'Dortmund'),
      pl('Allianz Arena', 'de', 'München'),
      pl('Stadion An der Alten Försterei', 'de', 'Berlin'),
      pl('Millerntor-Stadion', 'de', 'Hamburg'),
      pl('Volksparkstadion', 'de', 'Hamburg'),
      pl('Weserstadion', 'de', 'Bremen'),
      pl('Veltins-Arena', 'de', 'Gelsenkirchen'),
      pl('RheinEnergieStadion', 'de', 'Köln'),
      pl('Fritz-Walter-Stadion', 'de', 'Kaiserslautern'),
      pl('Olympiastadion', 'de', 'Berlin')
    ]
  },

  /* ---------- Momente ---------- */
  {
    id: 'wm-momente',
    cat: 'Momente',
    title: 'WM-Momente',
    items: [
      ev('Das Wembley-Tor', '1966', 'England gegen Deutschland im Finale'),
      ev('Die „Hand Gottes“', '1986', 'Maradona gegen England'),
      ev('Brehmes Elfmeter im Finale', '1990', 'Deutschland wird Weltmeister'),
      ev('Ronaldos Doppelpack im Finale', '2002', 'Brasilien gegen Deutschland'),
      ev('Das Sommermärchen', '2006', 'Die Heim-WM'),
      ev('Zidanes Kopfstoß', '2006', 'Finale gegen Italien'),
      ev('Iniestas Siegtor im Finale', '2010', 'Spanien wird Weltmeister'),
      ev('Das 7:1 gegen Brasilien', '2014', 'Halbfinale in Belo Horizonte'),
      ev('Götzes Siegtor im Finale', '2014', 'Deutschland gegen Argentinien'),
      ev('Messi holt den WM-Titel', '2022', 'Finale gegen Frankreich')
    ]
  },
  {
    id: 'cl-momente',
    cat: 'Momente',
    title: 'Champions-League-Momente',
    items: [
      ev('Dortmund holt den Henkelpott', '1997', 'Finale gegen Juventus'),
      ev('Manchester Uniteds Last-Minute-Wende', '1999', 'Finale gegen Bayern'),
      ev('Das Wunder von Istanbul', '2005', 'Liverpool gegen Mailand'),
      ev('Das „Finale dahoam“', '2012', 'Bayern verliert gegen Chelsea'),
      ev('Das deutsche Finale in Wembley', '2013', 'Bayern gegen Dortmund'),
      ev('Barcelonas 6:1 gegen Paris', '2017', 'Achtelfinale'),
      ev('Liverpools 4:0 gegen Barcelona', '2019', 'Halbfinale'),
      ev('Bayerns 8:2 gegen Barcelona', '2020', 'Viertelfinale in Lissabon'),
      ev('Real Madrids drei Titel in Serie', '2018', '2016, 2017, 2018'),
      ev('Real schlägt Dortmund in Wembley', '2024', 'Finale')
    ]
  },
  {
    id: 'bl-momente',
    cat: 'Momente',
    title: 'Bundesliga-Momente',
    items: [
      ev('Kaiserslautern Meister als Aufsteiger', '1998'),
      ev('Schalke, Meister für vier Minuten', '2001'),
      ev('Stuttgart wird Meister', '2007'),
      ev('Wolfsburg wird Meister', '2009'),
      ev('Dortmunds Double', '2012'),
      ev('Lewandowski: fünf Tore in neun Minuten', '2015', 'Gegen Wolfsburg'),
      ev('Der HSV steigt erstmals ab', '2018'),
      ev('Lewandowskis 41 Saisontore', '2021', 'Rekord'),
      ev('Union Berlin in der Champions League', '2023'),
      ev('Leverkusen Meister ohne Niederlage', '2024')
    ]
  },
  {
    id: 'transfers',
    cat: 'Momente',
    title: 'Transfers, die Wirbel machten',
    items: [
      ev('Neuer von Schalke zu Bayern', '2011'),
      ev('Götze von Dortmund zu Bayern', '2013'),
      ev('Lewandowski von Dortmund zu Bayern', '2014'),
      ev('Neymar von Barcelona zu Paris', '2017'),
      ev('Ronaldo von Real zu Juventus', '2018'),
      ev('Messi von Barcelona zu Paris', '2021'),
      ev('Haaland von Dortmund zu Manchester City', '2022'),
      ev('Ronaldo nach Saudi-Arabien', '2023', 'Zu Al-Nassr'),
      ev('Kane von Tottenham zu Bayern', '2023'),
      ev('Mbappé von Paris zu Real Madrid', '2024')
    ]
  },

  /* ---------- Wettbewerbe ---------- */
  {
    id: 'wettbewerbe',
    cat: 'Wettbewerbe',
    title: 'Wettbewerbe',
    items: ['Champions League', 'Europa League', 'Conference League', 'Weltmeisterschaft', 'Europameisterschaft', 'DFB-Pokal', 'Copa América', 'Afrika-Cup', 'Nations League', 'Klub-WM'].map((n) => tx(n))
  },
  {
    id: 'ligen',
    cat: 'Wettbewerbe',
    title: 'Ligen',
    items: [
      pl('Premier League', 'gb-eng'),
      pl('Bundesliga', 'de'),
      pl('La Liga', 'es'),
      pl('Serie A', 'it'),
      pl('Ligue 1', 'fr'),
      pl('Eredivisie', 'nl'),
      pl('2. Bundesliga', 'de'),
      pl('Süper Lig', 'tr'),
      pl('Saudi Pro League', 'sa'),
      pl('Major League Soccer', 'us')
    ]
  },
  {
    id: 'derbys',
    cat: 'Wettbewerbe',
    title: 'Derbys',
    items: [
      pl('Revierderby', 'de', 'Dortmund gegen Schalke'),
      pl('Nordderby', 'de', 'HSV gegen Werder'),
      pl('Rheinderby', 'de', 'Köln gegen Gladbach'),
      pl('Hamburger Stadtderby', 'de', 'HSV gegen St. Pauli'),
      pl('Superclásico', 'ar', 'Boca gegen River'),
      pl('El Clásico', 'es', 'Real gegen Barça'),
      pl('Derby della Madonnina', 'it', 'Milan gegen Inter'),
      pl('Old Firm', 'gb-sct', 'Celtic gegen Rangers'),
      pl('North London Derby', 'gb-eng', 'Arsenal gegen Tottenham'),
      pl('Istanbul-Derby', 'tr', 'Fenerbahçe gegen Galatasaray')
    ]
  },

  /* ---------- Fankultur ---------- */
  {
    id: 'snacks',
    cat: 'Fankultur',
    title: 'Stadion-Snacks',
    items: ['Bratwurst', 'Currywurst', 'Pommes', 'Brezel', 'Frikadelle', 'Steak im Brötchen', 'Nachos', 'Glühwein im Winter', 'Sonnenblumenkerne'].map((n) => tx(n))
  },
  {
    id: 'anstoss',
    cat: 'Fankultur',
    title: 'Anstoßzeiten',
    items: [
      ev('Freitagabend', '20:30', 'Bundesliga'),
      ev('Samstagnachmittag', '15:30', 'Bundesliga'),
      ev('Topspiel am Samstag', '18:30', 'Bundesliga'),
      ev('Sonntagnachmittag', '15:30', 'Bundesliga'),
      ev('Sonntag früher Abend', '17:30', 'Bundesliga'),
      ev('Sonntagabend', '19:30', 'Bundesliga'),
      ev('Champions-League-Abend', '21:00', 'Dienstag/Mittwoch'),
      ev('Frühes Champions-League-Spiel', '18:45', 'Dienstag/Mittwoch')
    ]
  },
  {
    id: 'positionen',
    cat: 'Fankultur',
    title: 'Positionen',
    items: ['Torwart', 'Innenverteidiger', 'Außenverteidiger', 'Sechser', 'Achter', 'Zehner', 'Flügelspieler', 'Mittelstürmer', 'Libero', 'Falsche Neun'].map((n) => tx(n))
  },
  {
    id: 'maskottchen',
    cat: 'Fankultur',
    title: 'Maskottchen',
    items: [
      tx('Hennes', '1. FC Köln – echter Geißbock'),
      tx('Berni', 'FC Bayern – Bär'),
      tx('Emma', 'Borussia Dortmund – Biene'),
      tx('Fritzle', 'VfB Stuttgart – Krokodil'),
      tx('Attila', 'Eintracht Frankfurt – echter Adler'),
      tx('Hermann', 'Hamburger SV – Dino'),
      tx('Jünter', 'Borussia Mönchengladbach – Fohlen'),
      tx('Ritter Keule', '1. FC Union Berlin'),
      tx('Herthinho', 'Hertha BSC – Bär'),
      tx('Erwin', 'FC Schalke 04')
    ]
  },
  {
    id: 'erlebnisse',
    cat: 'Fankultur',
    title: 'Stadion-Erlebnisse',
    items: [
      tx('Flutlichtspiel unter der Woche'),
      tx('Stehplatz in der Kurve'),
      tx('Choreo vor dem Anpfiff'),
      tx('Hymne mit hochgehaltenen Schals'),
      tx('Siegtor in der Nachspielzeit'),
      tx('Auswärtsfahrt mit dem Fanbus'),
      tx('Elfmeterschießen live'),
      tx('Pokalabend im Schneetreiben')
    ]
  }
];

export const TIER_SETS: Record<string, { label: string; tiers: string[] }> = {
  klassisch: { label: 'Klassisch', tiers: ['Zucker', 'Stark', 'Solide', 'Meh', 'Belastend'] },
  liga: { label: 'Liga', tiers: ['Champions League', 'Bundesliga', '2. Liga', 'Regionalliga', 'Kreisliga'] },
  kader: { label: 'Kader', tiers: ['Weltfußballer', 'Stammspieler', 'Joker', 'Ersatzbank', 'Tribüne'] },
  noten: { label: 'Noten', tiers: ['Sehr gut', 'Gut', 'Befriedigend', 'Ausreichend', 'Mangelhaft'] }
};
