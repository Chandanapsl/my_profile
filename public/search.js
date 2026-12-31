// Case-insensitive search of the text on this page. Nothing is sent anywhere.
const form = document.getElementById('search');
const input = document.getElementById('search-input');
const errorText = document.getElementById('search-error');
const results = document.getElementById('results');
const statusText = document.getElementById('results-status');
const list = document.getElementById('results-list');

// Joins text nodes with spaces so words separated only by tags stay separate.
function textOf(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) parts.push(walker.currentNode.data.trim());
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ');
}

function buildIndex() {
  const entries = [];
  // `keywords` are matched as well as the visible text.
  const add = (element, section, title, text, keywords = '') =>
    entries.push({ element, section, title, text, searchable: `${section} ${text} ${keywords}` });

  for (const el of document.querySelectorAll('.role, .lead')) add(el, 'Introduction', '', textOf(el));

  for (const section of document.querySelectorAll('main > section')) {
    const name = textOf(section.querySelector('h2'));
    for (const el of section.querySelectorAll(':scope > div > p')) add(el, name, '', textOf(el));
    for (const el of section.querySelectorAll('.skills > div')) {
      const title = textOf(el.querySelector('dt'));
      add(el, name, title, textOf(el.querySelector('dd')), title);
    }
    for (const article of section.querySelectorAll('article')) {
      const heading = article.querySelector('h3');
      const title = textOf(heading);
      const details = [...article.querySelectorAll('p')].map(textOf).join('. ');
      add(heading, name, title, details, title);
      for (const el of article.querySelectorAll('li')) add(el, name, title, textOf(el));
    }
  }

  for (const el of document.querySelectorAll('.contact h2, .contact p:not(.end), .end span')) {
    add(el, 'Contact', '', textOf(el));
  }
  return entries;
}

// One-character terms match whole words only, so "C" does not match every letter c.
function termPattern(term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return term.length === 1 ? `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])` : escaped;
}

// Builds highlighted text from text nodes only, so input is never treated as HTML.
function highlighted(tag, text, pattern) {
  const element = document.createElement(tag);
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    element.append(text.slice(end, match.index), mark);
    end = match.index + match[0].length;
  }
  element.append(text.slice(end));
  return element;
}

function clearTarget() {
  document.querySelector('.found')?.classList.remove('found');
}

function goTo(element) {
  clearTarget();
  element.classList.add('found');
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'center' });
}

function hideResults() {
  results.hidden = true;
  list.replaceChildren();
  statusText.textContent = '';
  clearTarget();
}

function showError(message) {
  errorText.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

const index = buildIndex();

function search() {
  const query = input.value.trim().replace(/\s+/g, ' ');
  hideResults();
  if (!query) {
    showError('Enter a word to search for.');
    input.focus();
    return;
  }
  showError('');

  const patterns = [...new Set(query.toLowerCase().split(' '))]
    .sort((a, b) => b.length - a.length)
    .map(termPattern);
  const tests = patterns.map((pattern) => new RegExp(pattern, 'iu'));
  const matches = index.filter((entry) => tests.every((test) => test.test(entry.searchable)));
  const highlight = new RegExp(patterns.join('|'), 'giu');

  for (const { element, section, title, text } of matches) {
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'result-link';
    link.append(highlighted('span', title ? `${section}: ${title}` : section, highlight));
    link.addEventListener('click', () => goTo(element));
    const item = document.createElement('li');
    item.append(link, highlighted('p', text, highlight));
    list.append(item);
  }

  statusText.textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${query}”`
    : `No results for “${query}”. Try another word, such as Java, SQL or education.`;
  results.hidden = false;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  search();
});
input.addEventListener('input', () => {
  showError('');
  if (!input.value) hideResults();
});
document.getElementById('results-clear').addEventListener('click', () => {
  input.value = '';
  hideResults();
  input.focus();
});

form.hidden = false;
