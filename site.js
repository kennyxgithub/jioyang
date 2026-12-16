'use strict';

const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const links = [...nav.querySelectorAll('a')];
const topbar = document.querySelector('.topbar');
const sections = links.map(link => document.querySelector(link.hash));

function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  if (open) links[0].focus({ preventScroll: true });
}

menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (nav.classList.contains('open') && !menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!topbar.contains(event.target) && nav.classList.contains('open')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const smallScreen = matchMedia('(max-width: 980px)');
if (smallScreen.addEventListener) smallScreen.addEventListener('change', () => toggleMenu(false));

function highlightSection() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= topbar.offsetHeight + 35) current = index;
  });
  // Tall tablets can show both the project heading and the entire contact section at once.
  if (atEnd) {
    const target = sections.findIndex(section => '#' + section.id === location.hash &&
      section.getBoundingClientRect().top >= topbar.offsetHeight - 2);
    current = target < 0 ? sections.length - 1 : target;
  }
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
window.addEventListener('hashchange', highlightSection);
highlightSection();

// Keep horizontal gestures separate from vertical page scrolling.
function swipe(element, change) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  element.addEventListener('touchend', event => {
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(dy))) change(dx < 0 ? 1 : -1);
    start = null;
  });
}

const hero = document.querySelector('.hero');
const slides = hero.querySelectorAll('.slide');
const scenes = hero.querySelectorAll('.scene');
const tracks = hero.querySelectorAll('.tracks button');
let currentSlide = 0;

function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    const chosen = i === currentSlide;
    slide.hidden = !chosen;
    scenes[i].classList.toggle('is-current', chosen);
    tracks[i].setAttribute('aria-pressed', String(chosen));
  });
  hero.querySelector('.current-page').textContent = String(currentSlide + 1).padStart(2, '0');
}
tracks.forEach((button, i) => button.addEventListener('click', () => showSlide(i)));
hero.querySelector('.prev').addEventListener('click', () => showSlide(currentSlide - 1));
hero.querySelector('.next').addEventListener('click', () => showSlide(currentSlide + 1));
swipe(hero, step => showSlide(currentSlide + step));

const projects = [...document.querySelectorAll('.project')];
const more = document.querySelector('.more');
const gallery = document.querySelector('#gallery');
const photos = gallery.querySelector('.photos');
const viewer = document.querySelector('#viewer');
let currentProject = 0;

function expandProjects(open) {
  projects.slice(3).forEach(project => { project.hidden = !open; });
  more.setAttribute('aria-expanded', String(open));
  more.querySelector('span').textContent = open ? '收合案例' : '查看全部 ' + projects.length + ' 組案例';
}
more.hidden = false;
expandProjects(false);
more.addEventListener('click', () => {
  const open = more.getAttribute('aria-expanded') !== 'true';
  expandProjects(open);
  if (open) projects[3].focus();
  else more.scrollIntoView({ block: 'center' });
  highlightSection();
});

function showProject(index) {
  currentProject = (index + projects.length) % projects.length;
  const project = projects[currentProject];
  document.querySelector('#case-title').textContent = project.querySelector('h3').textContent;
  document.querySelector('#case-info').textContent = project.querySelector('p').textContent;
  gallery.querySelector('.gallery-nav span').textContent =
    String(currentProject + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
  if (photos.contains(document.activeElement)) gallery.querySelector('.close').focus({ preventScroll: true });
  photos.replaceChildren();
  project.dataset.captions.split('|').forEach((caption, i) => {
    const img = new Image();
    img.alt = caption;
    img.src = project.href.replace(/a\.jpg$/, 'abcde'[i] + '.jpg');
    photos.append(img);
    // The original 150 px details are already shown at their full size.
    img.onload = () => {
      if (img.naturalWidth <= 500 || !photos.contains(img)) return;
      const zoom = document.createElement('button');
      zoom.setAttribute('aria-label', '放大' + caption);
      img.replaceWith(zoom);
      zoom.append(img, more.querySelector('svg').cloneNode(true));
      zoom.addEventListener('click', () => {
        const large = viewer.querySelector('img');
        large.src = img.src;
        large.alt = caption;
        viewer.querySelector('p').textContent = caption;
        viewer.showModal();
      });
    };
  });
  if (!gallery.open) gallery.showModal();
  gallery.scrollTop = 0;
}

projects.forEach((project, i) => project.addEventListener('click', event => {
  if (!gallery.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showProject(i);
}));
gallery.querySelector('.prev').addEventListener('click', () => showProject(currentProject - 1));
gallery.querySelector('.next').addEventListener('click', () => showProject(currentProject + 1));
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showProject(currentProject - 1);
  if (event.key === 'ArrowRight') showProject(currentProject + 1);
});
swipe(photos, step => showProject(currentProject + step));

for (const modal of [gallery, viewer]) {
  modal.querySelector('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
}
