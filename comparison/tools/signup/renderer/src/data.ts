import p1 from "./assets/img/p1.jpg";
import p2 from "./assets/img/p2.jpg";
import p3 from "./assets/img/p3.jpg";
import p4 from "./assets/img/p4.jpg";
import p5 from "./assets/img/p5.jpg";
import p6 from "./assets/img/p6.jpg";
import p7 from "./assets/img/p7.jpg";
import p8 from "./assets/img/p8.jpg";
import p9 from "./assets/img/p9.jpg";
import p10 from "./assets/img/p10.jpg";
import p11 from "./assets/img/p11.jpg";
import p12 from "./assets/img/p12.jpg";

export const IMG = { p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12 };
export type ImgKey = keyof typeof IMG;

/** Photos for feeds, moments, listings */
export const PHOTOS: string[] = [p5, p7, p8, p6, p11, p12, p3, p1, p6, p4, p9, p2];

// face crop helper: returns background-size / position to centre a face
function crop(img: string, fx: number, fy: number, s: number) {
  const h = 1.3333 * s;
  const px = ((fx * s - 0.5) / (s - 1)) * 100;
  const py = ((fy * h - 0.5) / (h - 1)) * 100;
  return { img, size: `${s * 100}% auto`, pos: `${px}% ${py}%` };
}

export const FACES = [
  crop(p9, 0.61, 0.19, 3.2), // 0 Amina
  crop(p2, 0.35, 0.31, 3), // 1 Ibrahim
  crop(p1, 0.385, 0.52, 3), // 2 Hauwa
  crop(p4, 0.68, 0.34, 3), // 3 Sani
  crop(p6, 0.46, 0.47, 3), // 4 Zainab
  crop(p2, 0.7, 0.34, 3), // 5 Chidi
  crop(p3, 0.59, 0.36, 4), // 6 Blessing
  crop(p3, 0.44, 0.4, 4), // 7 Maryam
];

export interface Person {
  n: number; // face index
  name: string;
  handle: string;
  dept: string;
  lvl: string;
}
export const PEOPLE: Person[] = [
  { n: 0, name: "Amina Bello", handle: "amina.b", dept: "Mass Communication", lvl: "300L" },
  { n: 1, name: "Ibrahim Musa", handle: "ibro_m", dept: "Computer Science", lvl: "200L" },
  { n: 2, name: "Hauwa Yusuf", handle: "hauwa.y", dept: "Nursing Science", lvl: "400L" },
  { n: 3, name: "Sani Garba", handle: "sanigarba", dept: "Economics", lvl: "300L" },
  { n: 4, name: "Zainab Aliyu", handle: "zee.aliyu", dept: "Law", lvl: "100L" },
  { n: 5, name: "Chidi Okafor", handle: "chidi.o", dept: "Biochemistry", lvl: "200L" },
  { n: 6, name: "Blessing Eze", handle: "blessing.e", dept: "Accounting", lvl: "300L" },
  { n: 7, name: "Maryam Isa", handle: "maryam.isa", dept: "Microbiology", lvl: "400L" },
];

export const ME = PEOPLE[1];
