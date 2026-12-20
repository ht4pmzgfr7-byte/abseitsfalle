// Top 10 – Kategorien. Besitzer: Spiele-Agent "topzehn".
// kind 'rang': echte Rangliste Platz 1–10 mit Wert. kind 'offen': jede gültige Antwort aus dem Pool zählt (max. 10 Punkte).

export interface TItem {
  /** Anzeigename */
  n: string;
  /** Wert bei Ranglisten, z. B. "71 Tore" */
  v?: string;
  /** weitere gültige Schreibweisen */
  a?: string[];
}

export interface TList {
  id: string;
  title: string;
  /** Präzisierung, die der Quizmaster vorliest */
  sub?: string;
  kind: 'rang' | 'offen';
  items: TItem[];
  tipp?: string;
  stand?: string;
  /** besonders schwer – bevorzugt als Bonuskategorie */
  hard?: boolean;
}

const it = (s: string): TItem => {
  const [n, ...a] = s.split('|');
  return a.length ? { n, a } : { n };
};
const open = (id: string, title: string, sub: string, pool: string, tipp: string, extra: Partial<TList> = {}): TList => ({
  id,
  title,
  sub,
  kind: 'offen',
  items: pool.split(';').map((x) => it(x.trim())),
  tipp,
  ...extra
});
const rank = (id: string, title: string, sub: string, rows: [string, string][], tipp: string, stand?: string): TList => ({
  id,
  title,
  sub,
  kind: 'rang',
  items: rows.map(([n, v]) => ({ ...it(n), v })),
  tipp,
  stand
});

export const LISTS: TList[] = [
  rank(
    'em-titel',
    'Alle Europameister nach Titeln',
    'Die zehn Länder, die die Männer-EM gewonnen haben – sortiert nach Anzahl der Titel.',
    [
      ['Spanien', '4 Titel'],
      ['Deutschland|BRD|Westdeutschland', '3 Titel'],
      ['Italien', '2 Titel'],
      ['Frankreich', '2 Titel'],
      ['Sowjetunion|UdSSR', '1 Titel'],
      ['Tschechoslowakei|CSSR', '1 Titel'],
      ['Niederlande|Holland', '1 Titel'],
      ['Dänemark', '1 Titel'],
      ['Griechenland', '1 Titel'],
      ['Portugal', '1 Titel']
    ],
    'Zwei der Sieger gibt es als Staat nicht mehr.',
    'Stand: Dezember 2026'
  ),
  open(
    'wm1974-teams',
    'Teilnehmer der WM 1974',
    'Die 16 Länder der WM 1974 in der Bundesrepublik.',
    'BRD|Deutschland|Westdeutschland;DDR;Chile;Australien;Brasilien;Jugoslawien;Schottland;Zaire;Niederlande|Holland;Schweden;Bulgarien;Uruguay;Polen;Argentinien;Italien;Haiti',
    'Beide deutschen Staaten waren dabei – und ein Team aus der Karibik.',
    { hard: true }
  ),
  open(
    'em1996-teams',
    'Teilnehmer der EM 1996',
    'Die 16 Länder der EM 1996 in England.',
    'England;Schweiz;Niederlande|Holland;Schottland;Spanien;Bulgarien;Rumänien;Frankreich;Deutschland;Tschechien;Italien;Russland;Dänemark;Portugal;Türkei;Kroatien',
    'Der Finalgegner Deutschlands war Tschechien.'
  ),
  open(
    'wm2006-teams',
    'Teilnehmer der WM 2006',
    'Die 32 Länder der WM 2006 in Deutschland.',
    'Deutschland;Costa Rica;Polen;Ecuador;England;Paraguay;Trinidad und Tobago|Trinidad;Schweden;Argentinien;Elfenbeinküste;Serbien und Montenegro|Serbien;Niederlande|Holland;Mexiko;Iran;Angola;Portugal;Italien;Ghana;USA|Vereinigte Staaten;Tschechien;Brasilien;Kroatien;Australien;Japan;Frankreich;Schweiz;Südkorea|Korea;Togo;Spanien;Ukraine;Tunesien;Saudi-Arabien',
    'Zwei Länder bildeten damals noch einen gemeinsamen Staat.'
  ),
  open(
    'wm2026-orte',
    'Spielorte der WM 2026',
    'Die 16 Gastgeberstädte der WM 2026 in USA, Mexiko und Kanada.',
    'New York/New Jersey|New York|New Jersey;Los Angeles;Dallas;Houston;Atlanta;Miami;Seattle;San Francisco|Bay Area;Boston;Philadelphia;Kansas City;Mexiko-Stadt|Mexico City;Guadalajara;Monterrey;Toronto;Vancouver',
    'Kanada stellte zwei Städte, Mexiko drei.'
  ),
  rank(
    'dfb-tore',
    'Rekordtorschützen der deutschen Nationalmannschaft',
    'Die zehn Männer mit den meisten Länderspieltoren für Deutschland.',
    [
      ['Miroslav Klose|Klose', '71 Tore'],
      ['Gerd Müller', '68 Tore'],
      ['Lukas Podolski|Podolski|Poldi', '49 Tore'],
      ['Rudi Völler|Völler', '47 Tore'],
      ['Jürgen Klinsmann|Klinsmann', '47 Tore'],
      ['Karl-Heinz Rummenigge|Rummenigge', '45 Tore'],
      ['Thomas Müller', '45 Tore'],
      ['Uwe Seeler|Seeler', '43 Tore'],
      ['Michael Ballack|Ballack', '42 Tore'],
      ['Oliver Bierhoff|Bierhoff', '37 Tore']
    ],
    'Zwei Müllers sind dabei – und zwei Stürmer aus dem WM-Team 1990.',
    'Stand: Dezember 2026'
  ),
  rank(
    'bl-tore',
    'Ewige Torschützenliste der Bundesliga',
    'Die zehn Spieler mit den meisten Bundesliga-Toren.',
    [
      ['Gerd Müller', '365 Tore'],
      ['Robert Lewandowski|Lewandowski', '312 Tore'],
      ['Klaus Fischer|Fischer', '268 Tore'],
      ['Jupp Heynckes|Heynckes', '220 Tore'],
      ['Manfred Burgsmüller|Burgsmüller', '213 Tore'],
      ['Claudio Pizarro|Pizarro', '197 Tore'],
      ['Ulf Kirsten|Kirsten', '182 Tore'],
      ['Stefan Kuntz|Kuntz', '179 Tore'],
      ['Klaus Allofs|Allofs', '177 Tore'],
      ['Dieter Müller', '177 Tore']
    ],
    'Ein späterer Triple-Trainer ist dabei – und ein Peruaner.',
    'Stand: Dezember 2026'
  ),
  rank(
    'ballon-mehrfach',
    'Spieler mit den meisten Ballon-d’Or-Titeln',
    'Gesucht sind alle zehn Männer, die den Ballon d’Or mindestens zweimal gewonnen haben.',
    [
      ['Lionel Messi|Messi', '8 Titel'],
      ['Cristiano Ronaldo|CR7', '5 Titel'],
      ['Johan Cruyff|Cruyff', '3 Titel'],
      ['Michel Platini|Platini', '3 Titel'],
      ['Marco van Basten|van Basten', '3 Titel'],
      ['Alfredo Di Stéfano|Di Stefano', '2 Titel'],
      ['Franz Beckenbauer|Beckenbauer', '2 Titel'],
      ['Kevin Keegan|Keegan', '2 Titel'],
      ['Karl-Heinz Rummenigge|Rummenigge', '2 Titel'],
      ['Ronaldo Nazário|Ronaldo|Ronaldo (Brasilien)', '2 Titel']
    ],
    'Zwei Deutsche und ein Engländer vom HSV sind dabei.',
    'Stand: Dezember 2026'
  ),
  open(
    'wm-gastgeber',
    'WM-Gastgeber',
    'Länder, die eine Männer-WM ausgerichtet haben (auch als Co-Gastgeber), bis einschließlich 2026.',
    'Uruguay;Italien;Frankreich;Brasilien;Schweiz;Schweden;Chile;England;Mexiko;Deutschland|BRD;Argentinien;Spanien;USA|Vereinigte Staaten;Japan;Südkorea|Korea;Südafrika;Russland;Katar;Kanada',
    'Mexiko war schon dreimal dabei.'
  ),
  open(
    'bl-gruender',
    'Gründungsmitglieder der Bundesliga',
    'Die 16 Vereine der ersten Bundesliga-Saison 1963/64.',
    '1. FC Köln|Köln;Meidericher SV|MSV Duisburg|Duisburg;Eintracht Frankfurt|Frankfurt;Borussia Dortmund|Dortmund|BVB;VfB Stuttgart|Stuttgart;Hamburger SV|HSV;TSV 1860 München|1860 München|Sechzig;FC Schalke 04|Schalke;1. FC Nürnberg|Nürnberg;Werder Bremen|Bremen;Eintracht Braunschweig|Braunschweig;1. FC Kaiserslautern|Kaiserslautern;Karlsruher SC|KSC;Hertha BSC|Hertha;Preußen Münster|Münster;1. FC Saarbrücken|Saarbrücken',
    'Der FC Bayern war nicht dabei – aber ein anderer Münchner Klub.'
  ),
  open(
    'wm2006-orte',
    'Spielorte der WM 2006',
    'Die zwölf Städte, in denen bei der WM 2006 gespielt wurde.',
    'Berlin;München;Dortmund;Gelsenkirchen;Stuttgart;Hamburg;Frankfurt;Köln;Hannover;Leipzig;Kaiserslautern;Nürnberg',
    'Sachsen hatte genau einen Spielort.'
  ),
  open(
    'em2024-orte',
    'Spielorte der EM 2024',
    'Die zehn deutschen Städte, in denen bei der EM 2024 gespielt wurde.',
    'Berlin;München;Dortmund;Gelsenkirchen;Stuttgart;Hamburg;Düsseldorf;Köln;Frankfurt;Leipzig',
    'Vier liegen in Nordrhein-Westfalen.'
  ),
  open(
    'bl-meister',
    'Deutsche Meister seit 1963',
    'Vereine, die seit Gründung der Bundesliga mindestens einmal Meister wurden.',
    'FC Bayern München|Bayern;1. FC Köln|Köln;Werder Bremen|Bremen;TSV 1860 München|1860 München;Eintracht Braunschweig|Braunschweig;1. FC Nürnberg|Nürnberg;Borussia Mönchengladbach|Gladbach;Hamburger SV|HSV;VfB Stuttgart|Stuttgart;1. FC Kaiserslautern|Kaiserslautern;Borussia Dortmund|Dortmund|BVB;VfL Wolfsburg|Wolfsburg;Bayer Leverkusen|Leverkusen',
    'Zwei Meister kommen aus Niedersachsen.',
    { stand: 'Stand: Dezember 2026' }
  ),
  open(
    'wm2014-kader',
    'Der Weltmeister-Kader 2014',
    'Alle 23 Spieler im deutschen Aufgebot der WM 2014.',
    'Manuel Neuer|Neuer;Roman Weidenfeller|Weidenfeller;Ron-Robert Zieler|Zieler;Philipp Lahm|Lahm;Jérôme Boateng|Boateng;Mats Hummels|Hummels;Benedikt Höwedes|Höwedes;Per Mertesacker|Mertesacker;Kevin Großkreutz|Großkreutz;Matthias Ginter|Ginter;Erik Durm|Durm;Shkodran Mustafi|Mustafi;Bastian Schweinsteiger|Schweinsteiger;Sami Khedira|Khedira;Toni Kroos|Kroos;Christoph Kramer|Kramer;Mesut Özil|Özil;Mario Götze|Götze;Julian Draxler|Draxler;Thomas Müller|Müller;André Schürrle|Schürrle;Lukas Podolski|Podolski;Miroslav Klose|Klose',
    'Drei Torhüter waren dabei – einer davon von Borussia Dortmund.'
  ),
  open(
    'ballon-seit-2000',
    'Ballon-d’Or-Sieger seit 2000',
    'Männer, die den Ballon d’Or zwischen 2000 und 2026 gewonnen haben.',
    'Luís Figo|Figo;Michael Owen|Owen;Ronaldo Nazário|Ronaldo (Brasilien);Pavel Nedvěd|Nedved;Andrij Schewtschenko|Schewtschenko|Shevchenko;Ronaldinho;Fabio Cannavaro|Cannavaro;Kaká|Kaka;Cristiano Ronaldo|CR7;Lionel Messi|Messi;Luka Modrić|Modric;Karim Benzema|Benzema;Rodri;Ousmane Dembélé|Dembele;Harry Kane|Kane',
    'Ein Verteidiger und ein Tscheche sind dabei – und der Sieger von 2026 spielt in München.',
    { stand: 'Stand: Dezember 2026' }
  ),
  open(
    'finale-1990',
    'Deutschlands Finalelf 1990',
    'Alle deutschen Spieler, die im WM-Finale 1990 gegen Argentinien eingesetzt wurden.',
    'Bodo Illgner|Illgner;Thomas Berthold|Berthold;Jürgen Kohler|Kohler;Klaus Augenthaler|Augenthaler;Guido Buchwald|Buchwald;Andreas Brehme|Brehme;Thomas Häßler|Häßler|Hässler;Lothar Matthäus|Matthäus;Pierre Littbarski|Littbarski;Rudi Völler|Völler;Jürgen Klinsmann|Klinsmann;Stefan Reuter|Reuter',
    'Der Torschütze war Linksfuß – und hat trotzdem mit rechts verwandelt.'
  ),
  open(
    'finale-2014',
    'Deutschlands Finalelf 2014',
    'Alle deutschen Spieler, die im WM-Finale 2014 eingesetzt wurden (Startelf und Einwechslungen).',
    'Manuel Neuer|Neuer;Philipp Lahm|Lahm;Jérôme Boateng|Boateng;Mats Hummels|Hummels;Benedikt Höwedes|Höwedes;Bastian Schweinsteiger|Schweinsteiger;Christoph Kramer|Kramer;Toni Kroos|Kroos;Thomas Müller|Müller;Mesut Özil|Özil;Miroslav Klose|Klose;André Schürrle|Schürrle;Mario Götze|Götze;Per Mertesacker|Mertesacker',
    'Drei kamen von der Bank – einer davon schoss das Tor.'
  ),
  open(
    'cl-sieger',
    'Sieger der Königsklasse',
    'Vereine, die den Europapokal der Landesmeister oder die Champions League gewonnen haben (bis 2025).',
    'Real Madrid;Benfica Lissabon|Benfica;Inter Mailand|Inter;AC Mailand|Milan;Celtic Glasgow|Celtic;Manchester United|Man United;Feyenoord Rotterdam|Feyenoord;Ajax Amsterdam|Ajax;FC Bayern München|Bayern;FC Liverpool|Liverpool;Nottingham Forest|Forest;Aston Villa;Hamburger SV|HSV;Juventus Turin|Juventus|Juve;FC Porto|Porto;Steaua Bukarest|Steaua;PSV Eindhoven|PSV;Roter Stern Belgrad|Roter Stern;FC Barcelona|Barcelona|Barca;Olympique Marseille|Marseille;Borussia Dortmund|Dortmund|BVB;FC Chelsea|Chelsea;Manchester City|Man City;Paris Saint-Germain|PSG|Paris',
    'Auch ein Klub aus Rumänien und einer aus Serbien haben den Pokal geholt.'
  ),
  open(
    'torjaeger-bl',
    'Bundesliga-Torschützenkönige 2010 bis 2025',
    'Spieler, die zwischen 2009/10 und 2024/25 Torschützenkönig der Bundesliga wurden. Es sind genau zehn.',
    'Edin Džeko|Dzeko;Mario Gomez|Gomez;Klaas-Jan Huntelaar|Huntelaar;Stefan Kießling|Kießling|Kiessling;Robert Lewandowski|Lewandowski;Alexander Meier|Meier;Pierre-Emerick Aubameyang|Aubameyang;Niclas Füllkrug|Füllkrug;Christopher Nkunku|Nkunku;Harry Kane|Kane',
    'Ein Frankfurter „Fußballgott“ ist dabei – und 2023 gab es zwei Sieger.'
  ),
  open(
    'wm-finalisten',
    'WM-Finalisten',
    'Länder, die mindestens einmal in einem WM-Finale standen (bis einschließlich 2026).',
    'Uruguay;Argentinien;Italien;Tschechoslowakei|CSSR;Ungarn;Brasilien;Deutschland|BRD;Schweden;England;Niederlande|Holland;Frankreich;Kroatien;Spanien',
    'Zwei Finalisten aus Osteuropa standen schon vor 1965 im Endspiel.'
  ),
  open(
    'dfb-100',
    'Deutsche mit 100 Länderspielen',
    'Männer, die mindestens 100 Länderspiele für Deutschland bestritten haben.',
    'Lothar Matthäus|Matthäus;Miroslav Klose|Klose;Thomas Müller|Müller;Lukas Podolski|Podolski;Manuel Neuer|Neuer;Bastian Schweinsteiger|Schweinsteiger;Toni Kroos|Kroos;Philipp Lahm|Lahm;Joshua Kimmich|Kimmich;Jürgen Klinsmann|Klinsmann;Jürgen Kohler|Kohler;Per Mertesacker|Mertesacker;Franz Beckenbauer|Beckenbauer;Thomas Häßler|Häßler|Hässler',
    'Der Kaiser ist dabei – und ein kleiner Dribbler aus dem WM-Team 1990.',
    { stand: 'Stand: Dezember 2026' }
  ),
  open(
    'nrw-bl',
    'Bundesligisten aus NRW',
    'Vereine aus Nordrhein-Westfalen, die jemals in der Bundesliga gespielt haben.',
    '1. FC Köln|Köln;Borussia Dortmund|Dortmund|BVB;FC Schalke 04|Schalke;Borussia Mönchengladbach|Gladbach;Bayer Leverkusen|Leverkusen;VfL Bochum|Bochum;MSV Duisburg|Duisburg|Meidericher SV;Fortuna Düsseldorf|Düsseldorf;Arminia Bielefeld|Bielefeld;Bayer Uerdingen|KFC Uerdingen|Uerdingen;SG Wattenscheid 09|Wattenscheid;Rot-Weiß Oberhausen|Oberhausen;Rot-Weiss Essen|RWE|Essen;SC Fortuna Köln|Fortuna Köln;Wuppertaler SV|Wuppertal;SC Paderborn|Paderborn;Preußen Münster|Münster;Alemannia Aachen|Aachen',
    'Auch zwei Klubs aus Köln zählen – und einer aus der Schwebebahn-Stadt.'
  ),
  open(
    'em2024-teams',
    'Teilnehmer der EM 2024',
    'Die 24 Nationen der EM 2024 in Deutschland.',
    'Deutschland;Schottland;Ungarn;Schweiz;Spanien;Kroatien;Italien;Albanien;Slowenien;Dänemark;Serbien;England;Polen;Niederlande|Holland;Österreich;Frankreich;Belgien;Slowakei;Rumänien;Ukraine;Türkei;Georgien;Portugal;Tschechien',
    'Ein Neuling aus dem Kaukasus kam bis ins Achtelfinale.'
  ),
  open(
    'wm-finaltore',
    'Deutsche Torschützen in WM-Finals',
    'Spieler, die für Deutschland in einem WM-Finale ein Tor erzielt haben. Es sind genau zehn.',
    'Max Morlock|Morlock;Helmut Rahn|Rahn;Helmut Haller|Haller;Wolfgang Weber|Weber;Paul Breitner|Breitner;Gerd Müller;Karl-Heinz Rummenigge|Rummenigge;Rudi Völler|Völler;Andreas Brehme|Brehme;Mario Götze|Götze',
    'Auch in verlorenen Finals wurde getroffen: 1966 und 1986.'
  ),
  open(
    'wm2014-orte',
    'Spielorte der WM 2014',
    'Die zwölf brasilianischen Städte der WM 2014.',
    'Rio de Janeiro|Rio;São Paulo|Sao Paulo;Brasília|Brasilia;Belo Horizonte;Fortaleza;Salvador;Recife;Natal;Manaus;Cuiabá|Cuiaba;Porto Alegre;Curitiba',
    'Eine Stadt liegt mitten im Amazonas-Regenwald.'
  ),
  open(
    'em-gastgeber',
    'EM-Gastgeber',
    'Länder, die eine Männer-EM ausgerichtet haben (auch als Co-Gastgeber), ohne die über ganz Europa verteilte EM 2020.',
    'Frankreich;Spanien;Italien;Belgien;Jugoslawien;Deutschland|BRD;Schweden;England;Niederlande|Holland;Portugal;Österreich;Schweiz;Polen;Ukraine',
    'Dreimal teilten sich zwei Länder das Turnier.'
  ),
  open(
    'conmebol',
    'Die Länder Südamerikas',
    'Alle zehn Mitglieder des südamerikanischen Fußballverbands.',
    'Argentinien;Bolivien;Brasilien;Chile;Ecuador;Kolumbien;Paraguay;Peru;Uruguay;Venezuela',
    'Zwei Länder haben keinen Zugang zum Meer.'
  ),
  open(
    'wm1930',
    'Teilnehmer der ersten WM 1930',
    'Die 13 Länder, die 1930 in Uruguay dabei waren.',
    'Uruguay;Argentinien;USA|Vereinigte Staaten;Jugoslawien;Chile;Brasilien;Frankreich;Rumänien;Paraguay;Peru;Belgien;Bolivien;Mexiko',
    'Nur vier Teams kamen aus Europa.',
    { hard: true }
  ),
  open(
    'wm-trainer',
    'Weltmeister-Trainer',
    'Trainer, die eine Männer-WM gewonnen haben.',
    'Alberto Suppici|Suppici;Vittorio Pozzo|Pozzo;Juan López|Lopez;Sepp Herberger|Herberger;Vicente Feola|Feola;Aymoré Moreira|Moreira;Alf Ramsey|Ramsey;Mário Zagallo|Zagallo;Helmut Schön|Schön;César Luis Menotti|Menotti;Enzo Bearzot|Bearzot;Carlos Bilardo|Bilardo;Franz Beckenbauer|Beckenbauer;Carlos Alberto Parreira|Parreira;Aimé Jacquet|Jacquet;Luiz Felipe Scolari|Scolari;Marcello Lippi|Lippi;Vicente del Bosque|del Bosque;Joachim Löw|Löw;Didier Deschamps|Deschamps;Lionel Scaloni|Scaloni;Luis de la Fuente|de la Fuente',
    'Vier Deutsche sind dabei – und zwei Spanier.',
    { hard: true, stand: 'Stand: Dezember 2026' }
  ),
  open(
    'dfb-trainer',
    'Bundestrainer',
    'Alle Reichs- und Bundestrainer der Männer seit 1926 bis zur WM 2026 (ohne Interimstrainer).',
    'Otto Nerz|Nerz;Sepp Herberger|Herberger;Helmut Schön|Schön;Jupp Derwall|Derwall;Franz Beckenbauer|Beckenbauer;Berti Vogts|Vogts;Erich Ribbeck|Ribbeck;Rudi Völler|Völler;Jürgen Klinsmann|Klinsmann;Joachim Löw|Löw;Hansi Flick|Flick;Julian Nagelsmann|Nagelsmann',
    'Der erste war schon vor Herberger im Amt.'
  ),
  open(
    'rekordmeister',
    'Rekordmeister Europas',
    'Nenne Vereine, die in ihrem Land Rekordmeister sind (Deutschland, Spanien, Italien, Frankreich, Niederlande, Portugal, Österreich, Schweiz, Türkei, Griechenland).',
    'FC Bayern München|Bayern;Real Madrid;Juventus Turin|Juventus|Juve;Paris Saint-Germain|PSG;Ajax Amsterdam|Ajax;Benfica Lissabon|Benfica;Rapid Wien|Rapid;Grasshopper Club Zürich|GC Zürich|Grasshoppers;Galatasaray Istanbul|Galatasaray;Olympiakos Piräus|Olympiakos',
    'Achtung Schweiz: Es ist nicht der FC Basel.',
    { stand: 'Stand: Dezember 2026' }
  ),
];
