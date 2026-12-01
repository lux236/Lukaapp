// Car guides: fuse boxes (and later bulbs) for LL's cars, from the owner's manual (Slovenian edition)
// matched to LL's own photos. Opel Astra H GTC, manual "Pomagaj si sam" pages 262-267.
//
// Each fuse: [number, English, Slovenian (as in the manual), amps from the manual]. "" = no circuit (–).
// car: what is actually plugged into that slot in LL's car (read from the photo). 0 = empty slot.
// at: where the slot is on the photo, in % of the photo's width / height. No "at" = not visible in the photo.

// The manual has two engine bay layouts (A and B). The boot box decides which one applies (p.264);
// LL's boot box is version B, but the fuses in the engine bay match A in 28 of 36 slots and B in 26.
// LL pulled fuse 13 and the ceiling light still worked (in A it powers the ceiling light), so the layout is B.
export const ENGINE_LAYOUT = "B"; // null | "A" | "B" — confirmed 2026-12-01: front fog lights dead without fuse 13 (B: 13 = front fog lights)

const ENGINE_A = {
  1: ["ABS", "ABS", "20"], 2: ["ABS", "ABS", "30"],
  3: ["Interior fan, electronic climate control", "ventilator elektronske klimatske naprave v potniškem prostoru", "30"],
  4: ["Interior fan, heating, air con", "ventilator v potniškem prostoru, ogrevanje, klimatska naprava", "30"],
  5: ["Radiator fan 1", "ventilator hladilnika 1", "30 / 40"], 6: ["Radiator fan 2", "ventilator hladilnika 2", "20 / 30 / 40"],
  7: ["Central locking", "centralno zaklepanje", "20"], 8: ["Windscreen washer, tailgate", "sistem pranja vetrobranskega stekla, vrata prtljažnika", "10"],
  9: ["Heated rear window, heated door mirrors", "ogrevanje zadnjega stekla, ogrevanje zunanjih ogledal", "30"],
  10: ["Diagnostic socket", "diagnostični priključek", "7.5"], 11: ["Instruments", "instrumenti", "7.5"],
  12: ["Phone, digital radio, Twin Audio, info display", "mobilni telefon, digitalni radio, Twin Audio, informacijski prikazovalnik", "7.5"],
  13: ["Ceiling light", "stropna luč", "5"], 14: ["Windscreen wipers", "brisalci vetrobranskega stekla", "30"], 15: ["Windscreen wipers", "brisalci vetrobranskega stekla", "30"],
  16: ["Horn, ABS, brake light switch, air con", "hupa, ABS, stikalo zavornih luči, klimatska naprava", "5"],
  17: ["Diesel fuel filter or air con", "filter dizelskega goriva ali klimatska naprava", "25 / 20"],
  18: ["Starter", "zaganjač", "25"], 19: ["Gearbox electronics", "elektronika menjalnika", "30"], 20: ["Horn", "hupa", "15"],
  21: ["Engine electronics", "elektronika motorja", "20"], 22: ["Engine electronics", "elektronika motorja", "7.5"],
  23: ["Headlight height adjustment", "nastavitev višine svetlobnega snopa žarometov", "5"], 24: ["Fuel pump", "črpalka goriva", "15"],
  25: ["Reversing lights", "vzvratne luči", "5"], 26: ["Engine electronics", "elektronika motorja", "10"],
  27: ["Heating, air con, air quality sensor", "ogrevanje, klimatska naprava, senzor kakovosti zraka", "7.5"], 28: ["", "", ""],
  29: ["Power steering", "servo volan", "5"], 30: ["Engine electronics", "elektronika motorja", "10"], 31: ["Rear wiper", "brisalec zadnjega stekla", "15"],
  32: ["Brake light switch", "stikalo zavornih luči", "5"],
  33: ["Headlight height, light switch, clutch switch, instruments, driver door module", "nastavitev višine snopa žarometov, stikalo luči, stikalo sklopke, instrumentna plošča, modul voznikovih vrat", "5"],
  34: ["Steering column module", "elektronski modul stebra volana", "7.5"], 35: ["Radio / infotainment", "Infotainment sistem", "20"],
  36: ["Cigarette lighter, front power socket", "vžigalnik, sprednja električna vtičnica", "15"],
};
const ENGINE_B = {
  1: ["ABS", "ABS", "20"], 2: ["ABS", "ABS", "30"],
  3: ["Interior fan, automatic air con", "ventilator v potniškem prostoru, avtomatska klimatska naprava", "30"],
  4: ["Interior fan, heating, air con", "ventilator v potniškem prostoru, ogrevanje, klimatska naprava", "30"],
  5: ["Radiator fan 1", "ventilator hladilnika 1", "30 / 40"], 6: ["Radiator fan 2", "ventilator hladilnika 2", "20 / 30 / 40"],
  7: ["Windscreen washer", "sistem pranja vetrobranskega stekla", "10"], 8: ["Horn", "hupa", "15"], 9: ["Headlight washers", "sistem pranja žarometov", "25"],
  10: ["", "", ""], 11: ["", "", ""], 12: ["", "", ""],
  13: ["Front fog lights", "prednje meglenke", "15"], 14: ["Windscreen wipers", "brisalci vetrobranskega stekla", "30"], 15: ["Windscreen wipers", "brisalci vetrobranskega stekla", "30"],
  16: ["Control units, Open&Start, ABS, brake light switch, sunroof", "elektronske kontrolne enote, sistem Open&Start, ABS, stikalo zavornih luči, pomična streha", "5"],
  17: ["Diesel fuel filter heating", "ogrevanje filtra dizelskega goriva", "25"], 18: ["Starter", "zaganjač", "25"], 19: ["Gearbox electronics", "elektronika menjalnika", "30"],
  20: ["Air con", "klimatska naprava", "10"], 21: ["Engine electronics", "elektronika motorja", "20"], 22: ["Engine electronics", "elektronika motorja", "7.5"],
  23: ["Adaptive headlights, headlight height", "adaptivni žarometi, regulacija višine svetlobnega snopa žarometov", "10"],
  24: ["Fuel pump", "črpalka goriva", "15"], 25: ["Gearbox electronics", "elektronika menjalnika", "15"], 26: ["Engine electronics", "elektronika motorja", "10"],
  27: ["Power steering", "servo volan", "5"], 28: ["Gearbox electronics", "elektronika menjalnika", "5"], 29: ["Gearbox electronics", "elektronika menjalnika", "7.5"],
  30: ["Engine electronics", "elektronika motorja", "10"], 31: ["Adaptive headlights, headlight height", "adaptivni žarometi, regulacija višine svetlobnega snopa žarometov", "10"],
  32: ["Brakes, air con, clutch switch", "zavorni sistem, klimatska naprava, stikalo sklopke", "5"],
  33: ["Adaptive headlights, headlight height, light switch", "adaptivni žarometi, višinska nastavitev svetlobnega snopa žarometov, stikalo luči", "5"],
  34: ["Steering column module", "elektronski modul stebra volana", "7.5"], 35: ["Radio / infotainment", "Infotainment sistem", "20"],
  36: ["Phone, digital radio, Twin Audio, info display", "mobilni telefon, digitalni radio, Twin Audio, informacijski prikazovalnik", "7.5"],
};
const ENGINE_CAR = { 1: 20, 2: 30, 3: 30, 4: 30, 5: 40, 6: 40, 7: 20, 8: 15, 9: 30, 10: 7.5, 11: 0, 12: 7.5, 13: 15, 14: 30, 15: 30, 16: 5, 17: 20, 18: 25, 19: 30, 20: 10, 21: 20,
  22: 7.5, 23: 10, 24: 15, 25: 10, 26: 10, 27: 7.5, 28: 5, 29: 5, 30: 10, 31: 15, 32: 5, 33: 5, 34: 7.5, 35: 20, 36: 7.5 };
const ENGINE_AT = { 1: [12, 29], 2: [12, 24], 3: [12, 17.5], 4: [31, 7], 5: [52, 92], 6: [51, 80], 7: [47, 67], 8: [55, 67], 9: [50, 59],
  10: [49, 52.5], 11: [49, 48.7], 12: [49, 45], 13: [49, 41.3], 14: [49, 37.2], 15: [49, 33.4], 16: [49, 29.5], 17: [65, 6], 18: [86, 86], 19: [86, 75], 20: [82, 58], 21: [86, 46],
  34: [85, 16], 35: [85, 12.2], 36: [85, 8.5] };
[27, 26, 25, 24, 23, 22].forEach((n, i) => (ENGINE_AT[n] = [81.5, [19.6, 23.4, 27.2, 31, 34.9, 38.7][i]]));
[33, 32, 31, 30, 29, 28].forEach((n, i) => (ENGINE_AT[n] = [89.5, [19.6, 23.4, 27.2, 31, 34.9, 38.7][i]]));

// Boot box, version B (p.262-263). LL's boot box is the big module with slots 01-44, not version A's 6-fuse holder.
const BOOT = {
  1: ["Front electric windows", "elektronsko pomična stekla spredaj", "25"], 2: ["", "", ""], 3: ["Instruments", "instrumenti", "7.5"],
  4: ["Heating, air con, electronic climate control", "ogrevanje, klimatska naprava, elektronska klimatska naprava", "5"], 5: ["Airbags", "varnostne blazine", "7.5"],
  6: ["", "", ""], 7: ["", "", ""], 8: ["", "", ""], 9: ["", "", ""], 10: ["", "", ""],
  11: ["Heated rear window", "ogrevano zadnje steklo", "25"], 12: ["Rear wiper", "brisalec zadnjega stekla", "15"], 13: ["Parking sensors (Park-pilot)", "parkirni pomočnik (Park-pilot)", "5"],
  14: ["Heating, air con", "ogrevanje, klimatska naprava", "7.5"], 15: ["", "", ""],
  16: ["Passenger seat sensor, Open&Start (keyless entry / start)", "zaznavanje zasedenosti sovoznikovega sedeža, sistem Open&Start (pasivni vstop / pasivni zagon)", "5"],
  17: ["Rain sensor, air quality sensor, tyre pressure monitor, inside mirror", "senzor za dež, senzor kakovosti zraka, sistem za nadzor tlaka v pnevmatikah, notranje ogledalo", "5"],
  18: ["Instruments, switches", "instrumenti, stikala", "5"], 19: ["", "", ""], 20: ["CDC", "CDC", "10"],
  21: ["Heated door mirrors (not with alarm)", "ogrevana zunanja ogledala (ne velja, če je vgrajena alarmna naprava)", "7.5"], 22: ["Sunroof", "sončna streha", "20"],
  23: ["Rear electric windows", "elektronsko pomična zadnja stekla", "25"], 24: ["Diagnostic socket", "diagnostični priključek", "7.5"], 25: ["", "", ""],
  26: ["Folding door mirrors", "elektronsko preklopna zunanja ogledala", "7.5"], 27: ["Ultrasonic sensor, alarm", "ultrazvočni senzor, alarmna naprava", "5"], 28: ["", "", ""],
  29: ["Cigarette lighter, front power socket", "vžigalnik, sprednja električna vtičnica", "15"], 30: ["Rear power socket", "zadnja električna vtičnica", "15"],
  31: ["", "", ""], 32: ["", "", ""], 33: ["Open&Start", "sistem Open&Start", "15"], 34: ["Sunroof, folding roof (TwinTop)", "sončna streha, pomična streha (TwinTop)", "25"],
  35: ["Rear power socket", "zadnja električna vtičnica", "15"], 36: ["Towbar", "oprema za vleko", "20"], 37: ["Ceiling light", "stropna luč", "5"],
  38: ["Central locking", "centralno zaklepanje, klema 30 (stalna napetost)", "25"], 39: ["Left seat heating", "ogrevanje levega sedeža", "15"],
  40: ["Right seat heating", "ogrevanje desnega sedeža", "15"], 41: ["", "", ""], 42: ["", "", ""], 43: ["", "", ""], 44: ["", "", ""],
};
const BOOT_CAR = { 1: 25, 2: 0, 3: 7.5, 4: 5, 5: 7.5, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 25, 12: 15, 13: 0, 14: 7.5, 15: 0, 16: 0, 17: 5, 18: 5, 19: 0, 20: 0, 21: 7.5, 22: 0,
  24: 7.5, 25: 0, 26: 0, 27: 0, 28: 0, 29: 15, 30: 15, 31: 0, 32: 0, 33: 0, 34: 0, 35: 0, 36: 0, 37: 5, 38: 25 };
// positions measured on the full boot photo, converted to the cropped app photo (x 15-90 %, y 14-68 %)
const BOOT_RAW = { 1: [21.5, 41.2], 2: [26.8, 40.1], 3: [30.6, 40.1], 4: [32.9, 40.1], 5: [35.1, 40.1], 6: [37.4, 40.1], 7: [39.5, 40.1], 8: [44.4, 39], 9: [48.6, 38.4], 10: [52.1, 38.1],
  11: [63.1, 36.4], 24: [28, 61.2], 25: [30.4, 61.2], 26: [32.6, 61.2], 27: [34.7, 61.2], 28: [36.9, 61.2], 29: [39, 60.3], 30: [41.1, 59.8], 31: [44.8, 58.5], 32: [51.5, 58],
  33: [55.5, 57.6], 34: [57.6, 57.6], 35: [59.6, 57.6], 36: [61.6, 57.6], 37: [63.8, 56.2], 38: [65.8, 56] };
[66.8, 68.8, 70.8, 72.8, 74.7, 76.6, 78.6, 80.5, 82.4, 84.5, 86.4].forEach((x, i) => (BOOT_RAW[12 + i] = [x, 35.9]));
const BOOT_AT = Object.fromEntries(Object.entries(BOOT_RAW).map(([n, [x, y]]) => [n, [((x - 15) / 75) * 100, ((y - 14) / 54) * 100]]));

const build = (n, a, b, car, at) => ({ n: +n, a, b, car: car[n], at: at[n] });
// Maintenance jobs per part. guide: { tools: [...], steps: [{ text, photo? }] } — filled in from LL's own photos and notes.
// yearly: logging it adds a calendar event 1 year later (LL's default reminders).
const JOBS = [
  { id: "oil", part: "engine", en: "Oil change", sl: "Menjava olja", yearly: true, guide: null },
  { id: "brakepads", part: "tires", en: "Change brake pads", sl: "Menjava zavornih ploščic", guide: null },
  { id: "tires", part: "tires", en: "Summer / winter tires", sl: "Menjava letnih / zimskih gum", guide: null },
  { id: "bulb", part: "lights", en: "Change a bulb", sl: "Menjava žarnice", guide: null },
];

// Under the hood: LL's engine bay photo (taken from the front, so photo-left = car's right side).
// Only parts that are clearly recognisable on the photo are numbered.
const HOOD = {
  photo: "img/astra/engine-bay.jpg", ratio: 1000 / 750,
  parts: [
    { n: 1, at: [43, 51], en: "Engine (Ecotec petrol)", sl: "Motor (Ecotec, bencin)" },
    { n: 2, at: [49, 45], en: "Oil filler cap", sl: "Pokrov za dolivanje olja", tip: "Add engine oil here. Check the level with the dipstick (3) first.", tipSl: "Tu doliješ motorno olje. Prej preveri nivo z merilno palico (3)." },
    { n: 3, at: [29.5, 67], en: "Oil dipstick", sl: "Merilna palica za olje", tip: "Check with the engine off, the car level, and a few minutes after driving. The level should be between the two marks.", tipSl: "Preverjaj z ugasnjenim motorjem, na ravnem, nekaj minut po vožnji. Nivo mora biti med oznakama." },
    { n: 4, at: [10, 52], en: "Air filter box", sl: "Ohišje zračnega filtra" },
    { n: 5, at: [27, 32], en: "Air intake hose", sl: "Sesalna cev za zrak" },
    { n: 6, at: [63, 29], en: "Brake fluid reservoir", sl: "Posoda za zavorno tekočino", tip: "The level should be between MIN and MAX.", tipSl: "Nivo mora biti med MIN in MAX." },
    { n: 7, at: [73, 33], en: "Coolant expansion tank", sl: "Izravnalna posoda hladilne tekočine", tip: "Only open when the engine is cold. Level between MIN and MAX.", tipSl: "Odpiraj samo, ko je motor hladen. Nivo med MIN in MAX." },
    { n: 8, at: [73, 51], en: "Battery (12 V, 60 Ah, 540 A)", sl: "Akumulator (12 V, 60 Ah, 540 A)", tip: "Values from the label on your battery.", tipSl: "Podatki z nalepke na tvojem akumulatorju." },
    { n: 9, at: [89, 47], en: "Fuse box", sl: "Škatla varovalk", fuses: true },
    { n: 10, at: [42, 70], en: "Exhaust manifold heat shield (hot!)", sl: "Toplotni ščit izpušnega kolektorja (vroče!)" },
    { n: 11, at: [73, 95], en: "Windscreen washer fluid", sl: "Tekočina za pranje stekel" },
  ],
};

// Hyundai i20 (2nd gen, 1.4 G4LC): numbers follow the owner's manual p. 7-4, pinned on LL's photo.
// The automatic gearbox dipstick (10 in the manual) is left out: only some models have it.
const HOOD_I20 = {
  photo: "img/i20/engine-bay.jpg", ratio: 1000 / 750,
  parts: [
    { n: 1, at: [40, 78], en: "Engine coolant reservoir", sl: "Rezervoar hladilne tekočine motorja", tip: "Hidden under the front panel on your photo; the spot is from the manual's drawing. Check the level only when the engine is cold.", tipSl: "Na tvoji fotografiji je skrit pod sprednjo ploščo; mesto je po risbi iz priročnika. Nivo preverjaj samo pri hladnem motorju." },
    { n: 2, at: [62, 72], en: "Radiator cap", sl: "Pokrovček hladilnika", tip: "Never open it while the engine is hot.", tipSl: "Nikoli ga ne odpiraj, ko je motor vroč." },
    { n: 3, at: [63.5, 31], en: "Brake / clutch fluid reservoir", sl: "Rezervoar tekočine za zavore in sklopko" },
    { n: 4, at: [79, 60], en: "Air filter", sl: "Zračni filter" },
    { n: 5, at: [30, 64], en: "Engine oil dipstick (orange)", sl: "Merilna palica motornega olja (oranžna)", tip: "Check with the engine off and the car level: the oil should be between the two marks.", tipSl: "Preveri pri ugasnjenem motorju na ravnem: olje mora biti med oznakama." },
    { n: 6, at: [25, 46], en: "Engine oil filler cap", sl: "Pokrovček nalivnega grla motornega olja", tip: "Add engine oil here. Check the level with the dipstick (5) first.", tipSl: "Tu doliješ motorno olje. Prej preveri nivo z merilno palico (5)." },
    { n: 7, at: [8, 59], en: "Windscreen washer fluid (blue cap)", sl: "Tekočina za pranje vetrobranskega stekla (moder pokrovček)" },
    { n: 8, at: [91, 45], en: "Fuse box", sl: "Škatla z varovalkami", fuses: true },
    { n: 9, at: [75, 46], en: "Battery 12 V 45 Ah", sl: "Akumulator 12 V 45 Ah" },
  ],
};

// i20 bulbs from the owner's manual p. 8-3. The manual lists two versions (Type A / Type B) without saying which car has which.
const I20_BULBS = [
  ["Headlight high/low: H4 60/55 W (A) or HB3 60 W (B)", "Dolge/kratke luči: H4 60/55 W (A) ali HB3 60 W (B)"],
  ["Front position light: W5W (A) or LED (B)", "Sprednja pozicijska luč: W5W (A) ali LED (B)"],
  ["Front turn signal: PY21W", "Sprednji smernik: PY21W"],
  ["Cornering light: H7 55 W (B only)", "Luč za osvetlitev ovinkov: H7 55 W (samo B)"],
  ["Daytime running light: P21W (A) or LED (B)", "Dnevna luč: P21W (A) ali LED (B)"],
  ["Front fog light: H8 35 W", "Sprednja meglenka: H8 35 W"],
  ["Rear tail/brake light: P21/5W (A) or LED (B)", "Zadnja pozicijska/zavorna luč: P21/5W (A) ali LED (B)"],
  ["Rear turn signal: PY21W", "Zadnji smernik: PY21W"],
  ["Rear fog light: PR21W", "Zadnja meglenka: PR21W"],
  ["Reversing light: P21W", "Vzvratna luč: P21W"],
  ["Number plate light: W5W", "Luč registrske tablice: W5W"],
  ["Third brake light: W5W", "Tretja zavorna luč: W5W"],
  ["Interior map and room lights: festoon 8 W; boot light: festoon 10 W", "Notranje luči: festoon 8 W; luč prtljažnika: festoon 10 W"],
  ["The manual has two versions (A and B) and doesn't say which is yours. Check the code printed on the old bulb before you buy.", "Priročnik ima dve različici (A in B) in ne pove, katera je tvoja. Pred nakupom preveri oznako na stari žarnici."],
];
const JOBS_I20 = JOBS.map((j) => j.id !== "bulb" ? j : { ...j,
  guide: { tools: [], steps: I20_BULBS.map(([en]) => ({ text: en })) },
  guideSl: { tools: [], steps: I20_BULBS.map(([, sl]) => ({ text: sl })) } });

// i20 fuses from the owner's manual p. 7-56 to 7-63, by the name printed on the fuse box label (no photos yet).
// Turbo, DCT and diesel-only fuses are left out (LL's car: 1.4 petrol G4LC). [name, amps, en, sl]
const I20_INSIDE = [
  ["RR HTD", "30", "Rear window heater", "Gretje zadnjega stekla"],
  ["S/HEATER", "20", "Seat heaters", "Gretje sedežev"],
  ["SAFETY P/WDW", "25", "Driver's power window (anti-pinch)", "Električni pomik voznikovega stekla (zaščita pred priprtjem)"],
  ["T/SIG", "15", "Turn signals (BCM)", "Smerniki (BCM)"],
  ["MODULE 6", "10", "Diagnostic socket", "Diagnostična vtičnica"],
  ["P/WDW RH", "25", "Power windows (window switches)", "Električni pomik stekel (stikala)"],
  ["P/WDW LH", "25", "Power windows (window switches)", "Električni pomik stekel (stikala)"],
  ["SUNROOF", "20", "Sunroof motor", "Motor strešnega okna"],
  ["PDM 2", "10", "Smart key, start/stop button", "Pametni ključ, gumb za vžig"],
  ["POWER OUTLET RH", "20", "Power socket, right", "Električna vtičnica, desno"],
  ["DR LOCK", "20", "Door and tailgate locks", "Zaklepanje vrat in prtljažnika"],
  ["BRAKE SWITCH", "10", "Brake light switch, smart key", "Stikalo zavornih luči, pametni ključ"],
  ["TCU", "15", "Automatic gearbox sensors and switches", "Senzorji in stikala samodejnega menjalnika"],
  ["START", "10", "Starting (clutch switch, start relay, engine computer)", "Zagon (stikalo sklopke, zagonski rele, računalnik motorja)"],
  ["PDM 1", "25", "Smart key module", "Modul pametnega ključa"],
  ["HTD MIRR", "10", "Heated mirrors, engine computer, A/C", "Ogrevana ogledala, računalnik motorja, klima"],
  ["MODULE 2", "10", "Parking sensors, tyre pressure, camera, console switches", "Parkirni senzorji, tlak v gumah, kamera, stikala na konzoli"],
  ["SENSOR", "10", "Oil level sensor", "Senzor nivoja olja"],
  ["WASHER", "15", "Wiper/washer switch", "Stikalo brisalcev/pranja"],
  ["BLOWER", "10", "A/C control (auto A/C)", "Upravljanje klime (avtomatska klima)"],
  ["MEMORY", "10", "Clock, hazard switch, door lock switch, A/C, instrument cluster", "Ura, stikalo vseh smernikov, stikalo zaklepanja, klima, armatura"],
  ["INTERIOR LAMP", "10", "Interior lights (ceiling, map, vanity, boot, glove box)", "Notranje luči (strop, branje, ogledalce, prtljažnik, predal)"],
  ["MODULE 3", "10", "Radio, A/C control, centre switches, seat heaters", "Radio, upravljanje klime, sredinska stikala, gretje sedežev"],
  ["ECU", "10", "Engine computer, smart key", "Računalnik motorja, pametni ključ"],
  ["A/CON", "10", "A/C control, blower relay", "Upravljanje klime, rele ventilatorja"],
  ["WIPER RR", "15", "Rear wiper", "Zadnji brisalec"],
  ["MULTIMEDIA", "20", "Radio", "Radio"],
  ["MODULE 1", "10", "BCM, sport mode switch, brake light switch", "BCM, stikalo športnega načina, stikalo zavornih luči"],
  ["ABS", "10", "ABS / ESP module", "Modul ABS / ESP"],
  ["MODULE 5", "10", "Seat heaters, auto-dimming mirror, headlight levelling", "Gretje sedežev, samozatemnilno ogledalo, nastavitev višine žarometov"],
  ["MDPS", "10", "Power steering unit", "Enota servo volana"],
  ["A/BAG", "10", "Airbag module", "Modul zračnih blazin"],
  ["MODULE 4", "10", "BCM, smart key", "BCM, pametni ključ"],
  ["HTD STRG", "15", "Heated steering wheel", "Gretje volana"],
  ["POWER OUTLET LH", "20", "Power socket, left", "Električna vtičnica, levo"],
  ["ACC", "10", "Mirror switch, radio, clock, power socket relay", "Stikalo ogledal, radio, ura, rele vtičnice"],
  ["A/BAG IND", "10", "Airbag warning light", "Opozorilna lučka zračnih blazin"],
  ["CLUSTER", "10", "Instrument cluster", "Armatura (merilniki)"],
];
const I20_ENGINE = [
  ["MDPS", "80", "Power steering (main fuse)", "Servo volan (glavna varovalka)"],
  ["ALT", "125 / 150", "Alternator (main fuse)", "Alternator (glavna varovalka)"],
  ["ECU4", "15", "Engine computer", "Računalnik motorja"],
  ["B+4", "50", "Junction block (power feed)", "Razdelilni blok (napajanje)"],
  ["IG1", "40", "Ignition switch / smart key relays", "Ključavnica za vžig / releji pametnega ključa"],
  ["B+1", "50", "Junction block (power feed)", "Razdelilni blok (napajanje)"],
  ["ABS 2", "30", "ABS / ESP module", "Modul ABS / ESP"],
  ["ABS 1", "40", "ABS / ESP module", "Modul ABS / ESP"],
  ["H/LAMP HI SOL", "10", "High beam relay", "Rele dolgih luči"],
  ["B+5", "40", "Junction block (power feed)", "Razdelilni blok (napajanje)"],
  ["ECU 1", "30", "Engine control relay", "Rele krmiljenja motorja"],
  ["WIPER", "25", "Front wipers", "Sprednji brisalci"],
  ["HORN", "15", "Horn", "Hupa"],
  ["F/PUMP", "20", "Fuel pump", "Črpalka za gorivo"],
  ["C/FAN", "40", "Radiator cooling fan", "Ventilator hladilnika"],
  ["BLOWER", "50", "Heater / A/C fan", "Ventilator gretja / klime"],
  ["IG 2", "40", "Start relay, ignition", "Zagonski rele, vžig"],
  ["B+3", "30", "Junction block (power feed)", "Razdelilni blok (napajanje)"],
  ["B+2", "50", "Power windows relay, power socket relay", "Rele električnih stekel, rele vtičnice"],
  ["ECU 5", "15", "Engine computer (automatic gearbox only)", "Računalnik motorja (samo samodejni menjalnik)"],
  ["ECU 2", "15", "Engine computer, injectors, cooling fan relays", "Računalnik motorja, vbrizgalne šobe, releji ventilatorja"],
  ["ECU 3", "15", "Engine computer, immobiliser, fuel pump relay, oxygen sensors", "Računalnik motorja, imobilizator, rele črpalke goriva, lambda sondi"],
  ["IG_COIL", "15", "Ignition coils, brake light switch, fuel pump relay", "Vžigalne tuljave, stikalo zavornih luči, rele črpalke goriva"],
  ["B/UP LAMP", "10", "Reversing light switch", "Stikalo vzvratne luči"],
];
const named = (rows) => rows.map(([name, amps, en, sl]) => ({ name, amps, en, sl }));

export const GUIDES = {
  "hyundai-i20": { name: "Hyundai i20", jobs: JOBS_I20, hood: HOOD_I20,
    boxes: {
      inside: { byName: true, en: "Driver's side", sl: "Voznikova stran", pages: "7-56–7-58", fuses: named(I20_INSIDE) },
      engine: { byName: true, en: "Engine bay", sl: "Motorni prostor", pages: "7-61–7-63", fuses: named(I20_ENGINE) },
    } },
  // any other car: maintenance jobs only, until we have its photos and manual
  generic: { name: "", jobs: JOBS },
  "astra-h": {
    name: "Opel Astra H GTC", jobs: JOBS, hood: HOOD,
    boxes: {
      engine: { photo: "img/astra/engine-fuses.jpg", ratio: 900 / 1496, pages: "264–267",
        fuses: Object.keys(ENGINE_B).map((n) => build(n, ENGINE_A[n], ENGINE_B[n], ENGINE_CAR, ENGINE_AT)) },
      boot: { photo: "img/astra/boot-fuses.jpg", ratio: 1000 / 540, zoom: 2.2, pages: "262–263",
        fuses: Object.keys(BOOT).map((n) => build(n, null, BOOT[n], BOOT_CAR, BOOT_AT)) },
    },
  },
};
