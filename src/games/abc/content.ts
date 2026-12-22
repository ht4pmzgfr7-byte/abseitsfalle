// Fußball-ABC – kuratierte Fragenbank. Besitzer: Spiele-Agent "abc".
// Format je Zeile: Buchstabe(* = „enthält“) | Antwort-Art | Schwierigkeit 1–3 | Frage | Antwort | Alternativen (;-getrennt)
// Stand der veränderlichen Fakten: Dezember 2026.

export interface AbcQuestion {
  id: string;
  letter: string;
  /** true = Antwort muss den Buchstaben nur enthalten */
  contains: boolean;
  /** Was gesucht ist: Nachname, Verein, Begriff … */
  hint: string;
  d: 1 | 2 | 3;
  q: string;
  a: string;
  alt: string[];
  /** automatisch aus der Datenbank erzeugt */
  gen?: boolean;
  /** nur bei erzeugten Fragen: der Nachname, auf den sich der Buchstabe bezieht (a ist der volle Name) */
  surname?: string;
}

const RAW = `
A|Nachname|2|Wiener Stürmer, der 2025 Toni Polster als Österreichs Rekordtorschützen ablöste.|Arnautović|Arnautovic
A|Land|2|In diesem Land ist der Klub Qarabağ FK zu Hause.|Aserbaidschan
A|Verein|1|Niederländischer Rekordmeister aus der Hauptstadt.|Ajax Amsterdam|Ajax
A|Nachname|1|Argentinischer Stürmer mit Spitznamen „Kun“, schoss Manchester City 2012 in letzter Sekunde zum Titel.|Agüero|Aguero
A|Begriff|1|Wer beim Abspiel näher zur Torlinie steht als Ball und vorletzter Gegner, steht im …|Abseits
A|Name|1|Brasilianischer Stürmer, der 2004 mit Werder Bremen das Double holte und Torschützenkönig wurde.|Ailton|Aílton
A|Verein|1|Nordlondoner Klub, der 2003/04 ohne Niederlage englischer Meister wurde.|Arsenal|FC Arsenal
A|Nachname|2|Bayern-Libero und Weltmeister von 1990, später Trainer in Leverkusen und Wolfsburg.|Augenthaler
A|Verein|2|Klub aus Bergamo, der 2024 im Finale gegen Leverkusen die Europa League gewann.|Atalanta|Atalanta Bergamo
A|Vorname|1|Vorname des brasilianischen Torwarts, der 2019 mit Liverpool die Champions League gewann.|Alisson
B|Begriff|1|Flanke mit starkem Effet, für die Manfred Kaltz berühmt war.|Bananenflanke
B|Nachname|1|Kapitän der Weltmeister von 1974 und Teamchef der Weltmeister von 1990.|Beckenbauer
B|Verein|1|Lissabonner Klub, der 1961 und 1962 den Europapokal der Landesmeister gewann.|Benfica|Benfica Lissabon
B|Nachname|2|Diesen Nachnamen tragen Weltmeister Jérôme und sein Halbbruder Kevin-Prince.|Boateng
B|Spitzname|1|Gerd Müllers berühmter Spitzname: „… der Nation“.|Bomber
B|Nachname|1|Kapitän bei der Heim-WM 2006, spielte für Leverkusen, Bayern und Chelsea.|Ballack
B|Nachname|2|Argentinischer Torjäger mit dem Spitznamen „Batigol“.|Batistuta
B|Nachname|1|Nach diesem früheren Präsidenten ist das Stadion von Real Madrid benannt.|Bernabéu|Bernabeu
B|Verein|2|Istanbuler Klub mit dem schwarzen Adler als Symbol.|Beşiktaş|Besiktas
C|Verein|3|Chilenischer Rekordmeister aus Santiago.|Colo-Colo|Colo Colo
C|Vorname|1|Vorname des Portugiesen, der die meisten Tore in der Champions League erzielt hat.|Cristiano
C|Verein|1|Schottischer Klub, der 1967 als erster britischer Verein den Landesmeisterpokal gewann.|Celtic|Celtic Glasgow
C|Name|1|Brasilianischer Rechtsverteidiger und Kapitän der Weltmeister von 2002.|Cafu
C|Nachname|2|Kapitän der italienischen Weltmeister 2006 und im selben Jahr Ballon-d'Or-Sieger.|Cannavaro
C|Stadion|1|Stadion des FC Barcelona, katalanisch für „neues Feld“.|Camp Nou|Nou Camp
C|Verein|1|Londoner Klub, der 2012 das „Finale dahoam“ gegen den FC Bayern gewann.|Chelsea|FC Chelsea
C|Begriff|2|Italienisches Abwehrsystem mit Libero, übersetzt „Türriegel“.|Catenaccio
C|Nachname|2|Tschechischer Torwart, der nach einem Schädelbruch mit Helm spielte.|Čech|Cech
D|Nachname|1|Ivorer, der Chelsea 2012 mit Kopfball-Ausgleich und letztem Elfmeter zum Champions-League-Titel führte.|Drogba
D|Nachname|2|Französischer Flügelstürmer, Ex-Dortmunder und Ballon-d'Or-Sieger 2025.|Dembélé|Dembele
D|Begriff|1|Kurzes Zuspiel hin und zurück, um einen Gegner zu überspielen.|Doppelpass
D|Stadt|1|In dieser Stadt steht die „Gelbe Wand“.|Dortmund
D|Name|2|Brasilianischer Innenverteidiger mit Lockenmähne, Triple-Sieger 2013 mit Bayern.|Dante
D|Begriff|1|Englisches Wort für ein Duell zweier Rivalen aus derselben Stadt oder Region.|Derby
D|Name|3|Brasilianischer Torwart, der mit dem AC Mailand 2003 und 2007 die Champions League gewann.|Dida
D|Land|1|Überraschender Europameister 1992, der als Nachrücker ins Turnier kam.|Dänemark|Daenemark
E|Name|1|Die Biene, die als Maskottchen von Borussia Dortmund auftritt.|Emma
E|Nachname|1|Portugiese mit dem Spitznamen „Schwarzer Panther“, Torschützenkönig der WM 1966.|Eusébio|Eusebio
E|Verein|1|Hessischer Klub, der 2022 die Europa League gewann.|Eintracht Frankfurt|Eintracht
E|Begriff|1|Umgangssprachlich für den Strafstoß.|Elfmeter|Elfer
E|Stadion|2|Heimstadion des FC Arsenal seit 2006.|Emirates Stadium|Emirates
E|Nachname|1|Bayern-Kapitän beim Champions-League-Sieg 2001, wurde bei der WM 1994 heimgeschickt.|Effenberg
E|Nachname|2|Kameruner, der mit Barcelona und Inter jeweils das Triple gewann.|Eto'o|Etoo
E|Land|1|Das Mutterland des Fußballs.|England
F|Tier|2|Dieses Tier ziert das Wappen des FC Valencia.|Fledermaus
F|Nachname|1|Franzose, der bei der WM 1958 13 Tore schoss – Rekord für ein einzelnes Turnier.|Fontaine
F|Nachname|2|Portugiese, Weltfußballer 2001, der von Barcelona direkt zu Real Madrid wechselte.|Figo
F|Verein|2|Klub aus Rotterdam, der 1970 den Landesmeisterpokal gewann.|Feyenoord|Feyenoord Rotterdam
F|Begriff|1|Regelwidriges Spiel gegen einen Gegner.|Foul|Foulspiel
F|Nachname|1|Trainer, mit dem Bayern 2020 sechs Titel holte.|Flick
F|Verein|2|Großer Istanbuler Klub von der asiatischen Seite der Stadt.|Fenerbahçe|Fenerbahce
F|Stadt|1|Heimat der SpVgg Greuther, genannt „Kleeblatt“.|Fürth|Fuerth
G|Nachname|1|Er schoss Deutschland im WM-Finale 2014 in der Verlängerung zum Titel.|Götze|Goetze
G|Verein|1|Türkischer Klub, der im Jahr 2000 den UEFA-Pokal gewann.|Galatasaray|Galatasaray Istanbul
G|Begriff|1|Verwarnung des Schiedsrichters – zwei davon ergeben Gelb-Rot.|Gelbe Karte|Gelb
G|Nachname|1|Liverpool-Kapitän beim „Wunder von Istanbul“ 2005.|Gerrard
G|Nachname|1|Trainer, der mit Barcelona 2009 und mit Manchester City 2023 das Triple holte.|Guardiola
G|Nachname|2|Mario …, Torjäger u. a. von Stuttgart, Bayern und Florenz.|Gómez|Gomez
G|Stadt|1|Heimatstadt des FC Schalke 04.|Gelsenkirchen
G|Nachname|3|Ungarischer Torwart, langjährige Nummer eins von RB Leipzig.|Gulácsi|Gulacsi
H|Verein|3|Finnischer Rekordmeister aus der Hauptstadt.|HJK Helsinki|HJK
H|Nachname|1|Norwegischer Torjäger, der 2023 mit Manchester City das Triple gewann.|Haaland
H|Nachname|1|Mats …, Weltmeister 2014 und Wechsler zwischen Dortmund und Bayern.|Hummels
H|Begriff|1|Regelverstoß mit Arm oder Hand.|Handspiel|Hand
H|Nachname|2|Trainer der deutschen Weltmeister von 1954.|Herberger
H|Nachname|2|„Kopfballungeheuer“, das im EM-Finale 1980 beide deutschen Tore erzielte.|Hrubesch
H|Verein|1|Hauptstadtklub, der im Olympiastadion spielt.|Hertha BSC|Hertha
H|Nachname|2|Belgischer Dribbler, der 2019 für rund 100 Millionen Euro von Chelsea zu Real Madrid ging.|Hazard
H|Nachname|1|Trainer, der mit dem FC Bayern 2013 das Triple holte.|Heynckes
I|Begriff|1|Spielfortsetzung, bei der der Ball nicht direkt ins Tor gehen darf.|Indirekter Freistoß|Indirekter Freistoss
I|Verein|1|Mailänder Klub, der 2010 unter Mourinho das Triple gewann.|Inter|Inter Mailand
I|Nachname|2|Spanischer Mittelfeldregisseur, der im WM-Finale 2010 das Siegtor schoss.|Iniesta
I|Nachname|2|Schwede, der u. a. für Ajax, Juventus, Inter, Barcelona, Milan und Paris spielte.|Ibrahimović|Ibrahimovic
I|Nachname|3|Torhüter der deutschen Weltmeister von 1990.|Illgner
I|Nachname|2|Ciro …, Lazio-Torjäger, Europameister 2021 und kurz in Dortmund.|Immobile
I|Land|1|Viermaliger Weltmeister, zuletzt 2006.|Italien
I|Stadt|2|Stadt des FC 04, der 2015 erstmals in die Bundesliga aufstieg.|Ingolstadt
J|Verein|1|Turiner Rekordmeister Italiens.|Juventus|Juventus Turin;Juve
J|Nachname|2|Kahlköpfiger Bayern-Stürmer, Champions-League-Sieger 2001.|Jancker
J|Nachname|3|Bayern-Mittelfeldspieler, Champions-League-Sieger 2001 und WM-Finalist 2002.|Jeremies
J|Land|2|Land, das 2002 gemeinsam mit Südkorea die WM ausrichtete.|Japan
J|Vorname|1|Vorname von Kimmich.|Joshua
J|Name|2|Italienischer Europameister 2021 aus Brasilien, bekannt für Elfmeter mit Hüpfer.|Jorginho
K|Verein|3|Rekordmeister der japanischen J-League.|Kashima Antlers|Kashima
K|Nachname|1|Rekordtorschütze der WM-Geschichte mit 16 Treffern.|Klose
K|Nachname|1|Trainer, der Dortmund 2011 und 2012 und Liverpool 2020 zum Meistertitel führte.|Klopp
K|Nachname|1|Torwart-Titan, 2002 als erster Torhüter bester Spieler einer WM.|Kahn
K|Begriff|1|Torschuss oder Pass mit dem Kopf.|Kopfball
K|Nachname|2|Toni …, beendete nach der Heim-EM 2024 seine Karriere.|Kroos
K|Stadt|1|Stadt des „Effzeh“ mit Geißbock Hennes.|Köln|Koeln
K|Nachname|2|Englands Rekordtorschütze und Ballon-d'Or-Sieger 2026.|Kane
K|Stadt|1|Stadt vom Betzenberg, deren Klub 1998 als Aufsteiger Meister wurde.|Kaiserslautern
L|Nachname|1|Kapitän der deutschen Weltmeister von 2014.|Lahm
L|Nachname|1|Pole, der 2021 mit 41 Toren Gerd Müllers Bundesliga-Rekord brach.|Lewandowski
L|Verein|2|Römischer Klub mit dem Adler im Wappen, Stadtrivale der Roma.|Lazio|Lazio Rom
L|Begriff|2|Freier Mann hinter der Abwehr – Beckenbauers Paraderolle.|Libero
L|Nachname|2|Gary …, Torschützenkönig der WM 1986.|Lineker
L|Vorname|1|Vorname von Messi.|Lionel|Leo
L|Nachname|3|Dribbelkünstler „Litti“, Weltmeister 1990.|Littbarski
L|Stadt|1|Stadt der „Werkself“, die 2024 ungeschlagen Meister wurde.|Leverkusen
L|Nachname|1|Bundestrainer beim WM-Titel 2014.|Löw|Loew
M|Nachname|2|Englischer Dauerläufer mit über 600 Premier-League-Spielen, u. a. für Liverpool und Brighton.|Milner
M|Nachname|1|Lothar …, deutscher Rekordnationalspieler mit 150 Länderspielen.|Matthäus|Matthaeus
M|Nachname|1|„Der Bomber“: Europameister 1972, Weltmeister 1974.|Müller|Mueller
M|Nachname|1|Argentinier mit acht Ballon-d'Or-Trophäen.|Messi
M|Verein|1|Klub aus Old Trafford, unter Alex Ferguson 13-mal englischer Meister.|Manchester United|ManU;Man United
M|Nachname|2|Französischer Weltmeister 2018, wechselte 2024 zu Real Madrid.|Mbappé|Mbappe
M|Nachname|1|Portugiesischer Trainer, „The Special One“.|Mourinho
M|Stadt|1|Hier spielt der FSV 05, die „Nullfünfer“.|Mainz
M|Begriff|2|Abwehrspieler, der einen bestimmten Gegner eng bewacht.|Manndecker|Manndeckung
N|Marke|3|Japanische Firma, die in den 90ern Trikotsponsor der Fiorentina war.|Nintendo
N|Nachname|1|Weltmeister-Torwart von 2014 und langjähriger Bayern-Kapitän.|Neuer
N|Name|1|Brasilianer, der 2017 für 222 Millionen Euro zu Paris Saint-Germain wechselte.|Neymar
N|Verein|2|Englischer Klub, der 1979 und 1980 den Landesmeisterpokal gewann.|Nottingham Forest|Nottingham
N|Stadt|1|Heimat des „Club“, neunmal Deutscher Meister.|Nürnberg|Nuernberg
N|Nachname|1|Bundestrainer bei der Heim-EM 2024.|Nagelsmann
N|Begriff|1|Zeit, die der Schiedsrichter wegen Unterbrechungen anhängt.|Nachspielzeit
N|Land|2|In diesem Land ist der Klub Molde FK zu Hause.|Norwegen
O|Nachname|1|Mesut …, Weltmeister 2014, spielte für Schalke, Bremen, Real und Arsenal.|Özil|Oezil
O|Stadion|1|Heimstadion von Manchester United.|Old Trafford
O|Begriff|2|Englisches Wort für Abseits.|Offside
O|Verein|2|Französischer Klub, der von 2002 bis 2008 siebenmal in Folge Meister wurde.|Olympique Lyon|OL
O|Nachname|2|Kölner Spielmacher und Weltmeister von 1974.|Overath
O|Nachname|2|Engländer, der 2001 den Ballon d'Or gewann.|Owen
O|Stadt|2|Heimat der Kickers, die 1970 den DFB-Pokal gewannen.|Offenbach
O|Stadion|1|Heimspielstätte von Hertha BSC und Ort des DFB-Pokalfinales.|Olympiastadion
P|Name|1|Brasilianer, dreimaliger Weltmeister: 1958, 1962 und 1970.|Pelé|Pele
P|Nachname|1|„Poldi“, Weltmeister 2014.|Podolski
P|Verein|1|Pariser Klub, der 2025 und 2026 die Champions League gewann.|Paris Saint-Germain|PSG;Paris
P|Begriff|1|Senkrechte Torstange.|Pfosten
P|Nachname|2|Italienischer Spielmacher, der bei der EM 2012 gegen England einen Elfmeter lupfte.|Pirlo
P|Nachname|2|Tschechoslowake, der im EM-Finale 1976 den gelupften Elfmeter erfand.|Panenka
P|Nachname|1|Nach diesem Ungarn ist der FIFA-Preis für das schönste Tor des Jahres benannt.|Puskás|Puskas
P|Verein|1|Portugiesischer Klub, der 2004 unter Mourinho die Champions League gewann.|Porto|FC Porto
Q*|Verein|3|Englischer Klub, gegen den Agüero 2012 das Meistertor schoss (Kürzel genügt).|QPR|Queens Park Rangers
Q*|Nachname|2|Portugiesischer Flügelspieler, berühmt für Pässe mit dem Außenrist („Trivela“).|Quaresma
Q*|Name|2|Brasilianischer Innenverteidiger und langjähriger Kapitän von Paris Saint-Germain.|Marquinhos
Q*|Nachname|3|Trainer Frankreichs beim WM-Titel 1998.|Jacquet
Q*|Name|2|Spanischer Trainer, mit dem Paris Saint-Germain 2025 erstmals die Champions League gewann.|Luis Enrique|Enrique
Q*|Nachname|3|Spanischer Rechtsverteidiger, gewann mit Real Madrid fünfmal die Champions League.|Vázquez|Vazquez;Lucas Vázquez
Q*|Nachname|3|Portugiesischer Trainer, der den Iran bei drei Weltmeisterschaften betreute.|Queiroz
R|Name|1|Brasilianischer Weltmeister, genannt „Il Fenomeno“, schoss 15 WM-Tore.|Ronaldo
R|Verein|1|Spanischer Rekordsieger der Champions League.|Real Madrid|Real
R|Nachname|2|Bayerns französischer Flügelstürmer, Partner von Robben im Duo „Robbery“.|Ribéry|Ribery
R|Nachname|1|Arjen …, Siegtorschütze im Champions-League-Finale 2013.|Robben
R|Begriff|1|Karte für den Platzverweis.|Rote Karte|Rot
R|Nachname|2|Marco …, Dortmunder Publikumsliebling, verpasste die WM 2014 verletzt.|Reus
R|Nachname|2|Ballon-d'Or-Sieger 1980 und 1981, später Vorstandschef des FC Bayern.|Rummenigge
R|Verein|2|Grün-weißer Rekordmeister Österreichs aus Hütteldorf.|Rapid Wien|Rapid
R|Stadt|2|Hafenstadt des FC Hansa.|Rostock
S|Nachname|1|Bastian …, genannt „Schweini“, Weltmeister 2014.|Schweinsteiger
S|Verein|1|Gelsenkirchener Klub in Königsblau.|Schalke 04|Schalke;FC Schalke 04
S|Nachname|2|Mehmet …, Bayern-Techniker und späterer TV-Experte.|Scholl
S|Nachname|1|Uwe …, Hamburger Torjäger und Ehrenspielführer des DFB.|Seeler
S|Begriff|1|Der Unparteiische auf dem Platz.|Schiedsrichter|Schiri
S|Nachname|2|Leroy …, Flügelspieler von Schalke, Manchester City und Bayern.|Sané|Sane
S|Nachname|2|Mohamed …, ägyptischer Torjäger des FC Liverpool.|Salah
S|Stadion|1|Stadion, das sich der AC Mailand und Inter teilen.|San Siro|Stadio San Siro
S|Verein|2|Lissabonner Klub in Grün-Weiß, bei dem Cristiano Ronaldo groß wurde.|Sporting Lissabon|Sporting;Sporting CP
S|Nachname|2|Deutscher Torwart, der im WM-Halbfinale 1982 Battiston umrannte.|Schumacher
T|Nachname|1|Deutscher Torwart, der 2014 von Gladbach zum FC Barcelona wechselte (ganzer Nachname).|ter Stegen|Ter Stegen
T|Nachname|2|Francesco …, ewige Ikone der AS Roma.|Totti
T|Begriff|1|Der Spieler zwischen den Pfosten.|Torwart|Torhüter;Tormann
T|Nachname|2|Torhüter der Weltmeister 1954, im Radio zum „Fußballgott“ erklärt.|Turek
T|Verein|2|Türkischer Klub von der Schwarzmeerküste in Bordeaux und Blau.|Trabzonspor
T|Nachname|1|Trainer, mit dem Chelsea 2021 die Champions League gewann.|Tuchel
T|Nachname|3|Olaf …, Schalker „Eurofighter“ von 1997 und Weltmeister 1990.|Thon
T|Begriff|1|Spielhemd mit Nummer und Sponsor.|Trikot
U|Verein|1|Köpenicker Klub, der An der Alten Försterei spielt.|Union Berlin|Union;1. FC Union
U|Land|1|Erster Weltmeister der Geschichte (1930).|Uruguay
U|Begriff|1|Trick, bei dem das Bein über den Ball geführt wird, ohne ihn zu berühren.|Übersteiger|Uebersteiger
U|Marke|2|Englischer Ausrüster, der 1966 die Trikots der Weltmeister aus England herstellte.|Umbro
U|Nachname|2|Französischer Innenverteidiger, kam 2021 von RB Leipzig zum FC Bayern.|Upamecano
U|Marke|3|Deutsche Marke aus Balingen, bekannt für Torwarthandschuhe.|Uhlsport
U|Begriff|1|Spielausgang ohne Sieger.|Unentschieden
V|Nachname|1|Rudi …, Weltmeister 1990 und Teamchef bei der WM 2002.|Völler|Voeller
V|Verein|1|Schwäbischer Klub mit dem roten Brustring.|VfB Stuttgart|VfB
V|Nachname|2|Chilenischer Mittelfeld-„Krieger“, spielte für Leverkusen, Juventus, Bayern und Barcelona.|Vidal
V|Nachname|1|Berti …, Bundestrainer beim EM-Titel 1996.|Vogts
V|Nachname|2|Niederländischer Spielmacher und HSV-Publikumsliebling (ganzer Nachname).|van der Vaart|Van der Vaart
V|Begriff|1|Zweimal 15 Minuten nach einem Remis im K.-o.-Spiel.|Verlängerung|Verlaengerung
V|Vorname|1|Vorname des Real-Stürmers mit dem Zusatz „Júnior“, FIFA-Weltfußballer 2024.|Vinícius|Vinicius
V|Stadt|2|Spanische Stadt, deren Klub im Mestalla spielt.|Valencia
V|Verein|2|Spanischer Klub mit dem Spitznamen „Gelbes U-Boot“.|Villarreal|FC Villarreal
W|Verein|1|Bremer Klub in Grün-Weiß.|Werder Bremen|Werder
W|Stadion|1|Englands Nationalstadion in London.|Wembley
W|Begriff|1|So heißt das umstrittene Tor von Geoff Hurst im WM-Finale 1966.|Wembley-Tor|Wembleytor
W|Stadt|1|VW-Stadt, deren Klub 2009 Meister wurde.|Wolfsburg
W|Nachname|1|Florian …, wechselte 2025 für eine Rekordsumme von Leverkusen nach Liverpool.|Wirtz
W|Nachname|2|Fritz …, Kapitän der Weltmeister von 1954.|Walter
W|Nachname|3|Dortmunder Torwart, Weltmeister 2014 ohne WM-Einsatz.|Weidenfeller
X*|Verein|3|Französischer Klub aus Burgund, gegründet 1905, Meister 1996.|AJ Auxerre|Auxerre
X*|Vorname|1|Vorname des Trainers, mit dem Leverkusen 2024 ungeschlagen Meister wurde.|Xabi
X*|Vorname|2|Vorname der Barça-Legende Hernández, Weltmeister 2010.|Xavi
X*|Nachname|1|Schweizer Mittelfeldchef, Ex-Gladbacher, 2024 Meister mit Leverkusen.|Xhaka
X*|Begriff|2|Englisches Wort für den Strafraum.|Box
X*|Land|2|Kleines Land, in dem der Klub F91 Düdelingen spielt.|Luxemburg
X*|Vorname|2|Vorname des Schweizer Dribblers Shaqiri.|Xherdan
X*|Land|1|Gastgeber der WM 1970 und 1986, Mit-Gastgeber 2026.|Mexiko
Y*|Marke|3|Japanischer Reifenhersteller, früher Brustsponsor des FC Chelsea.|Yokohama|Yokohama Tyres
Y*|Nachname|1|Barcelonas Flügel-Wunderkind, Europameister 2024 und Weltmeister 2026.|Yamal|Lamine Yamal
Y*|Vorname|2|Vorname des ivorischen Mittelfeldspielers Touré von Manchester City.|Yaya
Y*|Vorname|1|Vorname von Mbappé.|Kylian
Y*|Land|2|Südamerikanisches Land, dessen Torwart Chilavert Freistöße verwandelte.|Paraguay
Y*|Verein|2|Berner Klub, dessen Name aus zwei englischen Wörtern besteht.|Young Boys|YB;BSC Young Boys
Y*|Nachname|1|Arsenals Rekordtorschütze, französischer Weltmeister 1998.|Henry
Z|Verein|2|Russischer Klub aus St. Petersburg, für den Hulk spielte.|Zenit|Zenit St. Petersburg
Z|Nachname|1|Französischer Weltmeister 1998, Kopfstoß im WM-Finale 2006.|Zidane
Z|Nachname|2|Kleiner italienischer Techniker, Chelsea-Legende um das Jahr 2000.|Zola
Z|Nachname|3|Bayern-Stürmer aus Thüringen, Champions-League-Sieger 2001.|Zickler
Z|Name|2|Brasilianischer Spielmacher, der „weiße Pelé“, später in Japan bei Kashima.|Zico
Z|Begriff|1|Direktes Duell zweier Spieler um den Ball.|Zweikampf
Z|Stadt|2|Stadt der Grasshoppers und des FCZ.|Zürich|Zuerich
Z|Nachname|3|Hannoveraner Torwart, Weltmeister 2014 ohne WM-Einsatz.|Zieler
`;

function parse(): AbcQuestion[] {
  const out: AbcQuestion[] = [];
  const count: Record<string, number> = {};
  for (const line of RAW.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    const [l, hint, d, q, a, alt] = t.split('|');
    const contains = l.endsWith('*');
    const letter = l.replace('*', '');
    count[letter] = (count[letter] ?? 0) + 1;
    out.push({
      id: `${letter}${count[letter]}`,
      letter,
      contains,
      hint,
      d: Number(d) as 1 | 2 | 3,
      q,
      a,
      alt: alt ? alt.split(';') : []
    });
  }
  return out;
}

export const QUESTIONS: AbcQuestion[] = parse();

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
/** Buchstaben, bei denen „enthält“ gilt */
export const CONTAINS_LETTERS = new Set(['Q', 'X', 'Y']);
