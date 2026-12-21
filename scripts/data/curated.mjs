// Kuratierte Stammdaten: Ligen, Kurznamen und Farben bekannter Vereine, Sonderfälle bei Ländern.
// Vereine werden über ihren (normalisierten) englischen/deutschen Namen oder Alias zugeordnet;
// build.mjs meldet Einträge, die nicht gefunden wurden.

/** Die 20 abgedeckten Ligen. id = Wikidata-QID (über enwiki-Titel verifiziert am 2026-12-20). */
export const LEAGUES = [
  { key: 'bl1', id: 'Q82595', name: 'Bundesliga', short: 'Bundesliga', country: 'de', tier: 1 },
  { key: 'bl2', id: 'Q152665', name: '2. Bundesliga', short: '2. Liga', country: 'de', tier: 2 },
  { key: 'bl3', id: 'Q154069', name: '3. Liga', short: '3. Liga', country: 'de', tier: 3 },
  { key: 'pl', id: 'Q9448', name: 'Premier League', short: 'Premier L.', country: 'gb-eng', tier: 1 },
  { key: 'elc', id: 'Q19510', name: 'Championship', short: 'Championship', country: 'gb-eng', tier: 2 },
  { key: 'laliga', id: 'Q324867', name: 'La Liga', short: 'La Liga', country: 'es', tier: 1 },
  { key: 'seriea', id: 'Q15804', name: 'Serie A', short: 'Serie A', country: 'it', tier: 1 },
  { key: 'ligue1', id: 'Q13394', name: 'Ligue 1', short: 'Ligue 1', country: 'fr', tier: 1 },
  { key: 'ere', id: 'Q167541', name: 'Eredivisie', short: 'Eredivisie', country: 'nl', tier: 1 },
  { key: 'por', id: 'Q182994', name: 'Primeira Liga', short: 'Liga Portugal', country: 'pt', tier: 1 },
  { key: 'tur', id: 'Q485568', name: 'Süper Lig', short: 'Süper Lig', country: 'tr', tier: 1 },
  { key: 'bel', id: 'Q216022', name: 'Belgische Pro League', short: 'Pro League', country: 'be', tier: 1 },
  { key: 'aut', id: 'Q219592', name: 'Österreichische Bundesliga', short: 'Ö-Bundesliga', country: 'at', tier: 1 },
  { key: 'sui', id: 'Q202699', name: 'Schweizer Super League', short: 'Super League CH', country: 'ch', tier: 1 },
  { key: 'sco', id: 'Q14377162', name: 'Scottish Premiership', short: 'Premiership', country: 'gb-sct', tier: 1 },
  { key: 'pol', id: 'Q44763', name: 'Ekstraklasa', short: 'Ekstraklasa', country: 'pl', tier: 1 },
  { key: 'mls', id: 'Q18543', name: 'Major League Soccer', short: 'MLS', country: 'us', tier: 1 },
  { key: 'sau', id: 'Q255633', name: 'Saudi Pro League', short: 'Saudi Pro L.', country: 'sa', tier: 1 },
  { key: 'den', id: 'Q204752', name: 'Dänische Superliga', short: 'Superliga DK', country: 'dk', tier: 1 },
  { key: 'gre', id: 'Q235114', name: 'Griechische Super League', short: 'Super League GR', country: 'gr', tier: 1 }
];

/**
 * [kurzname, farbe1, farbe2, ...namen]  – Namen: englisches/deutsches Label oder bekannte Schreibweisen.
 * Der erste Name ist der englische, der zweite (falls vorhanden) der deutsche.
 */
export const CLUBS = [
  // Deutschland
  ['Bayern', 'dc052d', 'ffffff', 'FC Bayern Munich', 'FC Bayern München', 'Bayern Munich'],
  ['BVB', 'fde100', '000000', 'Borussia Dortmund'],
  ['Gladbach', 'ffffff', '00a650', 'Borussia Mönchengladbach', 'Borussia Monchengladbach'],
  ['Schalke', '004d9d', 'ffffff', 'FC Schalke 04'],
  ['Leverkusen', 'e32221', '000000', 'Bayer 04 Leverkusen', 'Bayer Leverkusen'],
  ['Leipzig', 'ffffff', 'dd0741', 'RB Leipzig', 'RasenBallsport Leipzig'],
  ['Frankfurt', 'e1000f', '000000', 'Eintracht Frankfurt'],
  ['Wolfsburg', '65b32e', 'ffffff', 'VfL Wolfsburg'],
  ['Stuttgart', 'ffffff', 'e32219', 'VfB Stuttgart'],
  ['Werder', '1d9053', 'ffffff', 'SV Werder Bremen', 'Werder Bremen'],
  ['HSV', '0a3f86', 'ffffff', 'Hamburger SV'],
  ['Köln', 'ed1c24', 'ffffff', '1. FC Köln', 'FC Köln'],
  ['Hertha', '005ca9', 'ffffff', 'Hertha BSC', 'Hertha Berlin'],
  ['Union', 'eb1923', 'ffffff', '1. FC Union Berlin', 'Union Berlin'],
  ['Freiburg', 'e2001a', 'ffffff', 'SC Freiburg'],
  ['Hoffenheim', '1961b5', 'ffffff', 'TSG 1899 Hoffenheim', 'TSG Hoffenheim'],
  ['Mainz', 'c3141e', 'ffffff', '1. FSV Mainz 05', 'FSV Mainz 05'],
  ['Augsburg', 'ba3733', 'ffffff', 'FC Augsburg'],
  ['Bochum', '005ca9', 'ffffff', 'VfL Bochum'],
  ['Heidenheim', 'e2001a', '003b79', '1. FC Heidenheim', '1. FC Heidenheim 1846'],
  ['St. Pauli', '5c3a21', 'ffffff', 'FC St. Pauli'],
  ['FCK', 'e2001a', 'ffffff', '1. FC Kaiserslautern'],
  ['Nürnberg', 'aa1124', '000000', '1. FC Nürnberg'],
  ['Hannover', 'd50f22', '000000', 'Hannover 96'],
  ['Fortuna', 'e2001a', 'ffffff', 'Fortuna Düsseldorf'],
  ['Darmstadt', '004e9e', 'ffffff', 'SV Darmstadt 98'],
  ['Bielefeld', '004e9e', '000000', 'Arminia Bielefeld', 'DSC Arminia Bielefeld'],
  ['KSC', '00489d', 'ffffff', 'Karlsruher SC'],
  ['1860', '6cb7e6', 'ffffff', 'TSV 1860 Munich', 'TSV 1860 München'],
  ['Kiel', '003c8f', 'ffffff', 'Holstein Kiel'],
  ['Paderborn', '003a74', '000000', 'SC Paderborn 07'],
  ['Braunschweig', 'ffd600', '003c7e', 'Eintracht Braunschweig'],
  ['Magdeburg', '0061a8', 'ffffff', '1. FC Magdeburg'],
  ['Rostock', '005ca9', 'ffffff', 'FC Hansa Rostock', 'Hansa Rostock'],
  ['Dresden', 'ffd700', '000000', 'Dynamo Dresden', 'SG Dynamo Dresden'],
  ['MSV', '003a8c', 'ffffff', 'MSV Duisburg'],
  ['Fürth', '009e3d', 'ffffff', 'SpVgg Greuther Fürth'],
  ['Cottbus', 'e2001a', 'ffffff', 'FC Energie Cottbus', 'Energie Cottbus'],
  ['Aachen', 'ffd700', '000000', 'Alemannia Aachen'],
  ['RWE', 'e2001a', 'ffffff', 'Rot-Weiss Essen'],
  ['Elversberg', '000000', 'ffffff', 'SV Elversberg', 'SV 07 Elversberg'],
  ['Regensburg', 'e2001a', 'ffffff', 'SSV Jahn Regensburg', 'Jahn Regensburg'],
  ['Sandhausen', '000000', 'ffffff', 'SV Sandhausen'],
  ['Ingolstadt', 'e2001a', '000000', 'FC Ingolstadt 04'],
  ['Osnabrück', '5b2a86', 'ffffff', 'VfL Osnabrück'],
  ['Wiesbaden', 'e2001a', 'ffffff', 'SV Wehen Wiesbaden'],
  ['Saarbrücken', '005ca9', '000000', '1. FC Saarbrücken'],
  ['Münster', '00843d', 'ffffff', 'SC Preußen Münster', 'Preußen Münster'],
  ['Uerdingen', 'e2001a', '005ca9', 'KFC Uerdingen 05', 'Bayer 05 Uerdingen'],

  // England / Wales
  ['ManUtd', 'da291c', 'ffffff', 'Manchester United F.C.', 'Manchester United'],
  ['ManCity', '6cabdd', 'ffffff', 'Manchester City F.C.', 'Manchester City'],
  ['Liverpool', 'c8102e', 'ffffff', 'Liverpool F.C.', 'FC Liverpool', 'Liverpool FC'],
  ['Chelsea', '034694', 'ffffff', 'Chelsea F.C.', 'FC Chelsea', 'Chelsea FC'],
  ['Arsenal', 'ef0107', 'ffffff', 'Arsenal F.C.', 'FC Arsenal', 'Arsenal FC'],
  ['Spurs', 'ffffff', '132257', 'Tottenham Hotspur F.C.', 'Tottenham Hotspur'],
  ['Newcastle', '241f20', 'ffffff', 'Newcastle United F.C.', 'Newcastle United'],
  ['Villa', '670e36', '95bfe5', 'Aston Villa F.C.', 'Aston Villa'],
  ['West Ham', '7a263a', '1bb1e7', 'West Ham United F.C.', 'West Ham United'],
  ['Everton', '003399', 'ffffff', 'Everton F.C.', 'FC Everton', 'Everton FC'],
  ['Leicester', '003090', 'fdbe11', 'Leicester City F.C.', 'Leicester City'],
  ['Southampton', 'd71920', 'ffffff', 'Southampton F.C.', 'FC Southampton', 'Southampton FC'],
  ['Wolves', 'fdb913', '231f20', 'Wolverhampton Wanderers F.C.', 'Wolverhampton Wanderers'],
  ['Brighton', '0057b8', 'ffffff', 'Brighton & Hove Albion F.C.', 'Brighton & Hove Albion'],
  ['Palace', '1b458f', 'c4122e', 'Crystal Palace F.C.', 'Crystal Palace'],
  ['Fulham', 'ffffff', '000000', 'Fulham F.C.', 'FC Fulham', 'Fulham FC'],
  ['Brentford', 'e30613', 'ffffff', 'Brentford F.C.', 'FC Brentford', 'Brentford FC'],
  ['Forest', 'dd0000', 'ffffff', 'Nottingham Forest F.C.', 'Nottingham Forest'],
  ['Bournemouth', 'da291c', '000000', 'AFC Bournemouth'],
  ['Leeds', 'ffffff', '1d428a', 'Leeds United F.C.', 'Leeds United'],
  ['Sunderland', 'eb172b', 'ffffff', 'Sunderland A.F.C.', 'AFC Sunderland', 'Sunderland AFC'],
  ['Burnley', '6c1d45', '99d6ea', 'Burnley F.C.', 'FC Burnley', 'Burnley FC'],
  ['Ipswich', '0044a9', 'ffffff', 'Ipswich Town F.C.', 'Ipswich Town'],
  ['Norwich', 'fff200', '00a650', 'Norwich City F.C.', 'Norwich City'],
  ['Watford', 'fbee23', 'ed2127', 'Watford F.C.', 'FC Watford', 'Watford FC'],
  ['Sheff Utd', 'ee2737', 'ffffff', 'Sheffield United F.C.', 'Sheffield United'],
  ['Sheff Wed', '3b6fb6', 'ffffff', 'Sheffield Wednesday F.C.', 'Sheffield Wednesday'],
  ['Boro', 'e11b22', 'ffffff', 'Middlesbrough F.C.', 'FC Middlesbrough', 'Middlesbrough FC'],
  ['Stoke', 'e03a3e', 'ffffff', 'Stoke City F.C.', 'Stoke City'],
  ['West Brom', '122f67', 'ffffff', 'West Bromwich Albion F.C.', 'West Bromwich Albion'],
  ['Blackburn', '009ee0', 'ffffff', 'Blackburn Rovers F.C.', 'Blackburn Rovers'],
  ['Bolton', 'ffffff', '263c7e', 'Bolton Wanderers F.C.', 'Bolton Wanderers'],
  ['Derby', 'ffffff', '000000', 'Derby County F.C.', 'Derby County'],
  ['QPR', '1d5ba4', 'ffffff', 'Queens Park Rangers F.C.', 'Queens Park Rangers'],
  ['Birmingham', '1e4494', 'ffffff', 'Birmingham City F.C.', 'Birmingham City'],
  ['Swansea', 'ffffff', '000000', 'Swansea City A.F.C.', 'Swansea City'],
  ['Cardiff', '0070b5', 'ffffff', 'Cardiff City F.C.', 'Cardiff City'],
  ['Hull', 'f5a12d', '000000', 'Hull City A.F.C.', 'Hull City'],
  ['Coventry', '6cace4', 'ffffff', 'Coventry City F.C.', 'Coventry City'],
  ['Wigan', '1d59af', 'ffffff', 'Wigan Athletic F.C.', 'Wigan Athletic'],
  ['Portsmouth', '001489', 'ffffff', 'Portsmouth F.C.', 'FC Portsmouth', 'Portsmouth FC'],
  ['Millwall', '001e5a', 'ffffff', 'Millwall F.C.', 'FC Millwall', 'Millwall FC'],
  ['Charlton', 'e2001a', 'ffffff', 'Charlton Athletic F.C.', 'Charlton Athletic'],
  ['Reading', '004494', 'ffffff', 'Reading F.C.', 'FC Reading', 'Reading FC'],
  ['Luton', 'f78f1e', '002d62', 'Luton Town F.C.', 'Luton Town'],
  ['Preston', 'ffffff', '002d62', 'Preston North End F.C.', 'Preston North End'],

  // Spanien
  ['Real', 'ffffff', '00529f', 'Real Madrid CF', 'Real Madrid'],
  ['Barça', 'a50044', '004d98', 'FC Barcelona'],
  ['Atlético', 'cb3524', 'ffffff', 'Atlético Madrid', 'Atlético de Madrid', 'Club Atlético de Madrid'],
  ['Sevilla', 'ffffff', 'd71920', 'Sevilla FC', 'FC Sevilla'],
  ['Valencia', 'ffffff', '000000', 'Valencia CF', 'FC Valencia'],
  ['Villarreal', 'fde74c', '005187', 'Villarreal CF', 'FC Villarreal'],
  ['Betis', '00954c', 'ffffff', 'Real Betis', 'Real Betis Balompié', 'Real Betis Sevilla'],
  ['Athletic', 'ee2523', 'ffffff', 'Athletic Bilbao', 'Athletic Club'],
  ['Sociedad', '0067b1', 'ffffff', 'Real Sociedad', 'Real Sociedad San Sebastián'],
  ['Celta', '8ac3ee', 'ffffff', 'RC Celta de Vigo', 'Celta Vigo', 'Celta de Vigo'],
  ['Espanyol', '007fc8', 'ffffff', 'RCD Espanyol', 'Espanyol Barcelona', 'RCD Espanyol Barcelona'],
  ['Getafe', '005999', 'ffffff', 'Getafe CF', 'FC Getafe'],
  ['Osasuna', 'd91a21', '0a346f', 'CA Osasuna', 'Osasuna'],
  ['Mallorca', 'e20613', '000000', 'RCD Mallorca'],
  ['Rayo', 'ffffff', 'e53027', 'Rayo Vallecano'],
  ['Depor', '0067b1', 'ffffff', 'Deportivo de La Coruña', 'Deportivo La Coruña', 'RC Deportivo de La Coruña'],
  ['Girona', 'e30613', 'ffffff', 'Girona FC', 'FC Girona'],
  ['Las Palmas', 'ffe400', '0055a5', 'UD Las Palmas'],
  ['Málaga', '0070b8', 'ffffff', 'Málaga CF', 'FC Málaga'],
  ['Alavés', '0761af', 'ffffff', 'Deportivo Alavés'],
  ['Granada', 'c8102e', 'ffffff', 'Granada CF', 'FC Granada'],
  ['Levante', 'b4053f', '005092', 'Levante UD', 'UD Levante'],
  ['Valladolid', '921b88', 'ffffff', 'Real Valladolid'],
  ['Elche', '009036', 'ffffff', 'Elche CF', 'FC Elche'],
  ['Zaragoza', 'ffffff', '0047ab', 'Real Zaragoza'],

  // Italien
  ['Juve', '000000', 'ffffff', 'Juventus FC', 'Juventus Turin', 'Juventus'],
  ['Milan', 'fb090b', '000000', 'AC Milan', 'AC Mailand'],
  ['Inter', '010e80', '000000', 'Inter Milan', 'Inter Mailand', 'FC Internazionale Milano'],
  ['Napoli', '12a0d7', 'ffffff', 'SSC Napoli', 'SSC Neapel'],
  ['Roma', '8e1f2f', 'f0bc42', 'AS Roma', 'AS Rom'],
  ['Lazio', '87d8f7', 'ffffff', 'SS Lazio', 'Lazio Rom'],
  ['Atalanta', '1e71b8', '000000', 'Atalanta BC', 'Atalanta Bergamo'],
  ['Fiorentina', '482e92', 'ffffff', 'ACF Fiorentina', 'AC Florenz'],
  ['Torino', '8a1e03', 'ffffff', 'Torino FC', 'FC Turin'],
  ['Bologna', '1a2f48', 'a21c26', 'Bologna FC 1909', 'FC Bologna'],
  ['Sampdoria', '1b5497', 'ffffff', 'UC Sampdoria', 'Sampdoria Genua'],
  ['Genoa', 'ad1919', '002a5c', 'Genoa CFC', 'CFC Genua'],
  ['Udinese', '000000', 'ffffff', 'Udinese Calcio'],
  ['Parma', 'ffd200', '1b4f9c', 'Parma Calcio 1913', 'Parma Calcio', 'Parma FC', 'AC Parma'],
  ['Cagliari', 'a5182c', '002350', 'Cagliari Calcio'],
  ['Sassuolo', '00a752', '000000', 'US Sassuolo Calcio', 'US Sassuolo'],
  ['Verona', 'ffd800', '002f6c', 'Hellas Verona FC', 'Hellas Verona'],
  ['Como', '00285e', 'ffffff', 'Como 1907'],
  ['Lecce', 'ffd400', 'e2001a', 'US Lecce'],
  ['Empoli', '0057a5', 'ffffff', 'Empoli FC', 'FC Empoli'],
  ['Monza', 'e2001a', 'ffffff', 'AC Monza'],
  ['Palermo', 'f8a1c0', '000000', 'Palermo FC', 'US Palermo', 'US Città di Palermo'],
  ['Brescia', '0057a5', 'ffffff', 'Brescia Calcio'],

  // Frankreich
  ['PSG', '004170', 'da291c', 'Paris Saint-Germain F.C.', 'Paris Saint-Germain', 'Paris Saint-Germain FC'],
  ['OM', 'ffffff', '2faee0', 'Olympique de Marseille', 'Olympique Marseille'],
  ['Lyon', 'ffffff', 'da0812', 'Olympique Lyonnais', 'Olympique Lyon'],
  ['Monaco', 'e7212a', 'ffffff', 'AS Monaco FC', 'AS Monaco'],
  ['Lille', 'e01e13', '24216a', 'Lille OSC', 'OSC Lille'],
  ['Rennes', 'e13327', '000000', 'Stade Rennais F.C.', 'Stade Rennes', 'Stade Rennais FC'],
  ['Nizza', 'c8102e', '000000', 'OGC Nice', 'OGC Nizza'],
  ['Lens', 'fff200', 'e30613', 'RC Lens'],
  ['St-Étienne', '009639', 'ffffff', 'AS Saint-Étienne'],
  ['Bordeaux', '001b50', 'ffffff', 'FC Girondins de Bordeaux', 'Girondins Bordeaux'],
  ['Nantes', 'fcd405', '00954c', 'FC Nantes'],
  ['Montpellier', 'f5821f', '1c3f94', 'Montpellier HSC', 'HSC Montpellier'],
  ['Toulouse', '5b2a86', 'ffffff', 'Toulouse FC', 'FC Toulouse'],
  ['Straßburg', '009fe3', 'ffffff', 'RC Strasbourg Alsace', 'Racing Straßburg', 'RC Strasbourg'],
  ['Reims', 'ef3e42', 'ffffff', 'Stade de Reims'],
  ['Auxerre', 'ffffff', '0076c0', 'AJ Auxerre'],
  ['Metz', '8a1538', 'ffffff', 'FC Metz'],

  // Niederlande
  ['Ajax', 'd2122e', 'ffffff', 'AFC Ajax', 'Ajax Amsterdam'],
  ['PSV', 'ed1c24', 'ffffff', 'PSV Eindhoven'],
  ['Feyenoord', 'e2001a', 'ffffff', 'Feyenoord', 'Feyenoord Rotterdam'],
  ['AZ', 'e30613', 'ffffff', 'AZ Alkmaar'],
  ['Twente', 'e30613', 'ffffff', 'FC Twente', 'FC Twente Enschede'],
  ['Utrecht', 'e30613', 'ffffff', 'FC Utrecht'],
  ['Vitesse', 'ffd200', '000000', 'SBV Vitesse', 'Vitesse Arnheim', 'Vitesse'],
  ['Groningen', '00a651', 'ffffff', 'FC Groningen'],
  ['Heerenveen', '0056a0', 'ffffff', 'SC Heerenveen'],

  // Portugal
  ['Benfica', 'e20e0e', 'ffffff', 'S.L. Benfica', 'Benfica Lissabon', 'SL Benfica'],
  ['Porto', '003893', 'ffffff', 'FC Porto'],
  ['Sporting', '008057', 'ffffff', 'Sporting CP', 'Sporting Lissabon'],
  ['Braga', 'e20e0e', 'ffffff', 'S.C. Braga', 'Sporting Braga', 'SC Braga'],
  ['Guimarães', 'ffffff', '000000', 'Vitória S.C.', 'Vitória Guimarães'],

  // Türkei
  ['Galatasaray', 'a90432', 'fdb912', 'Galatasaray S.K.', 'Galatasaray Istanbul', 'Galatasaray SK'],
  ['Fenerbahçe', 'ffed00', '163962', 'Fenerbahçe S.K.', 'Fenerbahçe Istanbul', 'Fenerbahçe SK'],
  ['Beşiktaş', '000000', 'ffffff', 'Beşiktaş J.K.', 'Beşiktaş Istanbul', 'Beşiktaş JK'],
  ['Trabzonspor', '7a1e3c', '5bc2e7', 'Trabzonspor'],
  ['Başakşehir', 'f37021', '1d2a5d', 'İstanbul Başakşehir F.K.', 'İstanbul Başakşehir', 'Istanbul Başakşehir FK'],

  // Schottland
  ['Celtic', '018749', 'ffffff', 'Celtic F.C.', 'Celtic Glasgow', 'Celtic FC'],
  ['Rangers', '1b458f', 'ffffff', 'Rangers F.C.', 'Glasgow Rangers', 'Rangers FC'],
  ['Aberdeen', 'e2001a', 'ffffff', 'Aberdeen F.C.', 'FC Aberdeen', 'Aberdeen FC'],
  ['Hearts', '8b1e2d', 'ffffff', 'Heart of Midlothian F.C.', 'Heart of Midlothian'],
  ['Hibernian', '007a4d', 'ffffff', 'Hibernian F.C.', 'Hibernian Edinburgh', 'Hibernian FC'],

  // Belgien
  ['Anderlecht', '4f2683', 'ffffff', 'R.S.C. Anderlecht', 'RSC Anderlecht'],
  ['Brügge', '0055a4', '000000', 'Club Brugge KV', 'FC Brügge', 'Club Brugge'],
  ['Standard', 'e2001a', 'ffffff', 'Standard Liège', 'Standard Lüttich'],
  ['Genk', '0055a4', 'ffffff', 'K.R.C. Genk', 'KRC Genk'],
  ['Gent', '004b93', 'ffffff', 'K.A.A. Gent', 'KAA Gent'],

  // Österreich
  ['Salzburg', 'ffffff', 'd40f3e', 'FC Red Bull Salzburg', 'Red Bull Salzburg'],
  ['Rapid', '00a651', 'ffffff', 'SK Rapid Wien', 'Rapid Wien'],
  ['Austria', '4f2683', 'ffffff', 'FK Austria Wien', 'Austria Wien'],
  ['Sturm', '000000', 'ffffff', 'SK Sturm Graz', 'Sturm Graz'],
  ['LASK', '000000', 'ffffff', 'LASK', 'LASK Linz'],

  // Schweiz
  ['Basel', 'e2001a', '004b93', 'FC Basel', 'FC Basel 1893'],
  ['YB', 'ffd700', '000000', 'BSC Young Boys', 'Young Boys Bern'],
  ['FCZ', 'ffffff', '0067b1', 'FC Zürich'],
  ['GC', '003b7c', 'ffffff', 'Grasshopper Club Zürich', 'Grasshoppers Zürich'],

  // Polen
  ['Legia', 'ffffff', '00843d', 'Legia Warsaw', 'Legia Warschau'],
  ['Lech', '0047ab', 'ffffff', 'Lech Poznań', 'Lech Posen'],
  ['Wisła', 'e30613', 'ffffff', 'Wisła Kraków', 'Wisła Krakau'],
  ['Górnik', '1e5aa8', 'ffffff', 'Górnik Zabrze'],
  ['Lechia', '00843d', 'ffffff', 'Lechia Gdańsk', 'Lechia Danzig'],
  ['Jagiellonia', 'e2001a', 'ffd700', 'Jagiellonia Białystok'],
  ['Raków', 'e30613', '0055a4', 'Raków Częstochowa'],
  ['Pogoń', '002e6d', '7b1c2e', 'Pogoń Szczecin', 'Pogoń Stettin'],
  ['Śląsk', '00843d', 'ffffff', 'Śląsk Wrocław', 'Śląsk Breslau'],
  ['Cracovia', 'e30613', 'ffffff', 'MKS Cracovia', 'KS Cracovia', 'Cracovia'],

  // MLS
  ['Miami', 'f7b5cd', '231f20', 'Inter Miami CF', 'Inter Miami'],
  ['Galaxy', '00245d', 'ffd200', 'LA Galaxy', 'Los Angeles Galaxy'],
  ['LAFC', '000000', 'c39e6d', 'Los Angeles FC'],
  ['NYCFC', '6cace4', '041e42', 'New York City FC'],
  ['NY Red Bulls', 'ed1e36', 'ffffff', 'New York Red Bulls'],
  ['Seattle', '5d9741', '005595', 'Seattle Sounders FC', 'Seattle Sounders'],
  ['Atlanta', '80000a', '000000', 'Atlanta United FC', 'Atlanta United'],
  ['Toronto', 'b81137', 'ffffff', 'Toronto FC'],
  ['Vancouver', '00245e', 'ffffff', 'Vancouver Whitecaps FC', 'Vancouver Whitecaps'],
  ['Chicago', 'c8102e', 'ffffff', 'Chicago Fire FC', 'Chicago Fire'],
  ['DC United', '000000', 'ef3e42', 'D.C. United', 'DC United'],
  ['Orlando', '633492', 'ffffff', 'Orlando City SC', 'Orlando City'],

  // Saudi-Arabien
  ['Al-Nassr', 'fdd000', '1e3d8f', 'Al Nassr FC', 'Al-Nassr', 'Al-Nassr FC'],
  ['Al-Hilal', '005fae', 'ffffff', 'Al Hilal SFC', 'Al-Hilal', 'Al-Hilal SFC'],
  ['Al-Ittihad', 'ffd400', '000000', 'Ittihad FC', 'Al-Ittihad', 'Al-Ittihad Club (Jeddah)', 'Al-Ittihad Jeddah'],
  ['Al-Ahli', '007a3d', 'ffffff', 'Al Ahli SFC', 'Al-Ahli', 'Al-Ahli Saudi FC', 'Al-Ahli Dschidda'],

  // Dänemark
  ['Kopenhagen', 'ffffff', '003c82', 'F.C. Copenhagen', 'FC Kopenhagen', 'FC Copenhagen'],
  ['Brøndby', 'ffd200', '0055a4', 'Brøndby IF'],
  ['Midtjylland', '000000', 'e2001a', 'FC Midtjylland'],

  // Griechenland
  ['Olympiakos', 'e2001a', 'ffffff', 'Olympiacos F.C.', 'Olympiakos Piräus', 'Olympiacos FC'],
  ['Panathinaikos', '00843d', 'ffffff', 'Panathinaikos F.C.', 'Panathinaikos Athen', 'Panathinaikos FC'],
  ['AEK', 'ffd200', '000000', 'AEK Athens F.C.', 'AEK Athen', 'AEK Athens FC'],
  ['PAOK', '000000', 'ffffff', 'PAOK FC', 'PAOK Thessaloniki'],

  // Weitere bekannte Vereine
  ['Santos', 'ffffff', '000000', 'Santos FC', 'FC Santos'],
  ['Flamengo', 'e2001a', '000000', 'CR Flamengo', 'Flamengo Rio de Janeiro', 'Clube de Regatas do Flamengo'],
  ['Boca', '103f79', 'f3b229', 'Boca Juniors', 'CA Boca Juniors'],
  ['River', 'ffffff', 'e2001a', 'Club Atlético River Plate', 'River Plate', 'CA River Plate'],
  ['Corinthians', 'ffffff', '000000', 'Sport Club Corinthians Paulista', 'Corinthians São Paulo'],
  ['São Paulo', 'ffffff', 'e2001a', 'São Paulo FC', 'FC São Paulo'],
  ['Grêmio', '0d80bf', '000000', 'Grêmio Foot-Ball Porto Alegrense', 'Grêmio Porto Alegre'],
  ['Dinamo Zagreb', '0047ab', 'ffffff', 'GNK Dinamo Zagreb', 'Dinamo Zagreb'],
  ['Roter Stern', 'e2001a', 'ffffff', 'Red Star Belgrade', 'Roter Stern Belgrad'],
  ['Shakhtar', 'f37021', '000000', 'FC Shakhtar Donetsk', 'Schachtar Donezk'],
  ['Dynamo Kiew', 'ffffff', '0047ab', 'FC Dynamo Kyiv', 'Dynamo Kiew']
];

/**
 * Länder-QIDs, die nicht direkt einen ISO-Code (P297) haben oder anders abgebildet werden.
 * null = historischer Staat, nur verwenden, wenn sonst nichts bekannt ist (dann fallback).
 */
/** Prominente Nicht-Fußballer mit P54-Stationen (Jugend/Amateur) – würden die Bekanntheits-Schwellen verzerren. Wikidata-Nummern ohne „Q“. */
export const EXCLUDE_PLAYERS = new Set([
  39259, // Recep Tayyip Erdoğan
  169963, // Jason Statham
  122003, // Julio Iglesias
  182655, // Rod Stewart
  221074, // Bud Spencer
  213504 // Charles Scott Sherrington
]);

export const COUNTRY_SPECIAL = {
  Q21: 'gb-eng', // England
  Q22: 'gb-sct', // Schottland
  Q25: 'gb-wls', // Wales
  Q26: 'gb-nir', // Nordirland
  Q145: 'gb', // Vereinigtes Königreich
  Q174193: 'gb', // Vereinigtes Königreich Großbritannien und Irland (historisch)
  Q1246: 'xk', // Kosovo
  Q713750: 'de', // BR Deutschland (West)
  Q16957: 'de', // DDR
  Q7318: 'de', // Deutsches Reich
  Q43287: 'de', // Deutsches Kaiserreich
  Q41304: 'de', // Weimarer Republik
  Q183: 'de'
};

/** Historische Staaten: Ersatz-Code nur, wenn der Spieler keine andere Nation hat */
export const COUNTRY_HISTORIC_FALLBACK = {
  Q15180: 'ru', // Sowjetunion
  Q36704: 'rs', // SFR Jugoslawien
  Q83286: 'rs', // Königreich Jugoslawien
  Q838261: 'rs', // BR Jugoslawien
  Q37024: 'rs', // Serbien und Montenegro
  Q33946: 'cz', // Tschechoslowakei
  Q2184: 'ru', // Russische SFSR
  Q34266: 'ru' // Russisches Kaiserreich
};
