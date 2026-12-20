import { allPlaces, education, productionWork, skillGroups, type Entry } from './resume';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const startMonth = (period: string) => {
  const [mon, year] = period.split('–')[0].trim().split(' ');
  const y = Number(year);
  return Number.isFinite(y) ? y * 12 + Math.max(0, MONTHS.indexOf((mon ?? '').toLowerCase().slice(0, 3))) : 0;
};

export type WorkItem = Entry & { city: string; place: number; color: string };

/** Every job / internship / client project, newest first, with the map place it belongs to. */
export const work: WorkItem[] = allPlaces
  .flatMap((p, place) => p.entries.map((e) => ({ ...e, city: p.city, place, color: p.color })))
  .filter((e) => !/B\.E\.|Secondary|Side project/.test(e.title))
  .sort((a, b) => startMonth(b.period) - startMonth(a.period));

/** Education with its place index on the map. */
export const educationItems = education.map((e) => {
  const place = allPlaces.findIndex((p) => p.entries.some((x) => x.org.includes(e.org.split(',')[0].split('·').pop()!.trim())));
  return { ...e, place, color: place >= 0 ? allPlaces[place].color : '#fff' };
});

/** Production work, linked to the place where it was built. */
export const projectItems = productionWork.map((p) => ({ ...p, place: allPlaces.findIndex((x) => (/Navy/.test(p.title) ? x.id === 'mumbai' : x.id === 'ahmedabad')) }));

/** Which places used a skill (for "fly to where I used it"). */
export function placesForSkill(skill: string) {
  const key = skill.toLowerCase().split(/[ /(]/)[0];
  return allPlaces.map((p, i) => ({ p, i })).filter(({ p }) => p.skills.some((s) => s.toLowerCase().includes(key))).map(({ i }) => i);
}

export const allSkills = skillGroups.flatMap((g) => g.items);
