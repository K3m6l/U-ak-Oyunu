// Kariyer: para, sahip olunan uçaklar, kayıt (localStorage).
import { state } from "../core/state.js";
import { AIRCRAFT } from "../aircraft/catalog.js";

/* --- KARİYER & EKONOMİ DURUMU --- */
let career = {
  money: 5000,
  unlocked: ['sport'],
  completed: {},
  selected: 'sport'
};
try {
  const saved = JSON.parse(localStorage.getItem('gokova_career_v2') || 'null');
  if (saved && typeof saved.money === 'number') {
    career = {
      ...career,
      ...saved
    };
    if (!Array.isArray(career.unlocked)) career.unlocked = ['sport'];
    if (!career.unlocked.includes('sport')) career.unlocked.unshift('sport');
    if (!career.completed || typeof career.completed !== 'object') career.completed = {};
  }
} catch (e) {}
function saveCareer() {
  try {
    localStorage.setItem('gokova_career_v2', JSON.stringify(career));
  } catch (e) {}
}
state.selectedAircraft = 0;
state.previewAircraft = 0;
function ownedIndex() {
  const i = AIRCRAFT.findIndex(a => a.id === career.selected);
  return i >= 0 && career.unlocked.includes(AIRCRAFT[i].id) ? i : 0;
}
function setActivePlane(idx) {
  state.selectedAircraft = idx;
  career.selected = AIRCRAFT[idx].id;
  saveCareer();
}
export { career, ownedIndex, saveCareer, setActivePlane };
