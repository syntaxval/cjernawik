// "Brzechwa cieciom": the night porter tells in verse who found whom in the dark.
// Nobody knows the grammar of these names, so they are never inflected, and the verbs are in the present tense.
let last = [];
/** Picks something that was not used in the last few poems. */
function pick(list) {
  const fresh = list.filter((one) => !last.includes(one)), from = fresh.length ? fresh : list, one = from[Math.floor(Math.random() * from.length)];
  last = [...last, one].slice(-14);
  return one;
}
const big = (word) => word[0].toUpperCase() + word.slice(1);

// A and B are the parents.
const OPENINGS = [
  ["W środku nocy, za trzepakiem,", "gdzie ślimak śpi ze ślimakiem,", "A szepcze: „Chodźże bliżej!”", "B na to: „Trochę niżej!”"],
  ["Cieć w stróżówce chrapie srodze,", "mysz mu tańczy po podłodze,", "a tymczasem pod schodami", "A i B są już sami."],
  ["Już latarnia ledwo mruga,", "noc jest ciemna, noc jest długa.", "A patrzy, B wzdycha,", "a noc robi się mniej cicha."],
  ["Po kałuży księżyc pływa,", "a pod blokiem ktoś się kiwa.", "To nie duchy, nie złodzieje:", "A i B! Co się dzieje?"],
  ["Coś zgrzytnęło przy piwnicy,", "śmiech się niesie po ulicy.", "A gasi lampę w sieni,", "B strasznie się rumieni."],
  ["Schną na strychu kalesony,", "księżyc gapi się speszony,", "bo tam A i B społem", "robią coś pod starym stołem."],
  ["Stoi winda pod piętrami,", "cieć ją szturcha obcęgami,", "a w tej windzie, proszę pana,", "A i B aż do rana."],
];
const NIGHTS = [
  ["Trzeszczy tapczan, brzęczą szklanki,", "w oknach tańczą dwie firanki."],
  ["Sąsiad puka szczotką w ścianę:", "„Dajcie spać! Mam jutro zmianę!”"],
  ["Co się działo, nie wypada", "mówić. Wie to pół sąsiada."],
  ["Nagle łup! I nagle trzask!", "Już jest widno, już jest brzask."],
  ["Pies zaszczekał, kot się speszył,", "tylko cieć się w wąsy cieszył."],
];
// A baby's name ends the first line. The second line rhymes with the ending of the name.
const ARRIVALS = [["Rano z pieluch patrzy X,", "Rano w wiadrze siedzi X,", "O poranku wrzeszczy X,"], ["a tuż obok leży X,", "z drugiej strony pełznie X,", "a spod kołdry zerka X,"]];
const RHYMES = [
  [/uś$/, ["goły zad i goły brzuś."]],
  [/[yi]ś$/, ["zły i kudłaty jak ryś.", "i chce piwa jeszcze dziś."]],
  [/uch$/, ["mała głowa, wielki brzuch.", "w jednym uchu kurz i puch.", "co ma apetyt za dwóch."]],
  [/ucha$/, ["i nikogo się nie słucha.", "a pielucha już nie sucha."]],
  [/ek$/, ["gębę ma jak pomidorek.", "w garści trzyma już kufelek."]],
  [/ak$/, ["gęba krzywa, uszy wspak.", "wszystko robi byle jak."]],
  [/uk$/, ["a łeb pusty: puk, puk, puk.", "gdzie się ruszy, tam jest huk."]],
  [/[yi]k$/, ["jeden krzyk i jeden ryk.", "i od razu w nogi, myk!"]],
  [/ol$/, ["w jednej ręce parasol.", "i od progu krzyczy: „Gol!”"]],
  [/oń$/, ["a od pieluch idzie woń.", "uszy wielkie ma jak słoń."]],
  [/ul$/, ["a ma minę niczym król.", "w brzuchu brzęczy niby ul."]],
  [/ula$/, ["okrągłe to jak cebula.", "nie chodzi, tylko się kula."]],
  [/ela$/, ["i drze się jak cała kapela.", "i pyta, czy dziś niedziela."]],
  [/ała$/, ["a gęba w kaszy jest cała.", "goła pupa, mina śmiała."]],
  [/acz$/, ["w dzień jest wrzask, a w nocy płacz."]],
  [/arz$/, ["w dżemie nos i w dżemie twarz.", "i od razu: „Co mi dasz?”"]],
  [/ota$/, ["i już ciągnie za wąs kota.", "w głowie psota i głupota."]],
  [/isko$/, ["śmierdzi z daleka i blisko.", "i zeżarło nam już wszystko."]],
  [/ajda$/, ["krzywe nogi, ale frajda!"]],
  [/ęga$/, ["i po kiełbasę już sięga."]],
  [/ajło$/, ["co pół kuchni rozwalajło."]],
  [/unia$/, ["wypisz, wymaluj: babunia."]],
  [/usia$/, ["wąsy ma jak u dziadusia."]],
  [/oł$/, ["trochę diabeł, trochę anioł."]],
  [/un$/, ["całkiem jakby strzelił piorun."]],
];
// For the other endings the name stands in front, and the lines rhyme with each other.
const PLAIN = [
  ["X śpi z palcem w nosie", "i śni o kaszy w bigosie."], ["X leży na dywanie", "i od razu chce śniadanie."], ["X gryzie nogę stoła", "i na ciecia „mamo” woła."],
  ["X ma dwa zęby z przodu", "i dzwoni nimi z głodu."], ["X siedzi już na szafie", "i oblicza, w co utrafi."],
];
const MORALS = [
  ["Stąd nauka jest dla cieci:", "gasisz światło, będą dzieci."],
  ["Cieć zapisał w swym zeszycie:", "„Trzecia w nocy. Nowe życie.”"],
  ["Cieć pokręcił tylko głową:", "„Trzeba kupić miotłę nową.”"],
  ["Morał krótki dla was, ciecie:", "w nocy nikt nie śpi na świecie."],
  ["A cieć bierze wiadro, szmatę:", "„Znowu sprzątać tę komnatę!”"],
];

function birth(word, i) {
  const rhymes = RHYMES.find(([ending]) => ending.test(word))?.[1];
  const lines = rhymes ? [pick(ARRIVALS[i]), pick(rhymes)] : pick(PLAIN);
  return lines.map((line) => line.replace("X", big(word)));
}
/** A poem about a couple and its two babies: a title and stanzas of lines. */
export function poem([a, b], babies) {
  const name = (line) => line.replace(/(?<!\p{L})[AB](?=[ !])/gu, (one) => big(one === "A" ? a : b));
  const opening = pick(OPENINGS).map(name), [first, second] = babies.map(birth);
  if (/^\p{Ll}/u.test(second[0])) first[1] = first[1].replace(/\.$/, ","); // The sentence goes on.
  return { title: `${big(a)} i ${big(b)}`, stanzas: [[...opening, ...pick(NIGHTS)], [...first, ...second], pick(MORALS)] };
}
