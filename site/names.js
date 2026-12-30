// First names from the Polish name-day calendar. The word itself is the last name.
// The word picks its first name, so everybody sees the same person. Changing these lists renames everyone, also in the hall.
import { fate } from "./sha256.js";

const WOMEN = `Grażyna Bożena Halina Danuta Jadwiga Krystyna Zdzisława Wiesława Bogumiła Genowefa Stanisława Kunegunda Pelagia Eulalia Leokadia Bronisława
Czesława Mieczysława Władysława Wanda Irena Teresa Urszula Zofia Barbara Elżbieta Małgorzata Agnieszka Beata Renata Iwona Jolanta Mariola Violetta Aldona Bernadeta
Brygida Cecylia Celina Dobrosława Dorota Edyta Eugenia Felicja Filomena Franciszka Gertruda Gizela Gabriela Helena Henryka Hildegarda Honorata Hortensja Ildefonsa Izabela
Jagoda Janina Józefa Judyta Kazimiera Klementyna Klotylda Konstancja Kornelia Lucyna Ludmiła Ludwika Łucja Marianna Marcelina Marzena Matylda Melania Michalina Mirosława
Natalia Nepomucena Oktawia Olimpia Otylia Paulina Petronela Prakseda Regina Rozalia Róża Sabina Salomea Scholastyka Seweryna Stefania Sylwia Tekla Teodora Telimena
Walentyna Waleria Weronika Wiktoria Wincentyna Zenobia Zuzanna Zyta Żaneta Żywia`.split(/\s+/);
const MEN = `Zdzisław Wiesław Mieczysław Czesław Bogusław Bogumił Bożydar Zbigniew Zenon Zygmunt Kazimierz Stanisław Bronisław Władysław Wacław Wojciech
Janusz Mirosław Ryszard Waldemar Sławomir Jarosław Lech Leszek Lesław Eugeniusz Edward Edmund Tadeusz Henryk Heronim Hieronim Hipolit Hilary Horacy Ignacy
Ildefons Izydor Jacek Józef Julian Justyn Kacper Kajetan Kleofas Klemens Konstanty Kryspin Krzysztof Ksawery Lubomir Lucjan Ludwik Maciej Makary Marceli
Marian Maurycy Melchior Metody Mścisław Narcyz Nepomucen Nikodem Norbert Olgierd Onufry Pafnucy Pankracy Paweł Piotr Polikarp Prosper Przemysław Protazy Rajmund
Remigiusz Roch Roman Rudolf Saturnin Serafin Serwacy Seweryn Sobiesław Stefan Sylwester Szczepan Szymon Światopełk Telesfor Teodor Teofil Tomasz Tymoteusz Tytus
Walenty Walerian Wawrzyniec Wenancjusz Wiktor Wincenty Wit Witold Włodzimierz Zachariasz Zenobiusz Ziemowit Zefiryn Żegota Alojzy Ambroży Anatol Apolinary Arkadiusz Atanazy
Augustyn Baltazar Barnaba Bartłomiej Bazyli Błażej Bolesław Bonawentura Bonifacy Cezary Cyprian Cyryl Damazy Dionizy Dobromir Donat Erazm Euzebiusz Fabian Feliks Ferdynand Florian Fryderyk Gerwazy Gracjan Grzegorz`.split(/\s+/);

const known = new Map();
/** The first name and whether it is a woman's. A last name that ends in "a" belongs to a woman more often. */
export function person(word) {
  if (!known.has(word)) {
    const luck = fate(`imię ${word}`), isWoman = luck() < (word.endsWith("a") ? 0.7 : 0.45), names = isWoman ? WOMEN : MEN;
    known.set(word, { first: names[Math.floor(luck() * names.length)], isWoman });
  }
  return known.get(word);
}
export const lastName = (word) => word.charAt(0).toUpperCase() + word.slice(1);
export const fullName = (word) => `${person(word).first} ${lastName(word)}`;
/** The name for the page, with the first name in a thinner font. */
export function nameTag(word) {
  const tag = document.createElement("span"), first = document.createElement("span");
  first.className = "first"; first.textContent = person(word).first; tag.append(first, ` ${lastName(word)}`);
  return tag;
}

const parent = (parents, isWoman) => parents?.find((word) => person(word).isWoman === isWoman);
/** The line under a name. A woman comes from her mother's house, and a man just comes. */
export function origin(word, parents) {
  const mother = person(word).isWoman && parent(parents, true);
  return mother ? `z domu ${lastName(mother)}` : "";
}
const strong = (text) => { const tag = document.createElement("b"); tag.textContent = text; return tag; };
export const mutantTitle = (word) => `${person(word).isWoman ? "mutantka" : "mutant"} ze Spychowa`;
/** Who took the place of `gone`, as pieces for the page. "Po kądzieli" is the mother's side and "po mieczu" the father's. */
export function heirLine(gone, baby, parents, isMutant) {
  const mother = parent(parents, true), father = parent(parents, false), line = [`Na ${person(gone).isWoman ? "jej" : "jego"} miejsce ${person(baby).isWoman ? "wlazła" : "wlazł"} ${isMutant ? `${mutantTitle(baby)}, ` : ""}`, strong(fullName(baby))];
  if (mother && father) line.push(", po\u00a0kądzieli z\u00a0domu ", strong(lastName(mother)), ", a\u00a0po\u00a0mieczu ", strong(lastName(father)));
  return [...line, "."];
}
/** A line of a poem with the names of the family set apart. */
export function markNames(text, parents, babies) {
  const kinds = new Map([...parents.map((w) => [lastName(w), "parent"]), ...babies.map((w) => [lastName(w), "baby"])]);
  return text.split(/(\p{L}+)/u).map((piece) => {
    if (!kinds.has(piece)) return piece;
    const tag = document.createElement("em"); tag.className = kinds.get(piece); tag.textContent = piece;
    return tag;
  });
}
