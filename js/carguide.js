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
  { id: "polish", part: "lights", en: "Headlight polishing", sl: "Poliranje luči", guide: null },
  { id: "battery", part: "engine", en: "Battery health check", sl: "Preverjanje akumulatorja", guide: null },
];

// Battery check (LL's values: ~12.6 V off, 13.6-14.6 V running, never below 9 V while starting). spec = [en, sl] lines for this car.
const BATTERY_STEPS = [
  ["Engine off, car rested a few hours: it should read about 12.6 V. Clearly lower (12.2 V or less) means charge it and measure again.", "Motor ugasnjen, avto je nekaj ur miroval: pokazati mora približno 12,6 V. Očitno manj (12,2 V ali manj) pomeni, da ga napolniš in izmeriš znova."],
  ["While starting (someone turns the key, you watch the meter): it must not fall below 9 V. Lower means the battery is weak.", "Med vžigom (nekdo zažene, ti gledaš merilnik): napetost ne sme pasti pod 9 V. Če pade nižje, je akumulator šibek."],
  ["Engine running: 13.6–14.6 V. Lower or higher points to the alternator (charging), not the battery.", "Motor teče: 13,6–14,6 V. Nižje ali višje kaže na alternator (polnjenje), ne na akumulator."],
  ["Red probe on plus (+), black on minus (−). Take off rings and watches, and never let a tool touch both poles.", "Rdečo sondo na plus (+), črno na minus (−). Snemi prstane in uro in pazi, da se orodje nikoli ne dotakne obeh polov hkrati."],
];
const batteryJob = (spec) => (j) => j.id !== "battery" ? j : { ...j,
  guide: { tools: ["Multimeter (DC volts, 20 V range)"], steps: [...spec, ...BATTERY_STEPS].map(([en]) => ({ text: en })) },
  guideSl: { tools: ["Multimeter (enosmerna napetost, območje 20 V)"], steps: [...spec, ...BATTERY_STEPS].map(([, sl]) => ({ text: sl })) } };
const BATTERY_ASTRA = [["Battery for this car: 12 V, 60 Ah, 540 A (from the label on your battery). A new one should match these or be a bit stronger, with the same size and the plus pole on the same side.", "Akumulator za ta avto: 12 V, 60 Ah, 540 A (z nalepke na tvojem akumulatorju). Nov naj ima enake ali malo višje vrednosti, enako velikost in plus pol na isti strani."]];
const BATTERY_I20 = [["Battery for this car: 12 V, 45 Ah (from your registration papers). The starting current (A) isn't known: read it on the battery label. A new one should match or be a bit stronger, with the same size and the plus pole on the same side.", "Akumulator za ta avto: 12 V, 45 Ah (iz prometnega dovoljenja). Zagonski tok (A) ni znan: preberi ga na nalepki akumulatorja. Nov naj ima enake ali malo višje vrednosti, enako velikost in plus pol na isti strani."]];
const BATTERY_ANY = [["Battery specs: read volts, Ah and starting current (A) on your battery's label. A new one should match or be a bit stronger.", "Podatki akumulatorja: napetost, Ah in zagonski tok (A) preberi na nalepki. Nov naj ima enake ali malo višje vrednosti."]];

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

// i20 bulbs from the owner's manual p. 8-3. LL confirmed the car is Type B (has the H7 cornering lights).
const I20_BULBS = [
  ["Headlight: high beam HB3 60 W. Low beam: check the code on the old bulb (the manual doesn't list it for Type B).", "Žarometi: dolge luči HB3 60 W. Kratke luči: preveri oznako na stari žarnici (priročnik je za tip B ne navaja)."],
  ["Front position light: LED (no bulb to change)", "Sprednja pozicijska luč: LED (ni žarnice za menjavo)"],
  ["Front turn signal: PY21W", "Sprednji smernik: PY21W"],
  ["Cornering light: H7 55 W", "Luč za osvetlitev ovinkov: H7 55 W"],
  ["Daytime running light: LED (no bulb to change)", "Dnevna luč: LED (ni žarnice za menjavo)"],
  ["Front fog light: H8 35 W", "Sprednja meglenka: H8 35 W"],
  ["Rear tail/brake light: LED (no bulb to change)", "Zadnja pozicijska/zavorna luč: LED (ni žarnice za menjavo)"],
  ["Rear turn signal: PY21W", "Zadnji smernik: PY21W"],
  ["Rear fog light: PR21W", "Zadnja meglenka: PR21W"],
  ["Reversing light: P21W", "Vzvratna luč: P21W"],
  ["Number plate light: W5W", "Luč registrske tablice: W5W"],
  ["Third brake light: W5W", "Tretja zavorna luč: W5W"],
  ["Interior map and room lights: festoon 8 W; boot light: festoon 10 W", "Notranje luči: festoon 8 W; luč prtljažnika: festoon 10 W"],
  ["Always use the same wattage: a different one confuses the bulb warning light.", "Vedno uporabi enako moč: drugačna zmede opozorilno lučko za žarnice."],
];
const JOBS_I20 = JOBS.map((j) => j.id !== "bulb" ? j : { ...j,
  guide: { tools: [], steps: I20_BULBS.map(([en]) => ({ text: en })) },
  guideSl: { tools: [], steps: I20_BULBS.map(([, sl]) => ({ text: sl })) } }).map(batteryJob(BATTERY_I20));

// i20 fuses from LL's Slovenian owner's manual (p. 7-52 to 7-59, drawings OGB074020 / OGB074021), cross-checked with the English manual.
// Turbo, DCT and diesel-only fuses are left out (LL's car: 1.4 petrol G4LC). [name, amps, en, sl, [x%, y%] on the drawing or null]
const IW = 1720, IH = 1780, EW = 1360, EH = 1780;
const pi = (x, y) => [x / IW * 100, y / IH * 100], pe = (x, y) => [x / EW * 100, y / EH * 100];
const I20_INSIDE = [
  ["RR HTD", "30", "Rear window heater", "Gretje zadnjega stekla", pi(220, 255)],
  ["S/HEATER", "20", "Seat heaters", "Gretje sedežev", pi(475, 255)],
  ["T/SIG", "15", "Turn signals (BCM)", "Smerniki (BCM)", pi(215, 395)],
  ["SUNROOF", "20", "Sunroof motor", "Pogon strešnega okna", pi(210, 530)],
  ["PDM 2", "10", "Smart key, start/stop button", "Pametni ključ, gumb za vžig", pi(465, 535)],
  ["DR LOCK", "20", "Door and tailgate locks", "Zaklepanje vrat in prtljažnih vrat", pi(205, 670)],
  ["BRAKE SWITCH", "10", "Brake light switch, smart key", "Stikalo zavornih luči, pametni ključ", pi(460, 675)],
  ["PDM 1", "25", "Smart key module", "Modul pametnega ključa", pi(195, 815)],
  ["HTD MIRR", "10", "Heated mirrors, engine computer, A/C", "Ogrevana ogledala, računalnik motorja, klima", pi(455, 820)],
  ["WASHER", "15", "Wiper/washer switch", "Stikalo brisalnikov/pranja", pi(190, 960)],
  ["BLOWER", "10", "A/C control (auto A/C)", "Upravljanje klime (samodejna klima)", pi(450, 965)],
  ["MEMORY", "10", "Clock, hazard and door lock switches, A/C, rain sensor, instrument cluster", "Ura, stikalo vseh smernikov in zaklepanja, klima, dežni senzor, armatura", pi(720, 975)],
  ["INTERIOR LAMP", "10", "Interior lights (ceiling, reading, vanity, boot, glove box)", "Notranje luči (strop, branje, senčnik, prtljažnik, predal)", pi(995, 985)],
  ["A/CON", "10", "A/C control, ventilation", "Upravljanje klime, prezračevanje", pi(185, 1100)],
  ["WIPER RR", "15", "Rear wiper", "Zadnji brisalnik", pi(445, 1110)],
  ["MULTIMEDIA", "20", "Radio", "Radio (avdio naprava)", pi(715, 1125)],
  ["MODULE 5", "10", "Front seat heaters, auto-dimming mirror, headlight levelling", "Gretje sedežev spredaj, samozatemnilno ogledalo, nastavitev višine žarometov", pi(175, 1245)],
  ["MODULE 4", "10", "BCM, smart key", "BCM, pametni ključ", pi(170, 1395)],
  ["HTD STRG", "15", "Heated steering wheel", "Gretje volana", pi(440, 1405)],
  ["POWER OUTLET LH", "20", "Power socket, left", "Električna vtičnica levo", pi(710, 1430)],
  ["ACC", "10", "Mirror switch, radio, clock, phone, power socket", "Stikalo ogledal, radio, ura, telefon, vtičnica", pi(990, 1440)],
  ["SAFETY P/WDW", "25", "Driver's power window (anti-pinch)", "Električni pomik voznikovega stekla (proti priprtju)", pi(1270, 270)],
  ["P/WDW RH", "25", "Power windows (main switch)", "Električni pomik stekel (glavno stikalo)", pi(1270, 410)],
  ["P/WDW LH", "25", "Power windows (main switch)", "Električni pomik stekel (glavno stikalo)", pi(1525, 430)],
  ["POWER OUTLET RH", "20", "Power socket, right", "Električna vtičnica desno", pi(1530, 575)],
  ["TCU", "15", "Gearbox switch", "Stikalo menjalnika", pi(1270, 700)],
  ["START", "10", "Starting (clutch switch, start relay, engine computer)", "Zagon (stikalo sklopke, zagonski rele, računalnik motorja)", pi(1530, 720)],
  ["MODULE 2", "10", "Parking sensors, tyre pressure, lane warning, console switches", "Parkirni senzorji, tlak v pnevmatikah, opozorilo za pas, stikala", pi(1270, 850)],
  ["SENSOR", "10", "Oil level sensor, lighting unit", "Tipalo nivoja olja, enota osvetlitve", pi(1530, 865)],
  ["MODULE 3", "10", "Radio, A/C, dashboard switches, clock, front seat heaters", "Radio, klima, stikala na armaturi, ura, gretje sedežev spredaj", pi(1270, 1000)],
  ["ECU", "10", "Engine computer, smart key", "Računalnik motorja, pametni ključ", pi(1530, 1015)],
  ["MODULE 1", "10", "BCM, sport mode switch, brake light switch", "BCM, stikalo športnega načina, stikalo zavornih luči", pi(1270, 1150)],
  ["ABS", "10", "ABS / ESP module", "Modul ABS / ESP", pi(1530, 1165)],
  ["MDPS", "10", "Power steering unit", "Enota servo volana", pi(1270, 1305)],
  ["A/BAG", "10", "Airbag module", "Modul zračnih blazin", pi(1530, 1320)],
  ["A/BAG IND", "10", "Airbag warning light", "Opozorilna lučka zračnih blazin", pi(1270, 1455)],
  ["CLUSTER", "10", "Instrument cluster", "Armatura (merilniki)", pi(1530, 1465)],
];
const I20_ENGINE = [
  ["B+2", "50", "Power windows, power socket (junction block)", "El. pomik stekel, el. vtičnica (razdelilni blok)", [46.0, 12.5]],
  ["B+3", "30", "Junction block (power feed)", "Razdelilni blok (napajanje)", [46.0, 20.0]],
  ["IG 2", "40", "Starting, ignition", "Zagon motorja, vžig", [46.0, 27.5]],
  ["BLOWER", "50", "Heater / A/C fan", "Prezračevanje (ventilator)", [45.7, 35.3]],
  ["C/FAN", "40", "Engine cooling fan. 40 A in your car (seen on your photo).", "Hlajenje motorja (ventilator). V tvojem avtu 40 A (vidno na tvoji fotografiji).", [45.5, 43.1]],
  ["F/PUMP", "20", "Fuel pump", "Črpalka za gorivo", [46.4, 49.1]],
  ["HORN", "15", "Horn", "Hupa", [46.4, 53.1]],
  ["WIPER", "25", "Front wipers", "Brisalniki", [46.4, 57.2]],
  ["ECU 1", "30", "Engine control relay", "Nadzorni rele motorja", [44.8, 63.1]],
  ["ECU 2", "15", "Engine computer, injectors, cooling", "Računalnik motorja, vbrizgavanje, hlajenje", [63.8, 53.4]],
  ["B/UP LAMP", "10", "Reversing light switch", "Stikalo luči za vzvratno vožnjo", [81.7, 49.1]],
  ["ECU 5", "15", "Engine computer (PCM)", "Računalnik motorja (PCM)", [81.7, 53.6]],
  ["ECU 3", "15", "Engine computer, immobiliser, fuel pump relay, sensors", "Računalnik motorja, blokada motorja, rele črpalke goriva, tipala", [81.7, 58.1]],
  ["B+1", "50", "Junction block (power feed)", "Razdelilni blok (napajanje)", [33.0, 36.2]],
  ["IG1", "40", "Ignition switch / smart key relays", "Ključavnica za vžig / releji pametnega ključa", [33.2, 44.4]],
  ["B+4", "50", "Junction block (power feed)", "Razdelilni blok (napajanje)", [33.0, 52.2]],
  ["ECU 4", "15", "Engine computer", "Računalnik motorja", [32.6, 58.1]],
  ["B+5", "40", "Junction block (power feed)", "Razdelilni blok (napajanje)", [11.3, 45.3]],
  ["ABS 1", "40", "ABS / ESP module", "Modul ABS / ESP", [21.2, 45.3]],
  ["ABS 2", "30", "ABS / ESP module", "Modul ABS / ESP", [20.7, 55.0]],
  ["ALT", "125", "Alternator. 125 A (seen on your photo).", "Alternator. 125 A (vidno na tvoji fotografiji).", [31.2, 66.9]],
  ["MDPS", "80", "Power steering (main fuse)", "Servo volan (glavna varovalka)", [31.2, 76.9]],
  ["TCU", "15", "Engine computer (PCM). Not sure which slot: maybe one of the unmarked 15 A fuses.", "Računalnik motorja (PCM). Ne vem točno, katero mesto: morda ena od neoznačenih 15 A.", null],
  ["IGN COIL", "15", "Ignition coils. Not sure which slot: maybe one of the unmarked 15 A fuses.", "Vžigalne tuljave. Ne vem točno, katero mesto: morda ena od neoznačenih 15 A.", null],
  ["H/LAMP HI SOL", "10", "High beam relay. Not sure which slot: maybe one of the unmarked 15 A fuses.", "Rele dolgih luči. Ne vem točno, katero mesto: morda ena od neoznačenih 15 A.", null],
  ["?", "15", "Unmarked: this slot is empty on the manual's drawing (your box is a newer part number). Unknown use.", "Neoznačena: na risbi v priročniku je to mesto prazno (tvoja škatla ima novejšo številko). Namen ni znan.", [63.8, 62.5]],
  ["?", "15", "Unmarked: the manual's drawing shows 20 A (E6) here, your car has 15 A. Unknown use.", "Neoznačena: risba v priročniku tu kaže 20 A (E6), tvoj avto ima 15 A. Namen ni znan.", [81.7, 62.8]],
  ["?", "10", "Unmarked: not on the manual's drawing. Unknown use.", "Neoznačena: ni na risbi v priročniku. Namen ni znan.", [13.4, 54.7]],
];
const named = (rows) => rows.map(([name, amps, en, sl, at], i) => ({ n: i + 1, name, amps, en, sl, at }));

export const GUIDES = {
  "hyundai-i20": { name: "Hyundai i20", jobs: JOBS_I20, hood: HOOD_I20,
    // LL's own side photo (2026-12-10) with the background removed
    side: { img: "img/i20/side.webp", box: [6, 38, 288, 120.6], at: { engine: [49, 86], tires: [43, 134], body: [150, 92], lights: [15, 104] } },
    boxes: {
      inside: { byName: true, en: "Driver's side", sl: "Voznikova stran", pages: "7-52–7-55", photo: "img/i20/fuses-inside.jpg", ratio: IW / IH, fuses: named(I20_INSIDE) },
      engine: { byName: true, en: "Engine bay", sl: "Motorni prostor", pages: "7-56–7-59", photo: "img/i20/fuses-engine-photo.jpg", ratio: 800 / 1142, fuses: named(I20_ENGINE) },
    } },
  // any other car: maintenance jobs only, until we have its photos and manual
  generic: { name: "", jobs: JOBS.map(batteryJob(BATTERY_ANY)) },
  "astra-h": {
    name: "Opel Astra H GTC", jobs: JOBS.map(batteryJob(BATTERY_ASTRA)), hood: HOOD,
    // LL's own side photo with the background removed; dots in the car screen's 300x180 drawing space
    side: { img: "img/astra/side.webp", box: [6, 38, 288, 115.2], at: { engine: [64, 82], tires: [59, 133], body: [160, 73], lights: [21, 101] } },
    boxes: {
      engine: { photo: "img/astra/engine-fuses.jpg", ratio: 900 / 1496, pages: "264–267",
        fuses: Object.keys(ENGINE_B).map((n) => build(n, ENGINE_A[n], ENGINE_B[n], ENGINE_CAR, ENGINE_AT)) },
      boot: { photo: "img/astra/boot-fuses.jpg", ratio: 1000 / 540, zoom: 2.2, pages: "262–263",
        fuses: Object.keys(BOOT).map((n) => build(n, null, BOOT[n], BOOT_CAR, BOOT_AT)) },
    },
  },
};
