// App language: English (the text in the code) or Slovenian (the table below).
// t("English text {0}", value) returns the text in the current language, with {0}, {1}… filled in.
// The language is saved on the profile (profiles.lang) and remembered on this phone for the sign-in screen.

const KEY = "lukaapp-lang";
let lang = (() => {
  try { const v = localStorage.getItem(KEY); if (v === "en" || v === "sl") return v; } catch (e) {}
  return /^sl\b/i.test(navigator.language || "") ? "sl" : "en";
})();

export const getLang = () => lang;
export function setLang(l) {
  if (l !== "en" && l !== "sl") return;
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch (e) {}
}
document.documentElement.lang = lang;
export const locale = () => (lang === "sl" ? "sl-SI" : "en-GB");

const fill = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => a[i] ?? "");
// "Done|list" style keys: the part after | only tells the same English word apart for Slovenian
export const t = (s, ...a) => fill(lang === "sl" && SL[s] != null ? SL[s] : s.split("|")[0], a);

// "1 item / 2 items": Slovenian has four forms (1, 2, 3–4, 5+)
export function plural(n, en1, enN, sl1, sl2, sl34, sl5) {
  if (lang !== "sl") return `${n} ${n === 1 ? en1 : enN}`;
  const m = Math.abs(n) % 100;
  return `${n} ${m === 1 ? sl1 : m === 2 ? sl2 : m === 3 || m === 4 ? sl34 : sl5}`;
}

const SL = {
  // general
  "Home": "Domov", "‹ Home": "‹ Domov", "Save": "Shrani", "Add": "Dodaj", "Delete": "Izbriši", "Edit": "Uredi", "Done": "Končano", "Done|list": "Opravljeni",
  "Tap again to delete": "Tapni še enkrat za brisanje", "Something went wrong": "Nekaj je šlo narobe", "Saved": "Shranjeno",
  "Removed": "Odstranjeno", "Date": "Datum", "Note (optional)": "Opomba (neobvezno)", "Category": "Kategorija", "Repeat": "Ponavljanje",
  "Today": "Danes", "Profile": "Profil", "Log something": "Dodaj nekaj", "Coming in a later step": "Pride v enem od naslednjih korakov",
  "Could not load your data: {0}": "Podatkov ni bilo mogoče naložiti: {0}",

  // home
  "Calendar": "Koledar", "Finance": "Finance", "Fitness": "Fitnes", "Car": "Avto", "Wishlist": "Seznam želja",
  "At a glance": "Na hitro", "{0} left": "Še {0}", "{0} spent": "Porabljeno {0}", "{0} of {1} this month": "{0} od {1} ta mesec",
  "This month": "Ta mesec", "Nothing coming up": "Nič se ne obeta", "No workouts yet": "Še ni treningov",
  "Last workout · {0}": "Zadnji trening · {0}",
  "Demo mode: data is saved only on this device until the online database is connected.": "Demo način: podatki so shranjeni samo na tej napravi, dokler ni povezana spletna baza.",

  // periods
  "Last month": "Prejšnji mesec", "12 months": "12 mesecev", "Choose dates": "Izberi datume", "From": "Od", "To": "Do",

  // finance
  "Categories": "Kategorije", "Expenses": "Stroški", "Income": "Prihodki", "Show": "Prikaži", "Period": "Obdobje",
  "No income in this period.": "V tem obdobju ni prihodkov.", "Income {0} · Left {1}": "Prihodki {0} · Ostane {1}",
  "{0} monthly budget": "Mesečni proračun {0}", "By category": "Po kategorijah", "General": "Splošno",
  "See all {0} items ›": "Vsi izdelki: {0} ›", "Nothing spent in this period yet.": "V tem obdobju še ni stroškov.",
  "Receipt": "Račun", "No expenses in this period.": "V tem obdobju ni stroškov.", "Uncategorised": "Brez kategorije",
  "‹ Finance": "‹ Finance", "Tap a category to rename it, add a subcategory or delete it.": "Tapni kategorijo, da jo preimenuješ, ji dodaš podkategorijo ali jo izbrišeš.",
  "New main category": "Nova glavna kategorija", "New expense": "Nov strošek", "Scan receipt": "Skeniraj račun",
  "(photo or screenshot)": "(fotografija ali posnetek zaslona)", "New income": "Nov prihodek", "New event": "Nov dogodek",
  "Car: add to history": "Avto: dodaj v zgodovino", "Bought {0}. Log it as an expense?": "Kupljeno: {0}. Zapišem kot strošek?",
  "Save expense": "Shrani strošek", "Skip": "Preskoči", "Save income": "Shrani prihodek", "{0} (general)": "{0} (splošno)",
  "Repeats {0}": "Ponavlja se {0}", "Tap again to stop repeating": "Tapni še enkrat za ustavitev ponavljanja", "Stop repeating": "Ustavi ponavljanje",
  "Delete expense": "Izbriši strošek", "Rename": "Preimenuj", "New subcategory": "Nova podkategorija",
  "Tap again to delete (with subcategories)": "Tapni še enkrat za brisanje (s podkategorijami)", "Delete category": "Izbriši kategorijo",
  "No individual items here yet. Items appear when you scan receipts. Amounts typed in by hand show only as a total.": "Tu še ni posameznih izdelkov. Pojavijo se, ko skeniraš račune. Ročno vneseni zneski so prikazani samo kot skupni znesek.",
  "Expense deleted": "Strošek izbrisan", "Income deleted": "Prihodek izbrisan", "Category deleted": "Kategorija izbrisana",
  "Stopped repeating. Past expenses stay.": "Ponavljanje ustavljeno. Pretekli stroški ostanejo.",
  "Enter an amount, for example 12,50": "Vpiši znesek, na primer 12,50", "Enter an amount, for example 1200": "Vpiši znesek, na primer 1200",
  "Repeats {0} from {1}": "Ponavlja se {0} od {1}", "Saved {0}, repeats {1}": "Shranjeno {0}, ponavlja se {1}", "Saved {0}": "Shranjeno {0}",
  "Saved income {0}": "Prihodek shranjen {0}", "Subcategory added": "Podkategorija dodana", "Renamed": "Preimenovano",

  // default category names (shown translated as long as they keep their original name)
  "Food": "Hrana", "Meat": "Meso", "Dairy": "Mlečni izdelki", "Drinks": "Pijače", "Carbs": "Priloge", "Spices": "Začimbe",
  "Sweets": "Sladkarije", "Fruit/veggies": "Sadje/zelenjava", "Gas": "Gorivo", "Rent": "Najemnina", "Supplies": "Potrebščine",
  "Other": "Drugo", "Salary": "Plača",

  // repeats + reminders
  "That food isn't saved yet. Add it in Fitness › Other food.": "Te hrane še nimaš shranjene. Dodaj jo v Fitnes › Druga hrana.", "Creatine is already ticked for {0}": "Kreatin je za {0} že obkljukan",
  "Own app": "Svoja aplikacija", "Assistant on your home screen": "Asistent na začetnem zaslonu", "Go to your phone's home screen.": "Pojdi na začetni zaslon telefona.", "Press and hold the Lukaverse icon.": "Pritisni in drži ikono Lukaverse.", "In the menu, press and hold “Assistant” and drag it onto the home screen.": "V meniju pritisni in drži »Assistant« in ga povleci na začetni zaslon.", "That makes its own icon that opens only the Assistant. If “Assistant” isn't in the menu yet, open Lukaverse once more and try again later: the phone picks up the change within about a day.": "Tako dobiš svojo ikono, ki odpre samo asistenta. Če »Assistant« še ni v meniju, še enkrat odpri Lukaverse in poskusi kasneje: telefon spremembo opazi v približno enem dnevu.", "Open it here for now": "Za zdaj ga odpri tukaj", "Nothing to change": "Ni kaj spremeniti", "does not repeat": "se ne ponavlja",
  "None": "Brez", "Weekly": "Tedensko", "Monthly": "Mesečno", "Yearly": "Letno",
  "6 hours": "6 ur", "1 day": "1 dan", "3 days": "3 dni", "6 days": "6 dni", "12 days": "12 dni", "{0} min": "{0} min",
  "{0} before": "{0} prej", "On the day": "Na dan", "No reminder": "Brez opomnika",

  // calendar
  "Previous month": "Prejšnji mesec", "Next month": "Naslednji mesec", "All day": "Ves dan", "No events.": "Ni dogodkov.",
  "+ Add event": "+ Dodaj dogodek", "To-do": "Opravila", "Add a to-do": "Dodaj opravilo",
  "Reminders": "Opomniki", "New events: {0} · {1}": "Novi dogodki: {0} · {1}", "on for this phone": "vklopljeni na tem telefonu",
  "off on this phone": "izklopljeni na tem telefonu", "Couldn't save the new order": "Novega vrstnega reda ni bilo mogoče shraniti",
  "Edit event": "Uredi dogodek", "Title": "Naslov", "Time (optional)": "Ura (neobvezno)", "Reminders (before the event)": "Opomniki (pred dogodkom)",
  "Reminders are off on this phone. Turn them on in Calendar › Reminders.": "Opomniki so na tem telefonu izklopljeni. Vklopi jih v Koledar › Opomniki.",
  "Event saved": "Dogodek shranjen", "Event deleted": "Dogodek izbrisan", "Enter a title": "Vpiši naslov", "To-do deleted": "Opravilo izbrisano",
  "Reminders are on for this phone.": "Opomniki so vklopljeni na tem telefonu.", "Send a test notification": "Pošlji poskusno obvestilo",
  "Turn on reminders on this phone": "Vklopi opomnike na tem telefonu",
  "Notifications are blocked for Lukaverse. Allow them in your phone's settings for this app or site, then come back here.": "Obvestila za Lukaverse so blokirana. Dovoli jih v nastavitvah telefona za to aplikacijo ali stran, nato se vrni sem.",
  "On iPhone, reminders work only from the home screen app: in Safari tap Share › Add to Home Screen, open Lukaverse from there and turn reminders on here.": "Na iPhonu opomniki delujejo samo iz aplikacije na začetnem zaslonu: v Safariju tapni Deli › Dodaj na začetni zaslon, od tam odpri Lukaverse in tukaj vklopi opomnike.",
  "This browser can't show notifications. On Android use Chrome; on iPhone add Lukaverse to the home screen.": "Ta brskalnik ne more prikazati obvestil. Na Androidu uporabi Chrome, na iPhonu dodaj Lukaverse na začetni zaslon.",
  "Reminders need the online database.": "Opomniki potrebujejo spletno bazo.", "Default for new events (before the event)": "Privzeto za nove dogodke (pred dogodkom)",
  "All-day events count as 8:00.": "Celodnevni dogodki štejejo kot 8:00.", "Default reminder saved": "Privzeti opomnik shranjen",
  "Notifications were not allowed ({0}).": "Obvestila niso bila dovoljena ({0}).", "Reminders are on. Test notification sent.": "Opomniki so vklopljeni. Poskusno obvestilo poslano.",
  "Reminders are on": "Opomniki so vklopljeni", "Saved, but the test didn't go through{0}.": "Shranjeno, a poskusno obvestilo ni prišlo{0}.",
  "Failed while {0}: {1}": "Napaka pri koraku »{0}«: {1}", "asking permission": "prošnja za dovoljenje", "starting the background helper": "zagon pomočnika v ozadju",
  "subscribing this phone": "prijava tega telefona", "saving to your profile": "shranjevanje v profil", "sending the test": "pošiljanje poskusa",
  "{0} took too long": "{0} je trajalo predolgo", "Background helper": "Pomočnik v ozadju", "Subscribing": "Prijava",
  "The test didn't go through{0}. Tap Turn on again.": "Poskusno obvestilo ni prišlo{0}. Ponovno tapni Vklopi.", "Test notification sent": "Poskusno obvestilo poslano",
  "Test failed: {0}": "Poskus ni uspel: {0}",

  // fitness
  "Warmup first (10 min)": "Najprej ogrevanje (10 min)", "Low (sec)": "Nizko (s)", "High (sec)": "Visoko (s)", "Rounds": "Krogi",
  "Total {0}": "Skupaj {0}", "Start": "Začni", "Warmup only (10 min)": "Samo ogrevanje (10 min)", "Count reps with the camera": "Štej ponovitve s kamero",
  "Finished workouts show up here.": "Tu se prikažejo opravljeni treningi.", "‹ Stop": "‹ Ustavi", "Pause": "Premor", "Resume": "Nadaljuj",
  "Floating timer (to use with music)": "Plavajoča štoparica (za uporabo z glasbo)", "DONE": "KONČANO", "PAUSED · ": "PREMOR · ",
  "Round {0}/{1} · ": "Krog {0}/{1} · ", "Left {0}": "Še {0}", "Well done!": "Bravo!", "Paused · {0}": "Premor · {0}",
  "Round {0} of {1}": "Krog {0} od {1}", "Next: {0} {1}": "Naslednje: {0} {1}", "Last one!": "Še zadnji!",
  "Get ready": "Pripravi se", "Warmup": "Ogrevanje", "Low": "Nizko", "High": "Visoko",
  "Couldn't save the workout": "Treninga ni bilo mogoče shraniti", "Workout saved": "Trening shranjen", "Now open your music app": "Zdaj odpri aplikacijo za glasbo",
  "Floating timer isn't available on this phone": "Plavajoča štoparica na tem telefonu ni na voljo", "Tap again to stop": "Tapni še enkrat za ustavitev",
  "Stopped. Not saved.": "Ustavljeno. Ni shranjeno.", "Workout deleted": "Trening izbrisan", "‹ Cancel": "‹ Prekliči",
  "Best {0}": "Najboljše {0}", "Starting camera…": "Zaganjam kamero …", "Loading the pose tracker (first time takes a few seconds)…": "Nalagam sledilnik drže (prvič traja nekaj sekund) …",
  "Saved {0} reps": "Shranjenih ponovitev: {0}", "Couldn't save": "Ni bilo mogoče shraniti", "No reps counted, nothing saved": "Ni preštetih ponovitev, nič ni shranjeno",
  "{0} · {1} reps": "{0} · {1} ponovitev", "Warmup 10 min": "Ogrevanje 10 min", "HIIT {0}/{1} × {2}{3}": "HIIT {0}/{1} × {2}{3}", " + warmup": " + ogrevanje",
  "Squats": "Počepi", "Push-ups": "Sklece", "Jumping jacks": "Poskoki z razkoraki",
  "Stand side-on to the phone, whole body in view.": "Postavi se bočno proti telefonu, celo telo naj bo v kadru.",
  "Put the phone on the floor, side-on, whole body in view.": "Telefon postavi na tla, bočno, celo telo naj bo v kadru.",
  "Face the phone, whole body in view.": "Obrni se proti telefonu, celo telo naj bo v kadru.",
  "Camera not allowed. Allow the camera for Lukaverse and try again.": "Kamera ni dovoljena. Dovoli kamero za Lukaverse in poskusi znova.",
  "Couldn't load the pose tracker. Check your internet and try again.": "Sledilnika drže ni bilo mogoče naložiti. Preveri internet in poskusi znova.",
  "Enter seconds and rounds, for example 50, 20 and 8": "Vpiši sekunde in kroge, na primer 50, 20 in 8",

  // car
  "Engine": "Motor", "Tires": "Pnevmatike", "Engine type": "Vrsta motorja", "Oil type": "Vrsta olja", "Oil amount": "Količina olja",
  "Battery": "Akumulator", "Oil filter": "Oljni filter", "Air filter": "Zračni filter", "Size": "Dimenzija", "Pressure": "Tlak",
  "Plate": "Registrska", "VIN": "VIN", "Color": "Barva", "Model / year": "Model / letnik", "My car": "Moj avto", "Your car": "Tvoj avto",
  // car: details / maintenance, jobs, under the hood
  "Details": "Podatki", "Maintenance": "Vzdrževanje", "Wheels & brakes": "Kolesa in zavore", "Lights": "Luči", "{0} · jobs": "{0} · opravila",
  "Last done {0}": "Nazadnje {0}", "Not done yet": "Še ni bilo narejeno", "Not done yet.": "Še ni bilo narejeno.", "No jobs here yet.": "Tu še ni opravil.",
  "Other history · {0}": "Ostala zgodovina · {0}", "‹ Maintenance": "‹ Vzdrževanje", "Guide · tools": "Navodila · orodje", "View full guide ›": "Prikaži celotna navodila ›",
  "Show less": "Prikaži manj", "No guide yet.": "Navodil še ni.", "+ I did it today": "+ Opravljeno danes", "Done|car": "Narejeno",
  "Saving adds \"{0}\" to your calendar 1 year later, with your usual reminders.": "Ob shranjevanju se \"{0}\" doda v koledar čez 1 leto, z običajnimi opomniki.",
  "Saved. Added to your calendar for {0}": "Shranjeno. Dodano v koledar za {0}",
  "Under the hood": "Pod pokrovom motorja", "What is what in the engine bay, on your photo": "Kaj je kaj v motornem prostoru, na tvoji fotografiji",
  "Open fuses ›": "Odpri varovalke ›", "Tap a number on the photo.": "Tapni številko na fotografiji.",
  "Your photo, seen from the front of the car: the left of the photo is the car's right side.": "Fotografija je posneta od spredaj: levo na sliki je desna stran avta.",
  // car guides: fuses
  "Guides": "Vodiči", "Fuses": "Varovalke", "What each fuse is for, on a photo of your fuse box": "Za kaj je katera varovalka, na fotografiji tvoje škatle",
  "‹ Car": "‹ Avto", "Engine bay": "Motorni prostor", "Boot": "Prtljažnik", "Engine bay fuse box": "Škatla varovalk v motornem prostoru", "Boot fuse box": "Škatla varovalk v prtljažniku",
  "Not used": "Ni v uporabi", "Not visible in your photo": "Na tvoji fotografiji ni vidna", "Empty in your car": "V tvojem avtu je prazno", "In your car: {0}": "V tvojem avtu: {0}",
  "Fuse {0}": "Varovalka {0}", "Version {0}": "Verzija {0}", "Manual: {0}": "Navodila: {0}",
  "The fuse in your car is different from the manual. Worth checking.": "Varovalka v tvojem avtu je drugačna kot v navodilih. Splača se preveriti.",
  "Nothing found. Try another word, e.g. \"wiper\" or \"radio\".": "Nič ni najdeno. Poskusi z drugo besedo, npr. \"brisalec\" ali \"radio\".",
  "Swipe the photo sideways to see all of it.": "Fotografijo povleci vstran, da vidiš celo.",
  "Tap a number on the photo, or search below.": "Tapni številko na fotografiji ali poišči spodaj.",
  "What stopped working? e.g. radio": "Kaj ne dela? npr. radio",
  "Your manual has two layouts for this box (A and B), and your car fits neither fully. Where they differ, both are shown.": "Navodila imajo za to škatlo dve razporeditvi (A in B), tvoj avto pa se ne ujema popolnoma z nobeno. Kjer se razlikujeta, sta prikazani obe.",
  "From the owner's manual, pages {0}. Always replace a fuse with one of the same amps.": "Iz navodil za uporabo, strani {0}. Varovalko vedno zamenjaj z enako močno (enaki amperi).",
  "Tap a dot": "Tapni piko", "Yearly maintenance": "Letno vzdrževanje", "Nothing filled in yet. Tap Edit to add details.": "Še nič ni vpisano. Tapni Uredi in dodaj podatke.",
  "History · {0}": "Zgodovina · {0}", "No entries yet, for example \"Oil and filter changed\".": "Še ni vnosov, na primer »Zamenjano olje in filter«.",
  "+ Add to history": "+ Dodaj v zgodovino", "Name of the car": "Ime avta", "Rename car": "Preimenuj avto", "The drawing is from the manual. Tap a number, or search below.": "Risba je iz navodil. Tapni številko ali poišči spodaj.", "What each fuse is for, from the manual": "Za kaj je katera varovalka, iz navodil", "Find the fuse by the name printed on the label inside the fuse box lid.": "Varovalko poišči po imenu, ki je napisano na nalepki na notranji strani pokrova.", "From the owner's manual, pages {0}. Your car may not have every fuse listed. Always replace a fuse with one of the same amps.": "Iz navodil za uporabo, strani {0}. Tvoj avto morda nima vseh naštetih varovalk. Varovalko vedno zamenjaj z enako močno (enaki A).", "Edit guide": "Uredi vodič", "Write a guide": "Napiši vodič", "Guide: {0}": "Vodič: {0}", "Tools (separate with commas)": "Orodje (loči z vejicami)", "e.g. 17 mm wrench, jack": "npr. ključ 17 mm, dvigalka", "Steps": "Koraki", "What to do in this step": "Kaj narediš v tem koraku", "Add photo": "Dodaj fotografijo", "Remove photo": "Odstrani fotografijo", "Delete step": "Izbriši korak", "+ Add step": "+ Dodaj korak", "Guide saved": "Vodič shranjen", "Couldn't read that photo": "Fotografije ni bilo mogoče prebrati", "+ Add car": "+ Dodaj avto", "Add a car": "Dodaj avto", "e.g. Hyundai i20": "npr. Hyundai i20", "Car added": "Avto dodan", "{0}: add to history": "{0}: dodaj v zgodovino",
  "What was done": "Kaj je bilo narejeno", "e.g. Oil and filter changed": "npr. Zamenjano olje in filter", "e.g. Winter tires on": "npr. Nameščene zimske gume",
  "e.g. Replaced": "npr. Zamenjano", "Km (optional)": "Km (neobvezno)", "Entry deleted": "Vnos izbrisan", "Added to history": "Dodano v zgodovino",

  // wishlist
  "Still to buy · {0}": "Še za kupiti · {0}", "To buy": "Za kupiti", "Bought {0}": "Kupljeno: {0}",
  "Tick the circle when bought. Tap a name to edit.": "Ko kupiš, odkljukaj krogec. Tapni ime za urejanje.",
  "Nothing on the list yet. Tap + to add what you need.": "Seznam je še prazen. Tapni + in dodaj, kar potrebuješ.",
  "New item": "Nov izdelek", "What do you need?": "Kaj potrebuješ?", "Rough price (optional)": "Približna cena (neobvezno)", "e.g. 25": "npr. 25",
  "Edit item": "Uredi izdelek", "What": "Kaj", "Tap again to remove": "Tapni še enkrat za odstranitev", "Remove without buying": "Odstrani brez nakupa",
  "Price like 12,50, or leave it empty": "Cena kot 12,50 ali pusti prazno", "Added {0}": "Dodano: {0}",

  // receipts
  "Could not load text recognition. Check your internet connection.": "Prepoznavanja besedila ni bilo mogoče naložiti. Preveri internetno povezavo.",
  "Starting…": "Začenjam …", "Preparing text recognition (first time takes a bit longer)…": "Pripravljam prepoznavanje besedila (prvič traja malo dlje) …",
  "Reading receipt…": "Berem račun …", "I couldn't find any items on this receipt. Try a sharper photo, or a screenshot from Lidl Plus.": "Na tem računu nisem našel izdelkov. Poskusi z ostrejšo fotografijo ali posnetkom zaslona iz Lidl Plus.",
  "That didn't work": "Ni uspelo", "Try another picture": "Poskusi z drugo sliko", "Back to home": "Nazaj domov",
  "Everything happens on your phone. Nothing is sent anywhere.": "Vse poteka na tvojem telefonu. Nič se ne pošilja nikamor.",
  "Amount for {0}": "Znesek za {0}", "Remove {0}": "Odstrani {0}", "Category for {0}": "Kategorija za {0}", "Which category?": "Katera kategorija?",
  "Check receipt": "Preveri račun", "Total": "Skupaj", "The receipt says {0}. Some line may have been misread, so check the amounts below.": "Na računu piše {0}. Morda je bila kakšna vrstica napačno prebrana, zato preveri spodnje zneske.",
  "Matches the receipt total.": "Ujema se s skupnim zneskom računa.", "New items · tell me the category once": "Novi izdelki · kategorijo povej samo enkrat",
  "Known items": "Znani izdelki", "Choose a category for {0}": "Izberi kategorijo za {0}", "Save {0}": "Shrani {0}", "Saved receipt · {0}": "Račun shranjen · {0}",

  // profile + sign in
  "Name": "Ime", "Monthly budget (optional)": "Mesečni proračun (neobvezno)", "e.g. 900": "npr. 900", "Switch profile / sign out": "Zamenjaj profil / odjava",
  "Profiles become available once the online database is connected.": "Profili bodo na voljo, ko bo povezana spletna baza.", "Profile saved": "Profil shranjen",
  "Language": "Jezik",
  "Create your profile. Each person who uses the app gets their own profile and data.": "Ustvari svoj profil. Vsak, ki uporablja aplikacijo, ima svoj profil in podatke.",
  "Sign in to your profile.": "Prijavi se v svoj profil.", "Email": "E-pošta", "Password": "Geslo", "Create profile": "Ustvari profil", "Sign in": "Prijava",
  "I already have a profile": "Profil že imam", "Create a new profile": "Ustvari nov profil", "Check your email to confirm, then sign in": "Potrdi v e-pošti, nato se prijavi",

  // PDF receipts + wishlist "bought" sheet
  "(photo, screenshot or PDF)": "(fotografija, posnetek zaslona ali PDF)", "Try another file": "Poskusi z drugo datoteko",
  "I couldn't find any items on this receipt. Try a sharper photo, a screenshot or a PDF from Lidl Plus.": "Na tem računu nisem našel izdelkov. Poskusi z ostrejšo fotografijo, posnetkom zaslona ali PDF-jem iz Lidl Plus.",
  "Could not load the PDF reader. Check your internet connection.": "Bralnika PDF ni bilo mogoče naložiti. Preveri internetno povezavo.", "Opening PDF…": "Odpiram PDF …",
  "Add it to your expenses?": "Dodam med stroške?", "Price you paid": "Plačana cena", "Yes, add to expenses": "Da, dodaj med stroške",
  "No, just cross it off": "Ne, samo prečrtaj", "Crossed off": "Prečrtano", "Enter the price, for example 12,50": "Vpiši ceno, na primer 12,50",
  "Added {0} to expenses": "Dodano med stroške: {0}",

  // food jar (shared with another profile)
  "Food jar": "Kasica za hrano", "Food jar|tab": "Kasica", "In the food jar": "V kasici za hrano", "Put money in": "Vloži denar",
  "History": "Zgodovina", "{0} put money in": "{0}: vložen denar", "Lidl receipt": "Račun Lidl", "{0} each": "{0} na osebo",
  "Nothing in the jar yet. Tap Put money in, then scan Lidl receipts as paid from the jar.": "Kasica je še prazna. Tapni Vloži denar, nato skeniraj račune Lidl kot plačane iz kasice.",
  "from the food jar, your half": "iz kasice za hrano, tvoja polovica", "Lidl, from the food jar. Your half of each item:": "Lidl, iz kasice za hrano. Tvoja polovica vsakega izdelka:",
  "Tap again to delete for both of you": "Tapni še enkrat za izbris pri obeh", "Delete receipt": "Izbriši račun",
  "Put money in the food jar": "Vloži denar v kasico za hrano", "Counts as your Food expense.": "Šteje kot tvoj strošek za hrano.",
  "added by {0}": "dodal(a): {0}", "Paid from the food jar (you each pay half)": "Plačano iz kasice za hrano (vsak plača polovico)",
  "Paid from the jar · your half {0}": "Plačano iz kasice · tvoja polovica {0}", "Receipt deleted": "Račun izbrisan", "Put {0} in the jar": "V kasico vloženo: {0}",
  // charts
  "Charts": "Grafi", "‹ Charts": "‹ Grafi", "Gold": "Zlato", "Silver": "Srebro", "{0} · 1 oz": "{0} · 1 unča",
  "Too many price requests. Try again in a minute.": "Preveč zahtev za cene. Poskusi čez minuto.",
  "Could not load prices. Check your internet connection.": "Cen ni bilo mogoče naložiti. Preveri internetno povezavo.",
  "Prices from CoinGecko, updated {0}. Line = last 7 days, % = last 24 hours.": "Cene s CoinGecko, posodobljeno ob {0}. Črta = zadnjih 7 dni, % = zadnjih 24 ur.",
  "Loading prices…": "Nalagam cene …", "No coins yet. Tap + to add one.": "Še ni kovancev. Tapni + in dodaj enega.",
  "Loading chart…": "Nalagam graf …", "Low {0}": "Najnižje {0}", "High {0}": "Najvišje {0}", "Time range": "Obdobje",
  "1D": "1 d", "1W": "1 t", "1M": "1 m", "1Y": "1 l",
  "Gold and silver come from tokens backed by one ounce of metal, so the price is very close to, but not exactly, the market price.": "Zlato in srebro sta vzeta iz žetonov, za katerimi stoji ena unča kovine, zato je cena zelo blizu tržni, a ne povsem enaka.",
  "Touch the chart to see a day's price.": "Dotakni se grafa, da vidiš ceno na določen dan.", "Remove from Charts": "Odstrani iz grafov",
  "Add a coin": "Dodaj kovanec", "Search, e.g. Ethereum": "Išči, npr. Ethereum", "Searching…": "Iščem …",
  "Type a name or symbol, e.g. Ethereum or XRP.": "Vpiši ime ali oznako, npr. Ethereum ali XRP.", "Nothing found.": "Ni zadetkov.",
  "Added": "Dodano", "Could not save. Try again.": "Ni bilo mogoče shraniti. Poskusi znova.",
  // bot
  "Bot": "Bot", "‹ Bot": "‹ Bot",
  "The bot is not trading yet. Set up your coins and lines here; paper trading with pretend money comes next.": "Bot še ne trguje. Tukaj nastavi kovance in črte; trgovanje z namišljenim denarjem pride v naslednjem koraku.",
  "DCA now {0}": "DCA zdaj {0}", "No DCA now": "Zdaj brez DCA", "buy {0}, {1}": "nakup {0}, {1}", "no buy below": "ni nakupa spodaj",
  "Right: the next limit buy and how far the price is from it. Prices in USD.": "Desno: naslednji limitni nakup in kako daleč je cena od njega. Cene v USD.",
  "No coins yet. Tap + to add one, or start with the rules from our chat.": "Še ni kovancev. Tapni + in dodaj enega ali začni s pravili iz najinega pogovora.",
  "Add my rules (BTC, SOL, LINK, ADA)": "Dodaj moja pravila (BTC, SOL, LINK, ADA)", "Rules added": "Pravila dodana",
  "Last 12 months": "Zadnjih 12 mesecev", "Tap the chart to add a line at that price.": "Tapni graf, da dodaš črto pri tej ceni.",
  "Limit buys": "Limitni nakupi", "DCA zones (monthly, on the 23rd)": "DCA cone (mesečno, 23.)", "+ Add limit buy": "+ Dodaj limitni nakup", "+ Add DCA zone": "+ Dodaj DCA cono",
  "after the one above fills": "ko se izvede tisti nad njim", "price is in this zone now": "cena je zdaj v tej coni", "Above {0}": "Nad {0}", "Below {0}": "Pod {0}", "Any price": "Pri vsaki ceni",
  "Tap a green line to move or delete it. Hold your finger on empty space to add a limit buy or a DCA zone.": "Tapni črto nakupa, da jo premakneš ali izbrišeš. Drži prst na praznem mestu, da dodaš limitni nakup ali DCA cono.",
  "Add at {0}": "Dodaj pri {0}", "DCA zone": "DCA cona", "Buy once when the price drops to here": "Enkraten nakup, ko cena pade do sem", "Buy every month while the price is in a range": "Nakup vsak mesec, dokler je cena v območju",
  "Edit limit buy": "Uredi limitni nakup", "New limit buy for {0}": "Nov limitni nakup za {0}", "Goes live after the limit buy above it fills.": "Postane aktiven, ko se izvede limitni nakup nad njim.", "Save limit buy": "Shrani limitni nakup", "Delete limit buy": "Izbriši limitni nakup", "Limit buy deleted": "Limitni nakup izbrisan",
  "Edit DCA zone": "Uredi DCA cono", "New DCA zone for {0}": "Nova DCA cona za {0}", "From (USD)": "Od (USD)", "To (USD)": "Do (USD)", "no bottom": "brez spodnje meje", "no top": "brez zgornje meje", "DCA per month (USD)": "DCA na mesec (USD)",
  "Buys on the 23rd while the price is inside this range. Leave From empty for no bottom, To empty for no top.": "Kupi 23. v mesecu, dokler je cena v tem območju. Pusti Od prazno za brez spodnje meje, Do prazno za brez zgornje.",
  "Save DCA zone": "Shrani DCA cono", "Delete DCA zone": "Izbriši DCA cono", "DCA zone deleted": "DCA cona izbrisana", "To must be higher than From": "Do mora biti višje od Od",
  "Rules": "Pravila", "DCA {0}": "DCA {0}", "No DCA": "Brez DCA", "While the price is above all lines": "Dokler je cena nad vsemi črtami", "Always": "Vedno",
  "Buy {0} once": "Enkraten nakup {0}", "then DCA {0}": "nato DCA {0}", "then no DCA": "nato brez DCA", "after the buy above fills": "ko se izvede nakup nad njo",
  "Buy {0}": "Kupi {0}", "Bought {0}": "Kupljeno {0}", "Line at {0}": "Črta pri {0}", "Drag it up or down to move it": "Povleci gor ali dol, da jo premakneš", "DCA {0} / mo": "DCA {0} / mes", "Now · candles: Binance {0}/USDT": "Zdaj · sveče: Binance {0}/USDT", "Week of {0}": "Teden {0}", "high {0}": "najvišje {0}", "low {0}": "najnižje {0}", "The chart could not load. Check the connection.": "Grafa ni bilo mogoče naložiti. Preveri povezavo.", "Line moved to {0}": "Črta premaknjena na {0}", "Could not save the line. Try again.": "Črte ni bilo mogoče shraniti. Poskusi znova.", "Next buy {0} {1} at {2} ({3})": "Naslednji nakup {0} {1} po {2} ({3})", "real money LIVE": "pravi denar V ŽIVO", "real money: dry run": "pravi denar: poskusno", "Paper portfolio {0}": "Namišljeni portfelj {0}", "Bot {0}": "Bot {0}", "Bot: no trades yet": "Bot: še ni nakupov", "Tap a line to move or delete it. Tap empty space to add one.": "Tapni črto, da jo premakneš ali izbrišeš. Tapni prazen del, da dodaš novo.",
  "LIVE": "V ŽIVO", "Dry run": "Poskusno", "Off": "Izklopljen", "{0}: limit buy {1} at {2}": "{0}: limitni nakup {1} po {2}", "{0}: monthly DCA {1}": "{0}: mesečni DCA {1}", "{0}: cancel order at {1}": "{0}: prekliči naročilo po {1}", "open": "odprto", "bought": "kupljeno", "cancelled": "preklicano", "moved": "premaknjeno", "failed": "ni uspelo", "placing": "oddajam", "Real money · Gate.io": "Pravi denar · Gate.io", "Used {0} of the {1} limit": "Porabljeno {0} od omejitve {1}", "USDT on Gate {0}": "USDT na Gate {0}", "Dry run: it places no orders. Below is what it would do now.": "Poskusno: ne odda nobenega naročila. Spodaj je, kaj bi naredil zdaj.", "Next": "Naslednje", "Would place now": "Bi oddal zdaj", "placed": "oddano", "ready": "pripravljeno", "Real orders": "Prava naročila", "Turn back on as dry run": "Vklopi nazaj poskusno", "Tap again: stop and cancel its open orders": "Tapni še enkrat: ustavi in prekliči odprta naročila", "Turn off": "Izklopi", "Bot turned off": "Bot izklopljen", "Dry run on": "Poskusni način vklopljen", "Could not change it. Try again.": "Ni bilo mogoče spremeniti. Poskusi znova.",
  "+ Add line": "+ Dodaj črto", "Remove {0} from the bot": "Odstrani {0} iz bota",
  "Add a coin to the bot": "Dodaj kovanec v bota", "Edit line": "Uredi črto", "New line for {0}": "Nova črta za {0}",
  "Price (USD)": "Cena (USD)", "Buy once (USD)": "Enkraten nakup (USD)", "DCA above it (USD)": "DCA nad njo (USD)", "Type 0 in DCA above it to stop the DCA while the price is above this line.": "Vpiši 0 v DCA nad njo, da se DCA ustavi, dokler je cena nad to črto.", "DCA below it (USD)": "DCA pod njo (USD)",
  "Buy once = a limit buy at this price. It goes live after the buy above it fills. Leave it empty for a DCA-only line.": "Enkraten nakup = limitni nakup pri tej ceni. Postane aktiven, ko se izvede nakup nad njim. Pusti prazno za črto samo z DCA.",
  "Delete line": "Izbriši črto", "Line deleted": "Črta izbrisana", "DCA for {0}": "DCA za {0}",
  "DCA while the price is above all lines (USD)": "DCA, dokler je cena nad vsemi črtami (USD)",
  "How often the DCA runs is set in the next step, together with paper trading.": "Kako pogosto teče DCA, nastaviš v naslednjem koraku, skupaj s trgovanjem z namišljenim denarjem.",
  "Enter a price, for example 50371": "Vpiši ceno, npr. 50371", "Amounts must be numbers, for example 100": "Zneski morajo biti števila, npr. 100",
  "Paper mode: pretend money on real prices. The bot checks prices every 15 minutes and runs the DCA on the 23rd of each month.": "Namišljeni način: namišljen denar po pravih cenah. Bot preveri cene vsakih 15 minut in izvede DCA 23. v mesecu.",
  "Last check {0}.": "Zadnje preverjanje {0}.", "Last check {0} failed: {1}": "Zadnje preverjanje {0} ni uspelo: {1}",
  "Paper portfolio": "Namišljeni portfelj", "Paper holdings": "Namišljeno imetje", "Put in {0}": "Vloženo {0}",
  "filled {0} at {1}": "izvedeno {0} po {1}", "live now": "zdaj aktivno", "Paper trades": "Namišljeni posli",
  "Monthly DCA": "Mesečni DCA", "Limit buy": "Limitni nakup", "at {0}": "po {0}",
  "Assistant": "Asistent", "‹ Assistant": "‹ Asistent", "Clear": "Počisti", "Voice language": "Jezik govora", "Voice {0}": "Govor {0}", "Event": "Dogodek", "To-do|item": "Opravilo", "Undo": "Razveljavi", "Undone": "Razveljavljeno",
  
  "Stop listening": "Nehaj poslušati", "Speak": "Govori", "End conversation": "Končaj pogovor", "Talk": "Pogovor", "Conversation ended": "Pogovor končan", "Thinking…": "Razmišljam …", "Speaking… tap the mic to end": "Govorim … tapni mikrofon za konec",
  "This phone has no Slovenian voice, so answers are only written": "Ta telefon nima slovenskega glasu, zato so odgovori samo napisani", "This phone has no English voice, so answers are only written": "Ta telefon nima angleškega glasu, zato so odgovori samo napisani", "Listening…": "Poslušam …", "Ask or tell me…": "Vprašaj ali povej …", "Send": "Pošlji",
  "Allow the microphone for this app to speak": "Za govor dovoli tej aplikaciji uporabo mikrofona", "Couldn't hear that ({0})": "Nisem slišal ({0})", "Voice doesn't work in this browser": "Govor v tem brskalniku ne deluje",
  "The assistant isn't switched on yet: its AI key is missing.": "Asistent še ni vklopljen: manjka ključ za AI.",
  "The free AI limit is used up for now. Try again in a minute, or tomorrow if it keeps happening.": "Brezplačna omejitev AI je za zdaj porabljena. Poskusi čez minuto ali jutri, če se ponavlja.",
  "Something went wrong: {0}": "Nekaj je šlo narobe: {0}", "Google's AI is busy right now. Try again in a minute.": "Googlov AI je trenutno zaseden. Poskusi čez minuto.",
  "Inbox": "Pošta", "No new mail": "Ni nove pošte", "Inbox · checked {0}": "Pošta · preverjeno {0}", "Summary": "Povzetek", "Open in Gmail": "Odpri v Gmailu",
  "Checked at 8:00, 10:00 and 12:00. Only mails you said you want to see.": "Preverjam ob 8:00, 10:00 in 12:00. Samo pošta, ki jo želiš videti.", "Last check: {0}": "Zadnje preverjanje: {0}",
  "No mails yet. New ones appear after the next check.": "Še ni pošte. Nova se pokaže po naslednjem preverjanju.",
  "Ask about your data or tell me what to change. For example: “How much did I spend on food last month?”, “Add dentist on Friday at 10” or “I changed the H7 bulbs today.” I always show you what I'll save first.": "Vprašaj o svojih podatkih ali povej, kaj naj spremenim. Na primer: »Koliko sem prejšnji mesec porabil za hrano?«, »Dodaj zobozdravnika v petek ob 10« ali »Danes sem zamenjal žarnice H7.« Vedno ti najprej pokažem, kaj bom shranil.",
  "Study": "Študij", "‹ Study": "‹ Študij", "‹ Back": "‹ Nazaj", "Files": "Datoteke", "No files yet.": "Še ni datotek.", "No study material yet.": "Še ni gradiva za učenje.", "Loading…": "Nalagam …", "Save as PDF": "Shrani kot PDF", "Could not load. Check your internet connection.": "Ni se naložilo. Preveri internetno povezavo.", "today": "danes", "tomorrow": "jutri", "in {0} days": "čez {0} dni", "done|exam": "mimo",
  "News": "Novice", "Hi, {0}": "Živjo, {0}", "Stats": "Statistika", "What's next in each section": "Kaj sledi v vsakem razdelku", "Next event": "Naslednji dogodek", "New email": "Novo sporočilo", "Latest story": "Zadnja novica", "{0} kcal · {1} g protein": "{0} kcal · {1} g beljakovin", "Daily average this month": "Dnevno povprečje ta mesec", "No food logged this month": "Ta mesec še ni vnosa hrane", "Last idea · tap to open": "Zadnja ideja · tapni za odprtje", "No ideas yet": "Še ni idej", "{0} spent this month": "Ta mesec porabljeno {0}", "Most on {0}: {1}": "Največ za {0}: {1}", "Mail": "Pošta", "Save": "Shrani", "Remove": "Odstrani", "Removed": "Odstranjeno", "Unsave": "Odstrani iz shranjenih", "Unsaved": "Odstranjeno iz shranjenih", "Save to…": "Shrani v …", "Saved to {0}": "Shranjeno v {0}", "New category": "Nova kategorija", "All saved": "Vse shranjene", "Investing": "Investiranje", "AI & tech": "UI in tehnologija", "Business ideas": "Poslovne ideje", "Health & fitness": "Zdravje in fitnes", "Learn later": "Za kasneje", "No news yet": "Še ni novic", "No news yet. New stories come every morning.": "Še ni novic. Nove pridejo vsako jutro.", "All": "Vse", "+{0} more": "+{0} več", "Yesterday": "Včeraj", "Read more": "Preberi več", "Open source": "Odpri vir", "Want": "Želim", "Too basic": "Preosnovno", "Not mine": "Ni zame", "Unreliable": "Nezanesljivo", "How strong": "Kako močno", "How reliable": "Kako zanesljivo", "Nothing here yet.": "Tu še ni ničesar.", "Health": "Zdravje", "Slovenia": "Slovenija", "Peptides": "Peptidi", "Crypto": "Kripto", "Science": "Znanost", "Psychology": "Psihologija", "Tech": "Tehnologija", "AI": "UI",
  "Still needed for your coach ({0})": "Trener še potrebuje ({0})", "Coach has everything for now": "Trener ima zaenkrat vse", "Answer these when you can, then tell Claude you added them.": "Odgovori, ko utegneš, nato povej Claudu, da si dodal.",
  "Answered ({0})": "Odgovorjeno ({0})", "{0} kcal · {1} g protein": "{0} kcal · {1} g beljakovin", "kcal per 100 g": "kcal na 100 g", "Protein per 100 g": "Beljakovine na 100 g", "Number": "Število", "Note (optional)": "Opomba (neobvezno)",
  "Enter numbers, for example 250": "Vpiši števila, na primer 250", "Tap at least one option": "Izberi vsaj eno možnost",
  "Food": "Hrana", "‹ Fitness": "‹ Fitnes", "Food today": "Hrana danes", "Add food": "Dodaj hrano", "{0} left": "še {0}", "{0} over": "{0} preveč", "protein": "beljakovin", "{0} g to go": "še {0} g",
  "Meals": "Obroki", "Add to a meal": "Dodaj k obroku", "Add sweets": "Dodaj sladkarije", "Type grams + kcal": "Vpiši grame + kcal", "* Minced meat is an estimate until you add its label.": "* Mleto meso je ocena, dokler ne dodaš etikete.",
  "Eaten today": "Pojedeno danes", "Tap a meal when you eat it.": "Tapni obrok, ko ga poješ.", "Balance": "Bilanca", "This week": "Ta teden", "Salad with chicken and beans": "Solata s piščancem in fižolom", "Meal 1": "Obrok 1", "Meal 2": "Obrok 2", "cheese, 5 slices (~100 g)": "sir, 5 rezin (~100 g)", "honey 20 g": "med 20 g", "tuna pâté (1 can)": "tunina pašteta (1 konzerva)", "tuna in own juice (1 can)": "tuna v lastnem soku (1 konzerva)", "3 boiled eggs": "3 kuhana jajca", "Forgot password?": "Pozabljeno geslo?", "Type your email. We'll send you a link to set a new password.": "Vpiši e-pošto. Poslali ti bomo povezavo za novo geslo.", "Send link": "Pošlji povezavo", "Back to sign in": "Nazaj na prijavo", "Choose a new password (at least 8 characters).": "Izberi novo geslo (vsaj 8 znakov).", "New password": "Novo geslo", "Save password": "Shrani geslo", "Email sent. Open the link in it on this phone.": "E-pošta je poslana. Povezavo odpri na tem telefonu.", "Password saved": "Geslo shranjeno", "Rice cakes": "Riževi vaflji", "Honey": "Med", "Kefir": "Kefir", "Rice noodles (dry)": "Riževi rezanci (suhi)", "Rice, cooked (pouch)": "Riž, kuhan (vrečka)", "Frozen vegetables": "Zamrznjena zelenjava", "Tamari (gluten-free soy sauce)": "Tamari (sojina omaka brez glutena)", "Potatoes": "Krompir", "Corn (can)": "Koruza (konzerva)", "Chickpeas (can)": "Čičerika (konzerva)", "Rice milk": "Riževo mleko", "Fried eggs + rice cakes": "Pečena jajca + riževi vaflji", "Rice noodle box: chicken + vegetables": "Škatla z rezanci: piščanec + zelenjava", "Rice bowl: chicken, beans, corn": "Riževa skleda: piščanec, fižol, koruza", "Air-fryer tray: potatoes, chicken, vegetables": "Airfryer: krompir, piščanec, zelenjava", "No-cook box: rice cakes, tuna, cheese, vegetables": "Brez kuhanja: vaflji, tuna, sir, zelenjava", "Tuna with skyr + rice cakes": "Tuna s skyrom + riževi vaflji", "Rice cakes with cheese and honey + kefir": "Riževi vaflji s sirom in medom + kefir", "Boiled eggs + rice cakes + kefir": "Kuhana jajca + vaflji + kefir", "Chicken with fries and salad": "Piščanec s pomfrijem in solato", "Chicken in cream sauce with peas + rice noodles": "Piščanec v smetanovi omaki z grahom + rezanci", "Rice noodles with chicken": "Riževi rezanci s piščancem", "Chicken salad with beans + rice": "Piščančja solata s fižolom + riž", "Bolognese with rice noodles": "Bolonjska z riževimi rezanci", "Čevapčiči with fries and salad": "Čevapčiči s pomfrijem in solato", "1 more egg": "še 1 jajce", "coffee with rice milk": "kava z riževim mlekom", "small kefir": "mali kefir", "corn 50 g": "koruza 50 g", "chickpeas 80 g": "čičerika 80 g", "Breakfast · ~7:00": "Zajtrk · ~7:00", "To take along · midday": "S sabo · čez dan", "Snack · afternoon": "Prigrizek · popoldne", "Dinner · evening": "Večerja · zvečer", "Skyr cup": "Skyr lonček", "Creatine": "Kreatin", "every day": "vsak dan", "extra": "dodatno", "Park session": "Park", "Home session": "Doma", "Outside: pull-up + dip bars": "Zunaj: drog za zgibe + bradlja", "Pull-up bar outside, then inside": "Drog zunaj, potem notri", "Pull-ups": "Zgibi", "Chin-ups": "Zgibi s podprijemom", "Explosive jumps": "Eksplozivni skoki", "Dips": "Dipsi", "Bulgarian split squat": "Bolgarski počep", "Push-ups": "Sklece", "Nordic curl": "Nordijski upogib", "+15 kg": "+15 kg", "10 kg plate": "10 kg utež", "bodyweight": "lastna teža", "per leg": "na nogo", "top reached": "vrh dosežen", "2 pairs × 3 · ~25 min": "2 para × 3 · ~25 min", "Did you do every rep of every set?": "Si naredil vse ponovitve v vseh serijah?", "Yes, all reps": "Ja, vse", "Next time: +1 rep": "Naslednjič: +1 ponovitev", "Not all": "Ne vseh", "Next time: same reps": "Naslednjič: enake ponovitve", "Saved: +1 rep next time": "Shranjeno: naslednjič +1", "Saved: same reps next time": "Shranjeno: naslednjič enako", "Do the pair back to back, then rest. 3 rounds.": "Par naredi zaporedoma, nato počitek. 3 krogi.", "Tick only if you did every rep: then the next session gets +1 rep. Missed reps = same reps next time.": "Obkljukaj z Ja samo, če si naredil vse: naslednjič +1 ponovitev. Sicer enako.", "Not the day before a match.": "Ne dan pred tekmo.", "not logged": "ni vpisano", "Back to today": "Nazaj na danes", "Answer": "Odgovor", "{0} d late": "{0} dni zamude", "due today": "na vrsti danes", "due {0}": "na vrsti {0}", "done today": "narejeno danes", "This month": "Ta mesec", "Nothing logged yet": "Še nič vpisano",
  "{0} kcal over": "{0} kcal preveč", "{0} kcal under": "{0} kcal premalo", "Right on target": "Točno na cilju", "Days logged: {0} · {1} kcal": "Vpisanih dni: {0} · {1} kcal",
  "Finished days only (today counts from tomorrow), and only days with something logged. Target {0} kcal a day.": "Samo končani dnevi (današnji šteje od jutri) in samo dnevi z vpisom. Cilj {0} kcal na dan.", "What was it? (optional)": "Kaj je bilo? (neobvezno)", "Sweets": "Sladkarije", "Grams eaten": "Pojedeni grami",
  "Protein per 100 g (optional)": "Beljakovine na 100 g (neobvezno)", "Added {0} kcal": "Dodano {0} kcal", "Couldn't save": "Ni se shranilo", "Deleted": "Izbrisano", "{0} g · {1} kcal per 100 g": "{0} g · {1} kcal na 100 g",
  "Muesli with milk": "Musli z mlekom", "Bolognese with pasta": "Bolonjska s testeninami", "Bolognese with fries": "Bolonjska s pomfrijem", "Chicken with fries": "Piščanec s pomfrijem", "Čevapčiči with fries": "Čevapčiči s pomfrijem",
  "Salad (lettuce, tomato, oil)": "Solata (solata, paradižnik, olje)", "+ 4 eggs": "+ 4 jajca", "+ tuna in oil (small can)": "+ tuna v olju (mala)", "+ tuna in own juice (can)": "+ tuna v lastnem soku", "+ chicken 200 g": "+ piščanec 200 g", "+ beans (1 can)": "+ fižol (1 konzerva)", "+ skyr (1 cup)": "+ skyr (1 lonček)",
  "Coach plan for today": "Današnji načrt trenerja", "Month plan": "Mesečni načrt", "Today's plan": "Današnji načrt", "‹ Today's plan": "‹ Današnji načrt", "↻ Swap": "↻ Zamenjaj", "I ate this": "To sem pojedel", "✓ Eaten · undo": "✓ Pojedeno · razveljavi",
  "Ate something else?": "Si pojedel kaj drugega?", "Sweets or extra food: grams + kcal": "Sladkarije ali dodatna hrana: grami + kcal",
  "First meal · ~15:00": "Prvi obrok · ~15:00", "Second meal · ~18:00": "Drugi obrok · ~18:00", "Last meal · ~21:00": "Zadnji obrok · ~21:00",
  "Every day starts with muesli, milk + skyr at ~15:00. Tap a day to see the amounts.": "Vsak dan se začne z muslijem, mlekom + skyrom ob ~15:00. Tapni dan za količine.",
  "Muesli, milk + skyr": "Musli, mleko + skyr", "Tuna & bean salad": "Solata s tuno in fižolom", "Chicken & bean salad": "Solata s piščancem in fižolom", "Chicken & egg salad": "Solata s piščancem in jajci", "Egg salad + skyr": "Solata z jajci + skyr",
  "Bolognese with fries + skyr": "Bolonjska s pomfrijem + skyr", "Čevapčiči with fries + skyr": "Čevapčiči s pomfrijem + skyr",
  "↻ Student meal": "↻ Študentski bon", "↻ Back to plan": "↻ Nazaj na načrt", "Any time today": "Kadarkoli danes", "Skyr today: {0} g": "Skyr danes: {0} g", "I ate it": "Pojedel sem", "Skyr {0} g": "Skyr {0} g",
  "Plan: {0} kcal · {1} g protein, about 100 kcal left for cooking oil and extras.": "Načrt: {0} kcal · {1} g beljakovin, ~100 kcal ostane za olje pri kuhanju in malenkosti.",
  "* Estimate: bolognese, minced meat and the kebab have no exact label.": "* Ocena: bolonjska, mleto meso in kebab nimajo točne etikete.",
  "Every day starts with muesli and milk at ~15:00. Tap a day to see the amounts.": "Vsak dan se začne z muslijem in mlekom ob ~15:00. Tapni dan za količine.",
  "Air-fry 500 g raw chicken: half for each meal.": "V cvrtniku speci 500 g surovega piščanca: pol za vsak obrok.", "Bolognese day: weigh 300 g in your bowl.": "Dan bolonjske: v skledo stehtaj 300 g.",
  "Air-fry 1 pack of čevapčiči (480 g): half for each meal.": "V cvrtniku speci 1 paket čevapčičev (480 g): pol za vsak obrok.", "Air-fry 250 g raw chicken for the evening.": "V cvrtniku speci 250 g surovega piščanca za zvečer.",
  "Student meal: chicken kebab": "Študentski bon: piščančji kebab", "Chicken, fries + salad": "Piščanec, pomfri + solata", "Čevapčiči with salad": "Čevapčiči s solato", "Bolognese, cooked": "Bolonjska, kuhana", "Chicken kebab (student meal)": "Piščančji kebab (bon)",
  "+ 4 boiled eggs (only if you have them)": "+ 4 kuhana jajca (samo če jih imaš)", "4 boiled eggs": "4 kuhana jajca", "Skyr today: 1 cup (300 g)": "Skyr danes: 1 lonček (300 g)", "Skyr today: {0} cups ({1} g)": "Skyr danes: {0} lončka ({1} g)",
  "Skyr: 1 cup": "Skyr: 1 lonček", "Skyr: {0} cups": "Skyr: {0} lončka", "Chicken salad": "Piščančja solata",
  "Party today? One tap for all of it": "Danes zabava? En tap za vse", "Light party": "Mala zabava", "Normal party": "Običajna zabava", "Big party": "Velika zabava", "Estimate for the whole party": "Ocena za celo zabavo",
  "Party tonight: no last meal from the plan.": "Zvečer zabava: brez zadnjega obroka iz načrta.", "Eat the first meal and skyr as usual.": "Prvi obrok in skyr kot običajno.",
  "{0} things the coach still needs": "Trener še potrebuje: {0}", "For your coach": "Za trenerja", "Nothing needed right now.": "Trenutno ni nič potrebno.", "Week": "Teden", "Month": "Mesec", "Undo": "Razveljavi",
  "Change meal": "Zamenjaj obrok", "any time": "kadarkoli", "{0} g chicken (air fryer)": "{0} g piščanca (cvrtnik)", "{0} g čevapčiči (air fryer)": "{0} g čevapčičev (cvrtnik)", "bolognese: {0} g per bowl": "bolonjska: {0} g na skledo",
  "Party tonight": "Zvečer zabava", "no last meal": "brez zadnjega obroka", "Party": "Zabava", "Other food": "Druga hrana", "Party today": "Danes zabava", "One tap for everything at the party. Tonight's last meal is dropped.": "En tap za vse na zabavi. Zadnji obrok odpade.",
  "Food plan": "Prehrana", "Workout": "Trening", "Chicken salad": "Piščančja solata",
  "Strength": "Moč", "Sprints": "Šprinti", "Strength A": "Moč A", "Strength B": "Moč B", "4 pairs · ~45 min": "4 pari · ~45 min", "rest {0}": "počitek {0}", "10 s / 50 s × 8 · ~20 min": "10 s / 50 s × 8 · ~20 min", "Own HIIT timer": "Lasten HIIT časovnik",
  "Jumps with 10–15 kg": "Skoki z 10–15 kg", "Jumps, bodyweight, max height": "Skoki brez uteži, max višina", "Pull-ups": "Zgibi (nadprijem)", "Bulgarian split squat, weighted": "Bolgarski počep z utežmi", "Dips": "Dipi", "Chin-ups": "Zgibi (podprijem)", "Nordic curl": "Nordijski upogib",
  "Every jump = max height. Stop the set when jumps get lower.": "Vsak skok = max višina. Ko skoki padejo, zaključi serijo.", "Add the backpack to pull-ups, chin-ups, dips and push-ups once you pass the top of the reps.": "Ko presežeš zgornje število ponovitev, dodaj nahrbtnik.",
  "Not the day before a match. Train after your first meal.": "Ne dan pred tekmo. Treniraj po prvem obroku.", "8 × 10 s all-out / 50 s easy, after the 10-min warm-up. Run, bike or stairs.": "8 × 10 s na polno / 50 s lahkotno, po 10-min ogrevanju. Tek, kolo ali stopnice.",
  "beans (1 can)": "fižol (1 konzerva)", "peas 100 g": "grah 100 g", "ketchup 30 g": "kečap 30 g", "Ketchup": "Kečap", "Peas (Freshona can, drained)": "Grah (konzerva, odcejen)", "Cream sauce with peas": "Smetanova omaka z grahom", "cream sauce with peas": "smetanova omaka z grahom",
  "Chicken with fries": "Piščanec s pomfrijem", "Quick: skyr + muesli": "Hitro: skyr + musli", "Quick: toast with pâté, cheese, salami": "Hitro: toast s pašteto, sirom, salamo", "Nixe tuna pâté": "Nixe tunina pašteta", "Cheese (slices)": "Sir (rezine)", "Salami": "Salama", "Pizza + cheese + dry salami": "Pica + sir + suha salama", "Pizza": "Pica", "Dry salami": "Suha salama", "Hazelnut rolls": "Lešnikove rolice",
  "Photo: plate on the scale, or a label": "Fotka: krožnik na tehtnici ali etiketa", "Type it in": "Vpiši ročno", "Save for next time": "Shrani za naslednjič", "Reading the photo…": "Berem fotko…", "This takes a few seconds.": "To traja nekaj sekund.",
  "Read from the label": "Prebrano z etikete", "Estimate from the photo": "Ocena s fotke", "sure": "zanesljivo", "fairly sure": "kar zanesljivo", "not sure": "ni zanesljivo", "Name": "Ime", "Grams": "Grami", "Protein": "Beljakovine",
  "The free AI is busy. Try again in a minute.": "Brezplačni AI je zaseden. Poskusi čez minuto.", "⚡ Energy biscuits (Rico), 1 pack": "⚡ Energijski piškoti (Rico), 1 paket",
  "Ideas": "Ideje", "Brain dump": "Brain dump", "Notes": "Zapiski", "AI ideas & tools": "AI ideje in orodja", "Section": "Razdelek", "Nothing here yet. Tap + to write it down, or tell Claude.": "Tu še ni ničesar. Tapni +, da zapišeš, ali povej Claudu.", "Idea": "Ideja", "New idea": "Nova ideja", "Edit idea": "Uredi idejo", "Idea saved": "Ideja shranjena", "Idea deleted": "Ideja izbrisana",
  "No ideas yet. Tap + to write one down, or tell the assistant.": "Še ni idej. Tapni +, da jo zapišeš, ali jo povej pomočniku.",
  "Expense": "Strošek", "Workout": "Trening", "HIIT preset": "HIIT nastavitev", "Car history": "Zgodovina avta", "Car detail": "Podatek o avtu",
  "Cancel": "Prekliči", "Saving…": "Shranjujem…", "Not saved": "Ni shranjeno", "Or say what to change.": "Ali povej, kaj naj popravim.",
  "done": "opravljeno", "not done": "ni opravljeno", "Saved, but {0} couldn't be saved": "Shranjeno, a {0} ni bilo mogoče shraniti",
  "I couldn't tell which item you meant": "Nisem vedel, kateri vnos misliš", "That can only be added or deleted": "To se lahko samo doda ali izbriše",
  "An event needs a title and a day": "Dogodek potrebuje naslov in dan", "A to-do needs a title": "Opravilo potrebuje naslov", "I need an amount": "Potrebujem znesek",
  "I need the workout details": "Potrebujem podrobnosti treninga", "I need the work and rest seconds and the rounds": "Potrebujem sekunde dela in počitka ter število krogov",
  "Add a car first": "Najprej dodaj avto", "I couldn't tell which part of the car": "Nisem vedel, kateri del avta", "I need the new value": "Potrebujem novo vrednost",
  "I couldn't tell which car detail": "Nisem vedel, kateri podatek o avtu", "I need the item name": "Potrebujem ime izdelka", "I need the idea": "Potrebujem idejo",
  "Suggested reply": "Predlog odgovora", "Copy": "Kopiraj", "Draft is in Gmail": "Osnutek je v Gmailu", "Remove": "Odstrani", "Tap again to remove": "Tapni še enkrat za odstranitev",
  "Reply copied": "Odgovor kopiran", "Could not copy": "Kopiranje ni uspelo", "Removed from Inbox": "Odstranjeno iz pošte", "Could not remove": "Odstranitev ni uspela",
  "Work": "Delo", "‹ Work": "‹ Delo", "Checked {0}": "Preverjeno {0}", "In progress": "V teku", "Missing {0}": "Manjka {0}", "All there": "Vse imam", "{0} to call": "Za klic: {0}",
  "No customers to call.": "Ni strank za klic.", "Call {0}": "Pokliči {0}", "Still missing": "Še manjka", "Nothing, you have everything.": "Nič, vse imaš.",
  "Already have": "Že imam", "Open lead": "Odpri lead", "Sold": "Prodano", "Not interested": "Ne želi", "Tap again: remove": "Tapni še enkrat: odstrani", "Removed. Claude will mark it in the lead at the next check.": "Odstranjeno. Claude bo ob naslednjem pregledu v leadu označil »Ne želi«.", "Tap again: sold": "Tapni še enkrat: prodano", "Sign out": "Odjava", "Notes": "Opombe", "Dictate {0}": "Nareki {0}", "Copy": "Kopiraj", "Copied": "Kopirano", "Microphone: {0}": "Mikrofon: {0}", "Prepare sale": "Pripravi prodajo", "Send SMS": "Pošlji SMS", "No answer: SMS": "Ni se oglasil: SMS", "SMS after sale": "SMS po prodaji", "Call back at": "Pokličem ob", "Move call": "Prestavi klic", "When will you call?": "Kdaj boš poklical?", "Pick a day and time": "Izberi dan in uro", "Call moved to {0}": "Klic prestavljen na {0}", "Prepare sale: {0}": "Pripravi prodajo: {0}", "Copied. Paste it in the Claude chat and send.": "Kopirano. Prilepi v pogovor s Claude in pošlji.", "Sale requested. Send the copied text in the Claude chat if you haven't.": "Prodaja naročena. Če še nisi, pošlji kopirano besedilo v pogovor s Claude.", "Sale will be prepared at the next check.": "Prodajo pripravim ob naslednjem pregledu.", "Sale prepared {0}. Finish it on the computer.": "Prodaja pripravljena {0}. Dokončaj jo na računalniku.",
  "Couldn't read: {0}": "Ni bilo mogoče prebrati: {0}", "Search on Mimovrste": "Poišči na Mimovrste",

  // Lidl Plus import
  "New Lidl receipts · who pays?": "Novi računi Lidl · kdo plača?", "Lidl Plus checked {0}": "Lidl Plus preverjen: {0}",
  "Lidl Plus import failed: {0}": "Uvoz iz Lidl Plus ni uspel: {0}", "Who pays?": "Kdo plača?", "Only {0}": "Samo {0}",
  "Tap again to skip (already logged)": "Tapni še enkrat za preskok (že vpisano)", "Skip, already logged": "Preskoči, že vpisano",
  "Saved for {0} · {1}": "Shranjeno za {0} · {1}", "Skipped": "Preskočeno",
};
