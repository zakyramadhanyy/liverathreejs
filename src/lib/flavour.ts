// Puts one flavour on the page: words, pictures, colours, and the address, so a link keeps the choice.
import { gallery } from '../content/gallery';
import { order } from '../content/product';
import { first, flavourOf, picture, pillsOf, themeOf, wordsOf, type Flavour, type Ingredient, type Word } from '../content/flavours';

const root = document.documentElement;
const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const radios = all<HTMLInputElement>('.flavours input');

export const asked = () => flavourOf(new URLSearchParams(location.search).get('rasa')) ?? first;

/** Makes a row of `count` children by copying or removing its first ones. */
function fit(row: HTMLElement, selector: string, count: number) {
  const items = [...row.querySelectorAll<HTMLElement>(selector)];
  while (items.length > count) items.pop()!.remove();
  while (items.length < count) {
    const copy = items[0]!.cloneNode(true) as HTMLElement;
    copy.removeAttribute('style');
    items.at(-1)!.after(copy);
    items.push(copy);
  }
  return items;
}

function show(image: HTMLImageElement, src: string) {
  if (image.getAttribute('src') !== src) image.src = src;
}

export function dress(flavour: Flavour) {
  const words = wordsOf(flavour);
  for (const el of all('[data-f]')) {
    const text = words[el.dataset.f as Word];
    if (el.textContent === text) continue;
    el.textContent = text;
    el.animate([{ opacity: 0, filter: 'blur(6px)' }, { filter: 'blur(0)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700, easing: 'ease-out' });
  }
  for (const el of all('[data-f-label]')) el.setAttribute('aria-label', words.bottle);
  for (const el of all<HTMLAnchorElement>('[data-order-bottle]')) el.href = order.bottle(words.name);

  const figures = fit(document.querySelector('.slides')!, 'figure', gallery.length);
  const thumbs = fit(document.querySelector('[data-thumbs]')!, 'img', gallery.length) as HTMLImageElement[];
  gallery.forEach((slide, i) => {
    const image = figures[i]!.querySelector('img')!, caption = figures[i]!.querySelector('figcaption')!;
    show(image, slide.src);
    image.alt = slide.alt;
    caption.hidden = !slide.name;
    caption.children[0]!.textContent = slide.name;
    caption.children[1]!.textContent = slide.line;
    show(thumbs[i]!, slide.src);
  });
  for (const image of all<HTMLImageElement>('[data-still]')) show(image, picture(flavour, image.dataset.still!));
  show(document.querySelector<HTMLImageElement>('.poster')!, picture(flavour, 'poster'));
  const pills = pillsOf(flavour);
  fit(document.querySelector('.pills')!, 'li', pills.length).forEach((li, i) => (li.textContent = pills[i]!));

  // line drawings of fruit that is not in every flavour
  for (const el of document.querySelectorAll<SVGElement>('[data-i]')) el.toggleAttribute('data-off', !flavour.ingredients.includes(el.dataset.i as Ingredient));

  for (const [name, value] of themeOf(flavour)) root.style.setProperty(name, value);
  root.style.setProperty('--kulit', `url('${picture(flavour, 'kulit')}')`);
  for (const radio of radios) {
    radio.checked = radio.value === flavour.id;
    if (!radio.checked) continue;
    // on a phone the row scrolls: keep the chosen one in view
    const row = radio.closest<HTMLElement>('.row')!, chip = radio.parentElement!;
    row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
  }
}

/** Remembers the choice in the address without adding a step to the back button. */
export function remember(flavour: Flavour) {
  const url = new URL(location.href);
  if (flavour === first) url.searchParams.delete('rasa');
  else url.searchParams.set('rasa', flavour.id);
  history.replaceState(history.state, '', url);
}

export function onPick(pick: (flavour: Flavour) => void) {
  for (const radio of radios) radio.addEventListener('change', () => radio.checked && pick(flavourOf(radio.value)!));
}
