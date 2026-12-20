// Fußball-Millionär – Fragenkatalog (15 Stufen). Besitzer: Spiele-Agent "millionaer".
// Stufe 1–3: Wortspiel-Kalauer, ab 4 echte Wissensfragen mit steigender Schwierigkeit.
// Format: [Frage, richtige Antwort, [3 falsche], Moderatortipp, Fun Fact]

export interface MQuestion {
  id: string;
  level: number;
  q: string;
  /** richtige Antwort */
  r: string;
  /** drei falsche Antworten */
  f: string[];
  tipp: string;
  fact: string;
  /** Reihenfolge nicht mischen */
  keep?: boolean;
}

type Row = [string, string, string[], string, string];

const L: Row[][] = [
  // Stufe 1
  [
    ['Welcher Torwart klingt, als käme er frisch aus der Verpackung?', 'Manuel Neuer', ['Oliver Kahn', 'Jens Lehmann', 'Bernd Leno'], 'Das Gegenteil von „gebraucht“.', 'Neuer wurde 2014 Weltmeister und prägte das Torwartspiel weit vor dem eigenen Strafraum.'],
    ['Welcher Verteidiger brummt wie ein dickes Insekt?', 'Mats Hummels', ['Jérôme Boateng', 'Niklas Süle', 'Antonio Rüdiger'], 'Sie hat Streifen und fliegt von Blüte zu Blüte.', 'Hummels köpfte bei der WM 2014 im Viertelfinale gegen Frankreich das einzige Tor.'],
    ['Welcher Weltmeister von 2014 klingt nach einem Ferkel auf Klettertour?', 'Bastian Schweinsteiger', ['Lukas Podolski', 'Per Mertesacker', 'Sami Khedira'], 'Grunzen plus Bergsteigen.', 'Schweinsteiger spielte das WM-Finale 2014 mit einer Platzwunde unter dem Auge bis zum Schluss durch.'],
    ['Welcher Trainer klopft angeblich an jede Tür?', 'Jürgen Klopp', ['Thomas Tuchel', 'Hansi Flick', 'Julian Nagelsmann'], 'Klopf, klopf – wer ist da?', 'Klopp gewann 2019 mit dem FC Liverpool die Champions League und 2020 die englische Meisterschaft.'],
    ['Welcher Trainer repariert Löcher in der Hose?', 'Hansi Flick', ['Joachim Löw', 'Thomas Tuchel', 'Julian Nagelsmann'], 'Was macht man mit einem Loch im Stoff?', 'Flick holte mit dem FC Bayern 2020/21 sechs Titel in Serie – das sogenannte Sextuple.'],
    ['Welcher Bundestrainer brüllt wie ein Raubtier?', 'Joachim Löw', ['Berti Vogts', 'Rudi Völler', 'Erich Ribbeck'], 'König der Tiere – nur ohne E am Ende.', 'Löw war von 2006 bis 2021 Bundestrainer und holte 2014 den WM-Titel.'],
    ['Welcher Rekordtorschütze hat ein stilles Örtchen im Namen?', 'Miroslav Klose', ['Gerd Müller', 'Lukas Podolski', 'Mario Gomez'], 'Da geht man hin, wenn man mal muss.', 'Klose ist mit 71 Toren Rekordtorschütze der deutschen Nationalmannschaft.'],
    ['Welcher Verein hilft dem Auto beim Anhalten?', 'Werder Bremen', ['Hertha BSC', 'VfL Bochum', 'FC Augsburg'], 'Das mittlere Pedal.', 'Werder gewann 2004 Meisterschaft und DFB-Pokal – das Double.'],
    ['Welcher Verein existiert laut einem alten Internet-Witz gar nicht?', 'Arminia Bielefeld', ['SC Paderborn', 'VfL Osnabrück', 'Preußen Münster'], 'Die ganze Stadt soll erfunden sein.', 'Die „Bielefeld-Verschwörung“ ist ein Internet-Scherz aus dem Jahr 1994.'],
    ['Welcher Verein passt am besten ins Hotdog-Brötchen?', 'Eintracht Frankfurt', ['VfB Stuttgart', '1. FC Köln', 'Hannover 96'], 'Ein Würstchen mit Stadtnamen.', 'Eintracht Frankfurt gewann 2022 die Europa League im Finale gegen die Glasgow Rangers.']
  ],
  // Stufe 2
  [
    ['Welcher Verein gibt niemals die Hoffnung auf?', 'TSG Hoffenheim', ['SC Freiburg', 'FC Augsburg', '1. FSV Mainz 05'], 'Hoffen und heim.', 'Hoffenheim spielte 2008/09 erstmals Bundesliga und war als Aufsteiger Herbstmeister.'],
    ['Welcher Verein hat immer frei?', 'SC Freiburg', ['1. FC Heidenheim', 'VfL Bochum', 'Holstein Kiel'], 'Kein Termin, keine Schule, keine Arbeit.', 'Christian Streich trainierte den SC Freiburg von 2011 bis 2024.'],
    ['Welcher Verein heult nachts den Mond an?', 'VfL Wolfsburg', ['Bayer Leverkusen', 'Werder Bremen', 'Hamburger SV'], 'Ein Rudeltier.', 'Wolfsburg wurde 2009 Meister – mit dem Sturmduo Grafite und Edin Džeko.'],
    ['Welcher Verein lebt im Kloster?', 'Borussia Mönchengladbach', ['Borussia Dortmund', 'Fortuna Düsseldorf', '1. FC Köln'], 'Männer in Kutten.', 'Die junge Gladbacher Elf um Günter Netzer bekam in den 1960ern den Spitznamen „Fohlenelf“.'],
    ['Welcher Verein betet nicht?', '1. FC Heidenheim', ['FC St. Pauli', 'SC Freiburg', 'Hertha BSC'], 'So nannte man früher Ungläubige.', 'Heidenheim stieg 2023 zum ersten Mal in die Bundesliga auf.'],
    ['Welcher Verein ist heiliggesprochen?', 'FC St. Pauli', ['Union Berlin', 'Hertha BSC', 'Hamburger SV'], 'Steht vor dem Namen vieler Kirchen.', 'St. Pauli spielt am Millerntor mitten auf dem Hamburger Kiez und ist für seine Totenkopf-Fahnen bekannt.'],
    ['Welcher Verein hat nie einen leeren Akku?', 'Energie Cottbus', ['Dynamo Dresden', 'Hansa Rostock', 'Carl Zeiss Jena'], 'Strom, Power, Saft …', 'Energie Cottbus spielte in den 2000er-Jahren mehrere Spielzeiten in der Bundesliga.'],
    ['Welcher Verein sieht am schärfsten?', 'FC Carl Zeiss Jena', ['Dynamo Dresden', '1. FC Magdeburg', 'Rot-Weiß Erfurt'], 'Linsen, Brillen, Mikroskope.', 'Jena stand 1981 im Finale des Europapokals der Pokalsieger.'],
    ['Welcher Verein liegt im Brötchen mit Ketchup?', 'Hamburger SV', ['Hertha BSC', 'Holstein Kiel', 'Hannover 96'], 'Ein Fastfood-Klassiker.', 'Der HSV gewann 1983 den Europapokal der Landesmeister.'],
    ['Welcher Verein ist laut Name für die Verdauung zuständig?', 'SV Darmstadt 98', ['SV Sandhausen', 'SpVgg Greuther Fürth', 'Kickers Offenbach'], 'Ein Organ im Bauch.', 'Darmstadts Spitzname „die Lilien“ kommt von der Lilie im Stadtwappen.']
  ],
  // Stufe 3
  [
    ['Welcher Weltmeister von 2014 ist laut Wörterbuch ein falscher Gott?', 'Mario Götze', ['André Schürrle', 'Mesut Özil', 'Christoph Kramer'], 'Ein Idol, das angebetet wird.', 'Götze traf im WM-Finale 2014 in der 113. Minute zum 1:0 gegen Argentinien.'],
    ['Welcher Weltmeister von 2014 klingt nach einem kleinen Laden?', 'Christoph Kramer', ['Benedikt Höwedes', 'Erik Durm', 'Kevin Großkreutz'], 'Ein Kramladen gehört einem …', 'Kramer stand im WM-Finale 2014 überraschend in der Startelf und musste nach einem Zusammenprall raus.'],
    ['Welcher Weltmeister-Kapitän klingt nach einer müden Ente?', 'Philipp Lahm', ['Lothar Matthäus', 'Fritz Walter', 'Franz Beckenbauer'], 'Das Gegenteil von flott.', 'Lahm war Kapitän beim WM-Titel 2014 und trat danach aus der Nationalelf zurück.'],
    ['Welcher Weltmeister-Trainer von 1954 bietet Wanderern eine Unterkunft?', 'Sepp Herberger', ['Helmut Schön', 'Franz Beckenbauer', 'Dettmar Cramer'], 'Ein einfaches Nachtquartier.', 'Herberger prägte Sätze wie „Der Ball ist rund“ und „Ein Spiel dauert 90 Minuten“.'],
    ['Welcher Bundestrainer war laut Name besonders hübsch?', 'Helmut Schön', ['Sepp Herberger', 'Jupp Derwall', 'Berti Vogts'], 'Das Gegenteil von hässlich.', 'Unter Schön wurde Deutschland 1972 Europameister und 1974 Weltmeister.'],
    ['Welchen Trainer zählt man vor dem Einschlafen?', 'Thomas Schaaf', ['Thomas Doll', 'Thomas Tuchel', 'Thomas Schneider'], 'Mäh!', 'Schaaf führte Werder Bremen 2004 als Trainer zum Double.'],
    ['Welcher Trainer funkelt wie ein Stern?', 'Friedhelm Funkel', ['Dieter Hecking', 'Peter Neururer', 'Huub Stevens'], 'Glitzern, glänzen …', 'Funkel stieg als Trainer so oft in die Bundesliga auf wie kaum ein anderer.'],
    ['Welcher Trainer ist noch neuer als neu?', 'Peter Neururer', ['Friedhelm Funkel', 'Jörg Berger', 'Hans Meyer'], 'Neu, neuer, …', 'Neururer führte den VfL Bochum 2004 bis in den UEFA-Pokal.'],
    ['Welcher Gladbacher Spielmacher netzte laut Name immer ein?', 'Günter Netzer', ['Wolfgang Overath', 'Berti Vogts', 'Jupp Heynckes'], 'Der Ball zappelt im …', 'Netzer wechselte sich im Pokalfinale 1973 gegen Köln selbst ein und schoss das Siegtor.'],
    ['Welcher Golden-Goal-Held klingt nach einem gemütlichen Biergarten?', 'Oliver Bierhoff', ['Jürgen Klinsmann', 'Fredi Bobic', 'Stefan Kuntz'], 'Hopfen, Malz und ein Hof.', 'Bierhoff entschied das EM-Finale 1996 mit dem ersten Golden Goal eines großen Finals.']
  ],
  // Stufe 4
  [
    ['Welcher Nationalspieler klingt, als würde er eine Kneipe führen?', 'Florian Wirtz', ['Jamal Musiala', 'Kai Havertz', 'Leroy Sané'], 'Steht hinter dem Tresen.', 'Wirtz wechselte 2025 von Bayer Leverkusen zum FC Liverpool.'],
    ['Welcher Stürmer macht dir den Krug voll?', 'Niclas Füllkrug', ['Thomas Müller', 'Kevin Volland', 'Lukas Podolski'], 'Prost!', 'Füllkrug traf bei der WM 2022 gegen Spanien und Costa Rica.'],
    ['Welcher Norweger hat Frisur und Land im Namen?', 'Erling Haaland', ['Martin Ødegaard', 'Ole Gunnar Solskjær', 'Alexander Sørloth'], 'Auf dem Kopf und auf der Landkarte.', 'Haaland erzielte 2022/23 in seiner ersten Saison für Manchester City 36 Premier-League-Tore – Rekord.'],
    ['Welcher italienische Stürmer bewegt sich laut Name überhaupt nicht?', 'Ciro Immobile', ['Andrea Belotti', 'Lorenzo Insigne', 'Mario Balotelli'], 'Italienisch für „unbeweglich“.', 'Immobile spielte 2014/15 eine Saison für Borussia Dortmund.'],
    ['Welcher Weltstar ist auf Englisch ziemlich unordentlich?', 'Lionel Messi', ['Cristiano Ronaldo', 'Neymar', 'Kylian Mbappé'], 'Wie ein Kinderzimmer.', 'Messi gewann 2022 mit Argentinien die WM in Katar.'],
    ['Welcher Bayern-Spieler trägt einen König im Vornamen?', 'Kingsley Coman', ['Leroy Sané', 'Serge Gnabry', 'Jamal Musiala'], 'Englisch: King.', 'Coman köpfte Bayern 2020 im Champions-League-Finale gegen Paris zum 1:0-Sieg.'],
    ['Wie viele Spieler stehen pro Mannschaft zu Spielbeginn auf dem Platz?', '11', ['9', '10', '12'], 'Denk an den Elfmeterpunkt.', 'Sinkt die Zahl auf unter sieben Spieler pro Team, darf nicht weitergespielt werden.'],
    ['Welche Farbe hat die Karte für einen Platzverweis?', 'Rot', ['Gelb', 'Blau', 'Grün'], 'Farbe der Liebe – und der Wut.', 'Gelbe und Rote Karten gibt es seit der WM 1970 in Mexiko.'],
    ['Aus wie vielen Metern wird ein Elfmeter geschossen?', '11 Meter', ['9 Meter', '12 Meter', '16 Meter'], 'Steckt schon im Wort.', 'Genau sind es 12 Yards, also 10,97 Meter.'],
    ['In welchem Land fand die WM 2006 statt?', 'Deutschland', ['Frankreich', 'Japan und Südkorea', 'Südafrika'], 'Sommermärchen!', 'Das Turnier ging als „Sommermärchen“ in die Geschichte ein; Deutschland wurde Dritter.']
  ],
  // Stufe 5
  [
    ['Welcher Verein ist deutscher Rekordmeister?', 'FC Bayern München', ['1. FC Nürnberg', 'Borussia Dortmund', 'FC Schalke 04'], 'Spielt in Rot und kommt aus dem Süden.', 'Seinen ersten deutschen Meistertitel holte der FC Bayern bereits 1932.'],
    ['Wer wurde 2014 in Brasilien Weltmeister?', 'Deutschland', ['Argentinien', 'Brasilien', 'Niederlande'], 'Vier Sterne auf dem Trikot.', 'Im Halbfinale schlug Deutschland Gastgeber Brasilien mit 7:1.'],
    ['Welches Land gewann 1930 die erste Weltmeisterschaft?', 'Uruguay', ['Brasilien', 'Argentinien', 'Italien'], 'Es war auch Gastgeber.', 'Uruguay besiegte im ersten WM-Finale den Nachbarn Argentinien mit 4:2.'],
    ['Wie heißt das Stadion des FC Bayern seit 2005?', 'Allianz Arena', ['Olympiastadion', 'Grünwalder Stadion', 'Säbener Arena'], 'Sieht aus wie ein Schlauchboot.', 'Die Außenhaut der Arena kann in verschiedenen Farben leuchten.'],
    ['In welcher Stadt spielt der FC Schalke 04?', 'Gelsenkirchen', ['Schalke', 'Bochum', 'Herne'], 'Vorsicht, eine Antwort ist nur ein Stadtteil.', 'Schalke ist ein Stadtteil von Gelsenkirchen – daher der Vereinsname.'],
    ['Wofür steht „BVB“ bei Borussia Dortmund?', 'Ballspielverein Borussia', ['Bund Vereinigter Ballsportler', 'Borussia Verein für Ballsport', 'Ballverein Borussia Bundesliga'], 'Das erste B steht für Ball.', 'Der BVB wurde 1909 gegründet.'],
    ['Wie viele Punkte gibt es in der Bundesliga für einen Sieg?', '3', ['1', '2', '4'], 'Mehr als zwei, weniger als vier.', 'Bis 1995 gab es in der Bundesliga nur zwei Punkte pro Sieg.'],
    ['Wie lange dauert eine Halbzeit ohne Nachspielzeit?', '45 Minuten', ['40 Minuten', '50 Minuten', '60 Minuten'], 'Ein Spiel dauert 90 Minuten.', 'Eine Verlängerung besteht aus zweimal 15 Minuten.'],
    ['Wie nennen Fans die Bundesliga-Meisterschale?', 'Salatschüssel', ['Suppenteller', 'Kuchenblech', 'Bratpfanne'], 'Da kommt Grünzeug rein.', 'Die Meisterschale wird seit 1949 vergeben; auf ihr stehen die Namen aller Meister.'],
    ['Welcher Verein spielt im Signal Iduna Park?', 'Borussia Dortmund', ['FC Schalke 04', 'Borussia Mönchengladbach', 'VfL Bochum'], 'Gelbe Wand.', 'Das Stadion hieß früher Westfalenstadion; die Südtribüne gilt als größte Stehplatztribüne Europas.'],
    ['Wie viele Mannschaften nahmen an der WM 2026 teil?', '48', ['32', '40', '64'], 'So viele wie noch nie.', 'Seit 1998 spielten zuvor genau 32 Teams bei einer WM.']
  ],
  // Stufe 6
  [
    ['Welcher Verein wurde 1998 als Aufsteiger Deutscher Meister?', '1. FC Kaiserslautern', ['VfL Wolfsburg', 'Werder Bremen', 'VfB Stuttgart'], 'Rote Teufel vom Betzenberg.', 'Trainer war Otto Rehhagel – kein anderer Aufsteiger hat das je geschafft.'],
    ['Wer schoss Deutschland 1990 im WM-Finale per Elfmeter zum Titel?', 'Andreas Brehme', ['Lothar Matthäus', 'Rudi Völler', 'Jürgen Klinsmann'], 'Er konnte mit beiden Füßen gleich gut schießen.', 'Eigentlich sollte Matthäus schießen – der hatte aber Probleme mit seinem Schuh.'],
    ['Welches Land wurde 2004 sensationell Europameister?', 'Griechenland', ['Portugal', 'Tschechien', 'Dänemark'], 'Der Trainer kam aus Deutschland.', 'Trainer der Griechen war Otto Rehhagel.'],
    ['Gegen wen gewann Deutschland 2014 das WM-Finale?', 'Argentinien', ['Niederlande', 'Brasilien', 'Frankreich'], 'Tango!', 'Das Finale im Maracanã endete 1:0 nach Verlängerung.'],
    ['Wer erzielte 1986 gegen England das Tor mit der „Hand Gottes“?', 'Diego Maradona', ['Pelé', 'Mario Kempes', 'Gabriel Batistuta'], 'Die Nummer 10 aus Argentinien.', 'Im selben Spiel lief er übers halbe Feld und erzielte das „Tor des Jahrhunderts“.'],
    ['Wie hieß das Maskottchen der WM 2006?', 'Goleo', ['Footix', 'Zakumi', 'Striker'], 'Ein Löwe ohne Hose.', 'Goleo war ein Löwe; sein sprechender Ball hieß Pille.'],
    ['Wie heißt das Stadion des FC St. Pauli?', 'Millerntor-Stadion', ['Volksparkstadion', 'Stadion Hoheluft', 'Stadion An der Alten Försterei'], 'Ein altes Hamburger Stadttor.', 'Das Millerntor liegt nur ein paar Schritte von der Reeperbahn entfernt.'],
    ['Wer war Kapitän der DFB-Elf beim WM-Titel 1990?', 'Lothar Matthäus', ['Rudi Völler', 'Andreas Brehme', 'Klaus Augenthaler'], 'Er hat die meisten Länderspiele für Deutschland.', 'Matthäus wurde 1991 der erste Weltfußballer der FIFA.'],
    ['Welcher Verein gewann 2013 das erste rein deutsche Champions-League-Finale?', 'FC Bayern München', ['Borussia Dortmund', 'FC Schalke 04', 'Bayer Leverkusen'], 'Das Jahr des Triples.', 'Arjen Robben traf in Wembley kurz vor Schluss zum 2:1 gegen Dortmund.'],
    ['Bei welchem Verein spielte Uwe Seeler seine ganze Profikarriere?', 'Hamburger SV', ['Werder Bremen', 'Hannover 96', 'Holstein Kiel'], 'Raute im Herzen.', '„Uns Uwe“ lehnte ein Millionenangebot von Inter Mailand ab und blieb in Hamburg.']
  ],
  // Stufe 7
  [
    ['Welcher Verein wurde 2009 in Leipzig gegründet?', 'RB Leipzig', ['1. FC Lokomotive Leipzig', 'BSG Chemie Leipzig', 'FC Sachsen Leipzig'], 'Ein Getränkekonzern steckt dahinter.', 'Der Verein übernahm das Oberliga-Startrecht des SSV Markranstädt.'],
    ['Gegen welches Land gewann Deutschland das WM-Finale 1954?', 'Ungarn', ['Österreich', 'Brasilien', 'Uruguay'], 'Puskás spielte für sie.', 'Helmut Rahn erzielte im Berner Wankdorfstadion das 3:2-Siegtor.'],
    ['Welcher Verteidiger gewann 2006 den Ballon d’Or?', 'Fabio Cannavaro', ['Paolo Maldini', 'Alessandro Nesta', 'Philipp Lahm'], 'Er war Kapitän des Weltmeisters 2006.', 'Cannavaro führte Italien 2006 als Kapitän zum WM-Titel.'],
    ['Welcher Deutsche gewann 1996 den Ballon d’Or?', 'Matthias Sammer', ['Lothar Matthäus', 'Jürgen Klinsmann', 'Andreas Köpke'], 'Ein Rotschopf aus Dresden.', 'Sammer war Libero beim EM-Titel 1996 und spielte für Borussia Dortmund.'],
    ['Wie weit muss die Mauer beim Freistoß vom Ball entfernt stehen?', '9,15 Meter', ['5,50 Meter', '7,32 Meter', '11 Meter'], 'Exakt zehn Yards.', '9,15 Meter ist auch der Radius des Mittelkreises.'],
    ['Welcher Torwart hatte 2006 im WM-Viertelfinale gegen Argentinien einen Spickzettel im Stutzen?', 'Jens Lehmann', ['Oliver Kahn', 'Timo Hildebrand', 'Robert Enke'], 'Er stand damals bei Arsenal unter Vertrag.', 'Lehmann hielt im Elfmeterschießen zwei Schüsse; der Zettel wurde später für eine Million Euro ersteigert.'],
    ['Welcher Verein gewann 1997 als „Eurofighter“ den UEFA-Pokal?', 'FC Schalke 04', ['Karlsruher SC', 'Borussia Dortmund', 'FC Bayern München'], 'Königsblau.', 'Schalke besiegte im Finale Inter Mailand im Elfmeterschießen.'],
    ['Welcher Dortmunder traf 1997 im Champions-League-Finale Sekunden nach seiner Einwechslung per Heber?', 'Lars Ricken', ['Karl-Heinz Riedle', 'Andreas Möller', 'Stéphane Chapuisat'], 'Ein Eigengewächs aus Dortmund.', 'Der BVB gewann das Finale in München mit 3:1 gegen Juventus Turin.'],
    ['Welche Liga ist die vierthöchste Spielklasse in Deutschland?', 'Regionalliga', ['Oberliga', 'Verbandsliga', 'Landesliga'], 'Direkt unter der 3. Liga.', 'Die eingleisige 3. Liga gibt es seit der Saison 2008/09.'],
    ['Welcher Verein trägt den Spitznamen „Die Geißböcke“?', '1. FC Köln', ['1. FC Kaiserslautern', 'Borussia Mönchengladbach', 'SV Darmstadt 98'], 'Am Rhein, mit Dom.', 'Maskottchen ist ein echter Ziegenbock namens Hennes.']
  ],
  // Stufe 8
  [
    ['Welcher Verein lief als erster in der Bundesliga mit Trikotwerbung auf?', 'Eintracht Braunschweig', ['FC Bayern München', 'Hamburger SV', 'Borussia Mönchengladbach'], 'Ein Hirsch auf der Brust.', '1973 trug Braunschweig das Hirsch-Logo eines Kräuterlikörs auf dem Trikot.'],
    ['Wofür steht „BSG“ im Namen der BSG Chemie Leipzig?', 'Betriebssportgemeinschaft', ['Ballsportgesellschaft', 'Bürgersportgruppe', 'Bezirkssportgenossenschaft'], 'Denk an DDR-Betriebe.', 'In der DDR waren viele Klubs an volkseigene Betriebe angebunden.'],
    ['Woher hat der FC Arsenal seinen Namen?', 'Von Arbeitern einer Rüstungsfabrik', ['Von einem Waffenladen des Gründers', 'Von einer Kaserne der Royal Navy', 'Von einem Pub in Nordlondon'], 'Kanonen im Wappen.', 'Der Klub wurde 1886 von Arbeitern des Royal Arsenal in Woolwich gegründet.'],
    ['Welcher Verein ist Rekordmeister der Schweiz?', 'Grasshopper Club Zürich', ['FC Basel', 'BSC Young Boys', 'FC Zürich'], 'Ein Insekt im Namen.', 'GC hat die meisten Titel; der FC Basel dominierte dafür die 2010er-Jahre.'],
    ['Wer erzielte 1963 das erste Tor der Bundesliga-Geschichte?', 'Timo Konietzka', ['Uwe Seeler', 'Hans Schäfer', 'Max Morlock'], 'Ein Dortmunder.', 'Konietzka traf am 24. August 1963 schon in der ersten Minute bei Werder Bremen.'],
    ['Wer wurde 1964 erster Meister der Bundesliga?', '1. FC Köln', ['Hamburger SV', 'Borussia Dortmund', 'TSV 1860 München'], 'Am Rhein.', 'Die erste Bundesliga-Saison 1963/64 hatte nur 16 Vereine.'],
    ['Welchen Bundesliga-Rekord hält Charly Körbel?', 'Die meisten Spiele', ['Die meisten Eigentore', 'Die meisten Gelben Karten', 'Die meisten Tore als Verteidiger'], 'Er war einfach immer da.', 'Körbel bestritt 602 Bundesliga-Spiele – alle für Eintracht Frankfurt.'],
    ['Welcher Verein gewann 1978 mit 12:0 gegen Dortmund – bis heute der höchste Bundesliga-Sieg?', 'Borussia Mönchengladbach', ['FC Bayern München', 'Hamburger SV', '1. FC Köln'], 'Die Fohlen.', 'Trotz des Kantersiegs wurde Gladbach nur Zweiter – Köln war wegen der Tordifferenz Meister.'],
    ['Welcher Schalker Torwart traf 1997 im Revierderby per Kopf zum späten Ausgleich?', 'Jens Lehmann', ['Frank Rost', 'Hans-Jörg Butt', 'Oliver Reck'], 'Später Nationaltorwart bei der WM 2006.', 'Lehmann gilt als erster Torwart mit einem Bundesliga-Tor aus dem laufenden Spiel.'],
    ['Wo wird das DFB-Pokalfinale seit 1985 ausgetragen?', 'Olympiastadion Berlin', ['Allianz Arena', 'Waldstadion Frankfurt', 'Westfalenstadion'], '„… wir fahren nach …“', 'Deshalb singen Fans schon in der ersten Runde „Berlin, Berlin, wir fahren nach Berlin“.'],
    ['Welcher Verein trägt den Spitznamen „Die Zebras“?', 'MSV Duisburg', ['Eintracht Trier', 'Preußen Münster', 'SV Meppen'], 'Blau-weiße Streifen im Ruhrgebiet.', 'Der Name kommt vom blau-weiß gestreiften Trikot.']
  ],
  // Stufe 9
  [
    ['Welcher Verein ist Rekordmeister Österreichs?', 'SK Rapid Wien', ['FK Austria Wien', 'Red Bull Salzburg', 'SK Sturm Graz'], 'Grün-Weiß aus Hütteldorf.', 'Salzburg holte ab 2014 zehn Titel in Serie, liegt insgesamt aber deutlich hinter Rapid.'],
    ['Wer erzielte 1974 das Siegtor im WM-Finale gegen die Niederlande?', 'Gerd Müller', ['Paul Breitner', 'Bernd Hölzenbein', 'Uli Hoeneß'], 'Der Bomber der Nation.', 'Breitner hatte zuvor per Elfmeter ausgeglichen; Deutschland gewann in München 2:1.'],
    ['Wer schoss bei der WM 1974 das einzige Tor im Spiel DDR gegen BRD?', 'Jürgen Sparwasser', ['Joachim Streich', 'Hans-Jürgen Kreische', 'Peter Ducke'], 'Ein Magdeburger.', 'Es war das einzige Länderspiel zwischen beiden deutschen Staaten.'],
    ['Welcher DDR-Klub gewann 1974 den Europapokal der Pokalsieger?', '1. FC Magdeburg', ['Dynamo Dresden', 'FC Carl Zeiss Jena', 'BFC Dynamo'], 'Aus Sachsen-Anhalt.', 'Magdeburg schlug im Finale in Rotterdam den AC Mailand mit 2:0.'],
    ['Welcher Verein wurde zehnmal in Folge DDR-Meister?', 'BFC Dynamo', ['Dynamo Dresden', 'FC Carl Zeiss Jena', 'ASK Vorwärts Berlin'], 'Aus Ost-Berlin.', 'Die Serie von 1979 bis 1988 galt als von der Stasi begünstigt.'],
    ['Wie nennt man Thomas Helmers Treffer von 1994, bei dem der Ball am Tor vorbeiging?', 'Phantomtor', ['Geistertor', 'Luftlochtor', 'Schattentor'], 'Ein Gespenst, das man nicht sieht.', 'Das Spiel gegen Nürnberg wurde wiederholt – Bayern gewann dann 5:0.'],
    ['Welcher Verein ging 2001 als „Meister der Herzen“ in die Geschichte ein?', 'FC Schalke 04', ['Bayer Leverkusen', 'Borussia Dortmund', 'Hamburger SV'], 'Vier Minuten lang Meister.', 'Bayern glich in Hamburg in der Nachspielzeit aus und schnappte Schalke den Titel weg.'],
    ['In welcher Saison wurde Bayer Leverkusen ungeschlagen Meister?', '2023/24', ['2001/02', '2009/10', '2019/20'], 'Noch gar nicht so lange her.', 'Unter Xabi Alonso gewann Leverkusen dazu den DFB-Pokal.', ],
    ['Wen fuhr Rudi Völler 2003 im TV-Interview in Island wegen „Weißbier“ an?', 'Waldemar Hartmann', ['Gerhard Delling', 'Reinhold Beckmann', 'Béla Réthy'], 'Spitzname „Waldi“.', 'Völlers Wutrede nach dem 0:0 in Reykjavík gilt bis heute als Kult.'],
    ['Welchen Spieler nannte Giovanni Trapattoni 1998 in seiner Wutrede beim Namen?', 'Thomas Strunz', ['Mehmet Scholl', 'Mario Basler', 'Carsten Jancker'], '„Was erlauben …?“', 'Die Rede endete mit dem berühmten Satz „Ich habe fertig“.'],
    ['Wer war Kapitän der deutschen Weltmeister von 1954?', 'Fritz Walter', ['Helmut Rahn', 'Toni Turek', 'Max Morlock'], 'Nach ihm ist eine Wetterlage benannt.', 'Regenwetter heißt „Fritz-Walter-Wetter“, weil er im Regen am besten spielte.']
  ],
  // Stufe 10
  [
    ['Welche Mannschaft blieb 2003/04 in der Premier League ungeschlagen?', 'FC Arsenal', ['FC Chelsea', 'Manchester United', 'FC Liverpool'], 'Die „Unbesiegbaren“ aus Nordlondon.', 'Die „Invincibles“ unter Arsène Wenger holten 26 Siege und 12 Unentschieden.'],
    ['Welcher Verein wurde 2016 sensationell englischer Meister?', 'Leicester City', ['Tottenham Hotspur', 'FC Everton', 'West Ham United'], 'Die Füchse.', 'Vor der Saison lagen die Wettquoten auf den Titel bei 5000:1.'],
    ['Für welches Nationalteam hätte Erling Haaland auch spielen können?', 'England', ['Schweden', 'Dänemark', 'Island'], 'Schau auf seinen Geburtsort.', 'Haaland kam 2000 in Leeds zur Welt, als sein Vater dort spielte.'],
    ['Wer erzielte 1994 bei einer WM fünf Tore in einem einzigen Spiel?', 'Oleg Salenko', ['Jürgen Klinsmann', 'Romário', 'Hristo Stoichkov'], 'Ein Russe.', 'Er traf beim 6:1 gegen Kamerun – trotzdem schied Russland in der Vorrunde aus.'],
    ['Wer erzielte das schnellste Tor der WM-Geschichte?', 'Hakan Şükür', ['Clint Dempsey', 'Bryan Robson', 'Thomas Müller'], 'Ein Türke.', 'Er traf 2002 im Spiel um Platz drei gegen Südkorea nach rund 11 Sekunden.'],
    ['Seit welcher WM gibt es Gelbe und Rote Karten?', '1970', ['1954', '1966', '1982'], 'Das Turnier in Mexiko.', 'Die Idee hatte der Engländer Ken Aston – angeblich beim Warten an einer Ampel.'],
    ['In welchem Jahr wurde der DFB gegründet?', '1900', ['1888', '1919', '1949'], 'Eine ganz runde Zahl.', 'Die Gründung fand in Leipzig statt.'],
    ['Welcher Verein wurde 1903 erster Deutscher Meister?', 'VfB Leipzig', ['Karlsruher FV', '1. FC Nürnberg', 'Hertha BSC'], 'Gleiche Stadt wie die DFB-Gründung.', 'Im Finale in Hamburg-Altona schlug Leipzig den DFC Prag mit 7:2.'],
    ['Was besagt die Rückpassregel von 1992?', 'Der Torwart darf einen absichtlichen Rückpass mit dem Fuß nicht aufnehmen', ['Rückpässe zum Torwart sind ganz verboten', 'Nach einem Rückpass muss der Torwart sofort abschlagen', 'Ein Rückpass ist nur aus der eigenen Hälfte erlaubt'], 'Es geht um die Hände.', 'Die Regel kam nach der zähen WM 1990, bei der viel auf Zeit gespielt wurde.'],
    ['Welcher Trainer gewann den Landesmeister-Pokal als Erster mit zwei verschiedenen Vereinen?', 'Ernst Happel', ['Ottmar Hitzfeld', 'Jupp Heynckes', 'José Mourinho'], 'Ein Österreicher.', 'Happel siegte 1970 mit Feyenoord und 1983 mit dem HSV.']
  ],
  // Stufe 11
  [
    ['Welcher ist der älteste noch bestehende Fußballverein der Welt?', 'Sheffield FC', ['Notts County', 'Queen’s Park', 'Wanderers FC'], 'Stadt des Stahls.', 'Sheffield FC wurde 1857 gegründet.'],
    ['Gegen wen bestritt Deutschland 1908 sein erstes Länderspiel?', 'Schweiz', ['Österreich', 'England', 'Niederlande'], 'Ein Nachbar mit vier Landessprachen.', 'Die Partie in Basel ging 3:5 verloren.'],
    ['Welches war 1872 das erste offizielle Länderspiel der Fußballgeschichte?', 'Schottland gegen England', ['England gegen Wales', 'Schottland gegen Irland', 'England gegen Frankreich'], 'Ein Duell auf derselben Insel.', 'Es endete 0:0 in Glasgow.'],
    ['Welcher Verein stellte 1965/66 mit nur zwei Saisonsiegen den Negativrekord der Bundesliga auf?', 'Tasmania Berlin', ['Hertha BSC', 'Blau-Weiß 90 Berlin', 'Tennis Borussia Berlin'], 'Klingt nach einer Insel bei Australien.', 'Tasmania rückte kurzfristig nach, weil Hertha die Lizenz entzogen worden war.'],
    ['Welcher Afrikaner gewann 1995 den Ballon d’Or?', 'George Weah', ['Roger Milla', 'Abédi Pelé', 'Didier Drogba'], 'Er wurde später Staatspräsident.', 'Weah wurde 2018 Präsident von Liberia.'],
    ['Wer gewann bei der WM 2010 den Goldenen Schuh als bester Torschütze?', 'Thomas Müller', ['David Villa', 'Wesley Sneijder', 'Diego Forlán'], 'Ein „Raumdeuter“.', 'Vier Spieler hatten fünf Tore – Müller gewann dank seiner Vorlagen.'],
    ['Wie hieß der Krake, der bei der WM 2010 Spielergebnisse vorhersagte?', 'Paul', ['Otto', 'Karl', 'Fritz'], 'Kurz und biblisch.', 'Paul lebte im Sea Life Oberhausen und lag bei allen deutschen WM-Spielen richtig.'],
    ['Wie hieß der offizielle Spielball der WM 2010?', 'Jabulani', ['Teamgeist', 'Brazuca', 'Telstar'], 'Ein Wort aus dem Zulu.', 'Viele Torhüter klagten über seine flatternde Flugbahn.'],
    ['Wie viele Auswechslungen hat ein Team in der Bundesliga seit 2020?', 'Fünf', ['Drei', 'Vier', 'Beliebig viele'], 'Eine ganze Hand voll.', 'Die Regel kam in der Corona-Zeit und blieb dauerhaft.'],
    ['In welcher Saison wurde der Videobeweis in der Bundesliga eingeführt?', '2017/18', ['2014/15', '2019/20', '2021/22'], 'Ein Jahr vor der WM in Russland.', 'Die Video-Assistenten sitzen zentral in Köln.', ],
    ['Wer schoss Spanien im WM-Finale 2026 zum Titel?', 'Ferran Torres', ['Lamine Yamal', 'Mikel Oyarzabal', 'Dani Olmo'], 'Er spielt für den FC Barcelona.', 'Er traf in der Verlängerung zum 1:0 gegen Argentinien – Spaniens zweiter WM-Titel nach 2010.']
  ],
  // Stufe 12
  [
    ['Welcher Verein gewann 1983 den Landesmeister-Pokal durch ein Tor von Felix Magath?', 'Hamburger SV', ['FC Bayern München', 'Borussia Mönchengladbach', '1. FC Köln'], 'Ernst Happel war Trainer.', 'Der HSV schlug im Finale in Athen Juventus Turin mit 1:0.'],
    ['Welcher Torwart wurde 1982 durch sein Foul an Patrick Battiston berüchtigt?', 'Harald Schumacher', ['Sepp Maier', 'Bodo Illgner', 'Eike Immel'], 'Spitzname „Toni“.', 'Das Halbfinale gegen Frankreich war das erste Elfmeterschießen der WM-Geschichte.'],
    ['Was geschah bei der „Schmach von Gijón“ 1982?', 'Deutschland und Österreich schoben ein 1:0 über die Zeit', ['Deutschland verlor gegen Algerien und schied aus', 'Ein Elfmeter wurde dreimal wiederholt', 'Das Spiel wurde wegen Regens abgebrochen'], 'Beide Teams hatten kein Interesse an mehr Toren.', 'Algerien schied dadurch aus; seitdem laufen letzte Gruppenspiele zeitgleich.'],
    ['Wer schoss bei der „Schmach von Córdoba“ 1978 das Siegtor für Österreich?', 'Hans Krankl', ['Herbert Prohaska', 'Toni Polster', 'Bruno Pezzey'], 'Ein Wiener Mittelstürmer.', 'Reporter Edi Finger jubelte dabei „I wer’ narrisch!“.'],
    ['Wer war Trainer der Schalker „Eurofighter“ von 1997?', 'Huub Stevens', ['Jörg Berger', 'Rudi Assauer', 'Ralf Rangnick'], 'Ein Niederländer.', 'Von ihm stammt der Satz „Die Null muss stehen“.'],
    ['Wie oft gewann Carlo Ancelotti als Trainer die Champions League?', '5', ['3', '4', '6'], 'Eine Hand voll.', 'Zweimal mit dem AC Mailand, dreimal mit Real Madrid – Rekord.'],
    ['Welche Nation hat die Copa América am häufigsten gewonnen?', 'Argentinien', ['Uruguay', 'Brasilien', 'Chile'], 'Sie siegte 2021 und 2024.', 'Mit den Titeln 2021 und 2024 zog Argentinien an Uruguay vorbei.'],
    ['Welcher Verein ist Rekordmeister Portugals?', 'Benfica Lissabon', ['FC Porto', 'Sporting Lissabon', 'Sporting Braga'], 'Die Adler.', 'Benfica gewann 1961 und 1962 den Europapokal der Landesmeister.'],
    ['Bei welchem Verein spielte Jean-Marc Bosman, als er 1995 den Transfermarkt veränderte?', 'RFC Lüttich', ['RSC Anderlecht', 'FC Brügge', 'Standard Lüttich'], 'Vorsicht, zwei Antworten kommen aus derselben Stadt.', 'Seit dem Bosman-Urteil dürfen Spieler nach Vertragsende ablösefrei wechseln.'],
    ['Wie hieß das Stadion, in dem 1954 das „Wunder von Bern“ stattfand?', 'Wankdorfstadion', ['Letzigrund', 'St. Jakob', 'Hardturm'], 'Heute spielen dort die Young Boys.', 'Das alte Stadion wurde 2001 abgerissen; heute steht dort das Stadion Wankdorf.']
  ],
  // Stufe 13
  [
    ['Wer gewann 2007 als Letzter vor der Messi-Ronaldo-Ära den Ballon d’Or?', 'Kaká', ['Ronaldinho', 'Andrij Schewtschenko', 'Thierry Henry'], 'Ein Brasilianer beim AC Mailand.', 'Danach gewannen nur Messi und Ronaldo – bis Luka Modrić 2018 die Serie beendete.'],
    ['Welches dieser Stadien liegt am nördlichsten?', 'Holstein-Stadion (Kiel)', ['Ostseestadion (Rostock)', 'Volksparkstadion (Hamburg)', 'Weserstadion (Bremen)'], 'Beide Ostsee-Städte sind knapp dran.', 'Kiel liegt auf rund 54,3 Grad Nord, Rostock auf etwa 54,1.'],
    ['Wie viele Tore erzielte Gerd Müller in der Bundesliga-Saison 1971/72?', '40', ['36', '38', '42'], 'Eine runde Zahl.', 'Erst Robert Lewandowski übertraf ihn 2021 mit 41 Toren.'],
    ['Ab welcher Saison gab es in der Bundesliga drei Punkte für einen Sieg?', '1995/96', ['1988/89', '1992/93', '1999/2000'], 'Direkt nach der WM in den USA.', 'Die FIFA hatte die Drei-Punkte-Regel bei der WM 1994 eingeführt.'],
    ['Wer erzielte 2015 fünf Tore in neun Minuten gegen Wolfsburg?', 'Robert Lewandowski', ['Thomas Müller', 'Arjen Robben', 'Mario Gomez'], 'Er kam erst zur Halbzeit ins Spiel.', 'Lewandowski war erst zur Pause eingewechselt worden – Bayern gewann 5:1.'],
    ['Welcher Verein gewann 1966 als erster deutscher Klub einen Europapokal?', 'Borussia Dortmund', ['TSV 1860 München', 'FC Bayern München', 'Hamburger SV'], 'Schwarz-Gelb.', 'Der BVB holte den Europapokal der Pokalsieger gegen Liverpool in Glasgow.'],
    ['Welcher deutsche Star wechselte 1977 zu Cosmos New York?', 'Franz Beckenbauer', ['Gerd Müller', 'Paul Breitner', 'Günter Netzer'], 'Der Kaiser.', 'Bei Cosmos spielte er an der Seite von Pelé.'],
    ['Welcher Spieler wurde als einziger dreimal Weltmeister?', 'Pelé', ['Garrincha', 'Cafu', 'Ronaldo'], 'Er heißt eigentlich Edson.', 'Pelé gewann die WM 1958, 1962 und 1970.'],
    ['In welcher Stadt besiegte Uruguay 1950 Brasilien im entscheidenden WM-Spiel („Maracanaço“)?', 'Rio de Janeiro', ['São Paulo', 'Montevideo', 'Belo Horizonte'], 'Zuckerhut.', 'Uruguay gewann 2:1 vor fast 200.000 Zuschauern im Maracanã.'],
    ['Welcher Torwart erzielte die meisten Tore der Fußballgeschichte?', 'Rogério Ceni', ['José Luis Chilavert', 'Jorge Campos', 'René Higuita'], 'Ein Brasilianer vom FC São Paulo.', 'Ceni traf über 100-mal, vor allem per Freistoß und Elfmeter.']
  ],
  // Stufe 14
  [
    ['Mit wie vielen Spielern muss ein Team mindestens auf dem Platz stehen?', '7', ['5', '6', '8'], 'Eine Glückszahl.', 'Fällt ein Team darunter, wird das Spiel abgebrochen.'],
    ['Wer gründete 1899 den FC Barcelona?', 'Joan Gamper', ['Santiago Bernabéu', 'Josep Suñol', 'Johan Cruyff'], 'Ein Schweizer.', 'Gamper suchte per Zeitungsanzeige nach Mitspielern.'],
    ['Welcher Verein wird in Italien „die alte Dame“ genannt?', 'Juventus Turin', ['AC Mailand', 'Inter Mailand', 'AS Rom'], 'Schwarz-weiß.', 'Trotz des Spitznamens wurde Juventus 1897 von Schülern gegründet.'],
    ['In welcher Stadt wurde Jamal Musiala geboren?', 'Stuttgart', ['London', 'München', 'Fulda'], 'Schwabenland.', 'Musiala wuchs teils in England auf und spielte dort für Juniorenteams.'],
    ['Wer trug den Spitznamen „Kopfball-Ungeheuer“?', 'Horst Hrubesch', ['Uwe Seeler', 'Dieter Hoeneß', 'Carsten Jancker'], 'Später Trainer der Frauen-Nationalelf.', 'Hrubesch köpfte Deutschland im EM-Finale 1980 gegen Belgien zum Sieg.'],
    ['Wem wird der Satz „Mailand oder Madrid – Hauptsache Italien!“ zugeschrieben?', 'Andreas Möller', ['Lothar Matthäus', 'Mario Basler', 'Thomas Häßler'], 'Er spielte später für Juventus.', 'Möller spielte tatsächlich bei Juventus Turin – und später für Schalke und Dortmund.'],
    ['Welcher Trainer prägte den Satz „Lebbe geht weiter“?', 'Dragoslav Stepanović', ['Branko Zebec', 'Aleksandar Ristić', 'Ivica Horvat'], 'Trainer von Eintracht Frankfurt.', 'Er sagte ihn 1992, nachdem Frankfurt den Titel am letzten Spieltag verspielt hatte.'],
    ['Welches Land wurde 1992 Europameister, obwohl es nur als Nachrücker dabei war?', 'Dänemark', ['Schweden', 'Niederlande', 'Norwegen'], 'Aus dem Urlaub zum Titel.', 'Dänemark ersetzte das ausgeschlossene Jugoslawien und schlug im Finale Deutschland 2:0.'],
    ['Wer gewann 1993 die erste Saison unter dem Namen Champions League?', 'Olympique Marseille', ['AC Mailand', 'FC Barcelona', 'Ajax Amsterdam'], 'Ein französischer Klub.', 'Marseille schlug im Finale Milan 1:0 – Basile Boli köpfte das Tor.'],
    ['Welchem Torwart rief Reporter Herbert Zimmermann 1954 „Du bist ein Fußballgott“ zu?', 'Toni Turek', ['Hans Tilkowski', 'Sepp Maier', 'Fritz Herkenrath'], 'Spielte für Fortuna Düsseldorf.', 'Die Radioreportage vom Finale in Bern gilt als die berühmteste der deutschen Sportgeschichte.']
  ],
  // Stufe 15
  [
    ['Gegen wen verlor Eintracht Frankfurt 1960 das Landesmeister-Finale mit 3:7?', 'Real Madrid', ['Benfica Lissabon', 'AC Mailand', 'FC Barcelona'], 'Die Königlichen.', 'Ferenc Puskás traf viermal, Alfredo Di Stéfano dreimal.'],
    ['In welchem Jahr wurde Fortuna Düsseldorf Deutscher Meister?', '1933', ['1925', '1949', '1979'], 'Lange vor der Bundesliga.', 'Es ist bis heute der einzige Meistertitel der Fortuna.'],
    ['Welcher Verein war 1963 KEIN Gründungsmitglied der Bundesliga?', 'FC Bayern München', ['Preußen Münster', '1. FC Saarbrücken', 'Meidericher SV'], 'Aus München durfte nur einer rein.', 'Aus München kam 1860 zum Zug; die Bayern stiegen erst 1965 auf.'],
    ['Wer erzielte bei der WM 1958 13 Tore in einem einzigen Turnier?', 'Just Fontaine', ['Pelé', 'Sándor Kocsis', 'Helmut Rahn'], 'Ein Franzose.', 'Fontaine traf in allen sechs Spielen seiner Mannschaft.'],
    ['Welcher Torwart zeigte 1995 in Wembley die „Skorpion-Parade“?', 'René Higuita', ['Jorge Campos', 'José Luis Chilavert', 'Rogério Ceni'], 'Ein Kolumbianer mit Lockenmähne.', 'Er wehrte den Ball im Testspiel gegen England mit den Fersen über dem Kopf ab.'],
    ['Wie hieß der WM-Pokal, den Brasilien 1970 für immer behalten durfte?', 'Coupe Jules Rimet', ['Henri-Delaunay-Pokal', 'Copa Lipton', 'Coupe Charles Miller'], 'Benannt nach einem früheren FIFA-Präsidenten.', 'Der Pokal wurde 1983 in Rio gestohlen und tauchte nie wieder auf.'],
    ['Wie viele Vereine spielten in der ersten Bundesliga-Saison 1963/64?', '16', ['14', '18', '20'], 'Weniger als heute.', 'Seit 1965 sind es 18 – nur 1991/92 waren es nach der Wiedervereinigung 20.'],
    ['Welchen Zusatz bekam Real Madrid 1920 von König Alfons XIII.?', 'Real (königlich)', ['Club de Fútbol', 'Atlético', 'Castilla'], 'Steckt im heutigen Namen.', 'Gegründet wurde der Klub 1902 als Madrid Football Club.'],
    ['Wer kommentierte 1954 „Aus dem Hintergrund müsste Rahn schießen …“?', 'Herbert Zimmermann', ['Rudi Michel', 'Heinz Florian Oertel', 'Werner Hansch'], 'Ein Radioreporter des NWDR.', 'Seine Reportage vom WM-Finale in Bern ist bis heute legendär.'],
    ['Welches Land gewann 1960 die erste Europameisterschaft?', 'Sowjetunion', ['Jugoslawien', 'Spanien', 'Frankreich'], 'Den Staat gibt es nicht mehr.', 'Im Tor stand Torwartlegende Lew Jaschin.'],
    ['Welcher Torwart gewann 1963 den Ballon d’Or?', 'Lew Jaschin', ['Dino Zoff', 'Oliver Kahn', 'Gianluigi Buffon'], 'Die „schwarze Spinne“.', 'Jaschin ist der einzige Torwart, der die Auszeichnung im 20. Jahrhundert gewann.'],
    ['Wer gewann 1961 den ersten Europapokal der Pokalsieger?', 'AC Florenz', ['Glasgow Rangers', 'Atlético Madrid', 'Tottenham Hotspur'], 'Lila Trikots aus der Toskana.', 'Florenz schlug im Finale die Glasgow Rangers.']
  ]
];

export const QUESTIONS: MQuestion[] = L.flatMap((rows, li) =>
  rows.map(([q, r, f, tipp, fact], i) => ({ id: `m${li + 1}-${i + 1}`, level: li + 1, q, r, f, tipp, fact }))
);
