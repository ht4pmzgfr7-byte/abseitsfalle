// Die Runde sagt – Fragen-Pool und Vorschlagslisten. Besitzer: Spiele-Agent "communitysagt".
// Eigene Formulierungen. Meinungsfragen, die Antworten liefert die Runde selbst.

export type QType = 'player' | 'club' | 'text';
export type HintKey =
  | 'land'
  | 'stadion'
  | 'trainer'
  | 'ausruester'
  | 'liga'
  | 'wettbewerb'
  | 'derby'
  | 'snack'
  | 'position'
  | 'regel'
  | 'anstoss'
  | 'moment'
  | 'kommentator'
  | 'wm';

export interface Question {
  q: string;
  type: QType;
  hints?: HintKey;
  /** kleiner Zusatz unter der Frage */
  note?: string;
}

export const QUESTIONS: Question[] = [
  // Spieler
  { q: 'Wer ist der beste Fußballer aller Zeiten?', type: 'player' },
  { q: 'Wer ist der beste Torwart aller Zeiten?', type: 'player' },
  { q: 'Wer war der größte Floptransfer der Bundesliga-Geschichte?', type: 'player' },
  { q: 'Wer war der beste Transfer des FC Bayern aller Zeiten?', type: 'player' },
  { q: 'Wer war der größte Floptransfer von Borussia Dortmund?', type: 'player' },
  { q: 'Wer war der größte Floptransfer von Real Madrid?', type: 'player' },
  { q: 'Wer war der größte Floptransfer von Schalke 04?', type: 'player' },
  { q: 'An welchen Spieler denkst du bei der Rückennummer 9?', type: 'player' },
  { q: 'An welchen Spieler denkst du bei der Rückennummer 10?', type: 'player' },
  { q: 'An welchen Spieler denkst du bei der Rückennummer 7?', type: 'player' },
  { q: 'Welchen Spieler hättest du gern zurück in der Bundesliga?', type: 'player' },
  { q: 'Wer im Fußball sollte mal die Klappe halten?', type: 'player', note: 'Spieler, Trainer, Funktionäre – alles erlaubt.' },
  { q: 'Wer ist der beste deutsche Fußballer aller Zeiten?', type: 'player' },
  { q: 'Wer ist gerade der beste Spieler der Bundesliga?', type: 'player' },
  { q: 'Wer ist der unterschätzteste Spieler der Bundesliga?', type: 'player' },
  { q: 'Wer ist der überschätzteste Spieler der Welt?', type: 'player' },
  { q: 'Wer hatte die legendärste Frisur im Fußball?', type: 'player' },
  { q: 'Wer ist der beste Freistoßschütze aller Zeiten?', type: 'player' },
  { q: 'Wer ist der beste Innenverteidiger aller Zeiten?', type: 'player' },
  { q: 'Wer ist der beste Stürmer der Gegenwart?', type: 'player' },
  { q: 'Wer wird der nächste Weltfußballer?', type: 'player' },
  { q: 'Wer ist der größte Bundesliga-Kultspieler?', type: 'player' },
  { q: 'Wer war der beste Kapitän der deutschen Nationalmannschaft?', type: 'player' },
  { q: 'Wem schaust du am liebsten beim Fußballspielen zu?', type: 'player' },
  { q: 'Wer ist der größte Dribbelkünstler aller Zeiten?', type: 'player' },
  { q: 'Wer hat den coolsten Torjubel?', type: 'player' },
  { q: 'Welcher Spieler hat die Bundesliga viel zu früh verlassen?', type: 'player' },
  { q: 'Welcher Ex-Profi ist der beste TV-Experte?', type: 'player' },
  { q: 'Wer war der beste Spieler der WM 2014?', type: 'player' },
  { q: 'Mit welchem Fußballer würdest du gern einen Abend verbringen?', type: 'player' },
  { q: 'Welcher Spieler polarisiert am meisten?', type: 'player' },
  { q: 'Wen schickst du zum Elfmeter, wenn es um alles geht?', type: 'player' },
  { q: 'Wer ist der beste Zehner aller Zeiten?', type: 'player' },
  { q: 'Welcher Spieler ist die größte Vereinsikone?', type: 'player' },
  { q: 'Wer ist das größte Talent im deutschen Fußball?', type: 'player' },

  // Vereine
  { q: 'Welcher Bundesliga-Verein nervt am meisten?', type: 'club' },
  { q: 'Welchen ausländischen Verein magst du am meisten?', type: 'club' },
  { q: 'Welcher Verein hat das schönste Wappen?', type: 'club' },
  { q: 'Welcher Verein hat die besten Fans in Deutschland?', type: 'club' },
  { q: 'Welcher Verein gehört unbedingt in die Bundesliga?', type: 'club' },
  { q: 'Welcher ist der größte Traditionsverein Deutschlands?', type: 'club' },
  { q: 'Welcher Verein hat die schönsten Vereinsfarben?', type: 'club' },
  { q: 'Wer wird als Nächstes Deutscher Meister – außer Bayern?', type: 'club' },
  { q: 'Für welchen Verein würdest du als Profi am liebsten spielen?', type: 'club' },
  { q: 'Welchen Verein kannst du überhaupt nicht leiden?', type: 'club' },
  { q: 'Welcher ist der größte Verein der Welt?', type: 'club' },
  { q: 'Welcher Verein wird ständig überschätzt?', type: 'club' },
  { q: 'Welcher Bundesliga-Verein hat diese Saison das schönste Heimtrikot?', type: 'club' },
  { q: 'Welcher Verein ist am sympathischsten?', type: 'club' },
  { q: 'Bei welchem Verein würdest du gern mal ein Heimspiel erleben?', type: 'club' },

  // Freitext mit Vorschlägen
  { q: 'Welches Land hat die verrücktesten Fans?', type: 'text', hints: 'land', note: 'Deutschland zählt nicht.' },
  { q: 'Welches ist das beste Stadion außerhalb Deutschlands?', type: 'text', hints: 'stadion' },
  { q: 'Welches ist das schönste Stadion in Deutschland?', type: 'text', hints: 'stadion' },
  { q: 'Wer ist der größte Kulttrainer?', type: 'text', hints: 'trainer' },
  { q: 'Welcher ist der beste Trikotausrüster?', type: 'text', hints: 'ausruester' },
  { q: 'Welche Nationalmannschaft spielt den schönsten Fußball?', type: 'text', hints: 'land' },
  { q: 'Welche Liga ist die spannendste der Welt?', type: 'text', hints: 'liga' },
  { q: 'Welcher Wettbewerb ist der coolste?', type: 'text', hints: 'wettbewerb' },
  { q: 'Welcher Trainer wäre perfekt für die Nationalmannschaft?', type: 'text', hints: 'trainer' },
  { q: 'Welches Derby ist das geilste der Welt?', type: 'text', hints: 'derby' },
  { q: 'Was ist das beste Stadionessen?', type: 'text', hints: 'snack' },
  { q: 'Welcher Fußballmoment hat dich am meisten geprägt?', type: 'text', hints: 'moment' },
  { q: 'Welche Position ist die coolste?', type: 'text', hints: 'position' },
  { q: 'In welches Land würdest du für ein Stadionerlebnis reisen?', type: 'text', hints: 'land' },
  { q: 'Welche Regel würdest du sofort abschaffen oder ändern?', type: 'text', hints: 'regel' },
  { q: 'Welcher Trainer ist an der Seitenlinie am unterhaltsamsten?', type: 'text', hints: 'trainer' },
  { q: 'Welche Anstoßzeit ist die beste?', type: 'text', hints: 'anstoss' },
  { q: 'Wer ist der beste Fußball-Kommentator?', type: 'text', hints: 'kommentator' },
  { q: 'Welche WM war die beste?', type: 'text', hints: 'wm' },
  { q: 'Welche Nationalmannschaft drückst du nach Deutschland am meisten die Daumen?', type: 'text', hints: 'land' },
  { q: 'Welche Liga außer der Bundesliga schaust du am liebsten?', type: 'text', hints: 'liga' }
];

export const HINTS: Record<HintKey, string[]> = {
  land: [
    'Argentinien', 'Brasilien', 'England', 'Schottland', 'Italien', 'Spanien', 'Frankreich', 'Niederlande', 'Türkei',
    'Griechenland', 'Polen', 'Kroatien', 'Serbien', 'Portugal', 'Marokko', 'Mexiko', 'Kolumbien', 'Uruguay', 'Japan',
    'USA', 'Belgien', 'Dänemark', 'Schweden', 'Österreich', 'Schweiz', 'Irland', 'Nordirland', 'Wales', 'Ungarn',
    'Tschechien', 'Ägypten', 'Senegal', 'Nigeria', 'Kamerun', 'Chile', 'Peru', 'Saudi-Arabien', 'Südkorea', 'Ukraine',
    'Norwegen', 'Island', 'Algerien', 'Tunesien', 'Ghana', 'Elfenbeinküste', 'Deutschland'
  ],
  stadion: [
    'Signal Iduna Park (Dortmund)', 'Allianz Arena (München)', 'Alte Försterei (Berlin)', 'Millerntor (Hamburg)',
    'Volksparkstadion (Hamburg)', 'Weserstadion (Bremen)', 'Veltins-Arena (Gelsenkirchen)', 'RheinEnergieStadion (Köln)',
    'Borussia-Park (Mönchengladbach)', 'MHPArena (Stuttgart)', 'Deutsche Bank Park (Frankfurt)', 'Olympiastadion (Berlin)',
    'Fritz-Walter-Stadion (Kaiserslautern)', 'Europa-Park Stadion (Freiburg)', 'BayArena (Leverkusen)', 'Ostseestadion (Rostock)',
    'Camp Nou (Barcelona)', 'Santiago Bernabéu (Madrid)', 'Metropolitano (Madrid)', 'Anfield (Liverpool)',
    'Old Trafford (Manchester)', 'Wembley (London)', 'San Siro (Mailand)', 'La Bombonera (Buenos Aires)',
    'Maracanã (Rio de Janeiro)', 'Celtic Park (Glasgow)', 'Estadio Azteca (Mexiko-Stadt)', 'Parc des Princes (Paris)',
    'Stadio Olimpico (Rom)', 'Estádio da Luz (Lissabon)', 'Johan Cruijff ArenA (Amsterdam)', 'Tottenham Hotspur Stadium (London)',
    'Stamford Bridge (London)', 'Emirates Stadium (London)', 'Vélodrome (Marseille)', 'Diego Armando Maradona (Neapel)'
  ],
  trainer: [
    'Jürgen Klopp', 'Pep Guardiola', 'José Mourinho', 'Carlo Ancelotti', 'Otto Rehhagel', 'Felix Magath', 'Christian Streich',
    'Julian Nagelsmann', 'Huub Stevens', 'Jupp Heynckes', 'Ottmar Hitzfeld', 'Joachim Löw', 'Hansi Flick', 'Thomas Tuchel',
    'Diego Simeone', 'Xabi Alonso', 'Louis van Gaal', 'Arsène Wenger', 'Sir Alex Ferguson', 'Friedhelm Funkel', 'Peter Neururer',
    'Giovanni Trapattoni', 'Urs Fischer', 'Christoph Daum', 'Ralf Rangnick', 'Marco Rose', 'Edin Terzić', 'Vincent Kompany',
    'Mikel Arteta', 'Zinédine Zidane', 'Lucien Favre', 'Niko Kovač', 'Steffen Baumgart', 'Sebastian Hoeneß'
  ],
  ausruester: [
    'Adidas', 'Nike', 'Puma', 'Hummel', 'Kappa', 'Umbro', 'New Balance', 'Macron', 'Joma', 'Castore', 'Errea', 'Uhlsport',
    'Jako', 'Under Armour', 'Lotto', 'Diadora', 'Le Coq Sportif'
  ],
  liga: [
    'Premier League', 'Bundesliga', 'La Liga', 'Serie A', 'Ligue 1', 'Eredivisie', '2. Bundesliga', '3. Liga', 'Süper Lig',
    'Primeira Liga', 'Saudi Pro League', 'MLS', 'Scottish Premiership', 'Brasileirão', 'Argentinische Liga', 'Championship',
    'Frauen-Bundesliga'
  ],
  wettbewerb: [
    'Champions League', 'Europa League', 'Conference League', 'Weltmeisterschaft', 'Europameisterschaft', 'DFB-Pokal',
    'Copa América', 'Afrika-Cup', 'Nations League', 'Klub-WM', 'Supercup', 'Copa Libertadores', 'FA Cup', 'Olympisches Turnier'
  ],
  derby: [
    'Revierderby (BVB – Schalke)', 'Nordderby (HSV – Werder)', 'Rheinderby (Köln – Gladbach)', 'Frankenderby (Nürnberg – Fürth)',
    'Berliner Derby (Hertha – Union)', 'Hamburger Derby (HSV – St. Pauli)', 'Superclásico (Boca – River)', 'El Clásico (Real – Barça)',
    'Madrider Derby (Real – Atlético)', 'Derby della Madonnina (Milan – Inter)', 'Derby d’Italia (Inter – Juventus)',
    'Derby della Capitale (Roma – Lazio)', 'Old Firm (Celtic – Rangers)', 'North London Derby (Arsenal – Tottenham)',
    'Merseyside Derby (Liverpool – Everton)', 'Manchester Derby (United – City)', 'Istanbul-Derby (Fenerbahçe – Galatasaray)',
    'Ewiges Derby (Roter Stern – Partizan)', 'Le Classique (PSG – Marseille)'
  ],
  snack: [
    'Bratwurst', 'Currywurst', 'Pommes', 'Brezel', 'Bier', 'Frikadelle', 'Pizza', 'Nachos', 'Steak im Brötchen', 'Kaffee',
    'Glühwein', 'Crêpes', 'Popcorn', 'Döner', 'Pie', 'Erdnüsse', 'Kartoffelsuppe', 'Sonnenblumenkerne'
  ],
  position: [
    'Torwart', 'Innenverteidiger', 'Außenverteidiger', 'Sechser', 'Achter', 'Zehner', 'Flügelspieler', 'Mittelstürmer', 'Libero',
    'Falsche Neun'
  ],
  regel: [
    'Abseits', 'Videobeweis', 'Handspiel-Regel', 'Lange Nachspielzeit', 'Gelb fürs Trikotausziehen', 'Elfmeterschießen',
    'Fünf Auswechslungen', 'Gelbsperren', 'Rückpassregel', 'Halbautomatisches Abseits', 'Torwart-Achtsekundenregel'
  ],
  anstoss: [
    'Freitag 20:30', 'Samstag 15:30', 'Samstag 18:30', 'Sonntag 15:30', 'Sonntag 17:30', 'Sonntag 19:30', 'Dienstag 21:00',
    'Mittwoch 21:00', 'Mittwoch 18:45', 'Samstag 13:00', 'Sonntag 13:30', 'Freitag 18:30'
  ],
  moment: [
    'Götzes Tor im WM-Finale 2014', 'Das 7:1 gegen Brasilien', 'Sommermärchen 2006', 'Champions-League-Finale 2013',
    'Finale dahoam 2012', 'Schalkes Meister der Herzen 2001', 'Leverkusens Saison ohne Niederlage', 'Messis WM-Titel 2022',
    'Liverpools Comeback in Istanbul 2005', 'Manchester United gegen Bayern 1999', 'Zidanes Kopfstoß 2006', 'EM-Titel 1996',
    'WM-Titel 1990', 'Dortmunds Champions-League-Sieg 1997', 'Lewandowskis fünf Tore in neun Minuten', 'Barcelonas 6:1 gegen Paris'
  ],
  kommentator: [
    'Béla Réthy', 'Tom Bartels', 'Wolff Fuss', 'Marcel Reif', 'Frank Buschmann', 'Steffen Simon', 'Werner Hansch', 'Gerd Gottlob',
    'Marco Hagemann', 'Kai Dittmann', 'Oliver Schmidt'
  ],
  wm: [
    'WM 1954 (Schweiz)', 'WM 1970 (Mexiko)', 'WM 1974 (Deutschland)', 'WM 1986 (Mexiko)', 'WM 1990 (Italien)', 'WM 1994 (USA)',
    'WM 1998 (Frankreich)', 'WM 2002 (Japan & Südkorea)', 'WM 2006 (Deutschland)', 'WM 2010 (Südafrika)', 'WM 2014 (Brasilien)',
    'WM 2018 (Russland)', 'WM 2022 (Katar)', 'WM 2026 (USA, Kanada & Mexiko)'
  ]
};
