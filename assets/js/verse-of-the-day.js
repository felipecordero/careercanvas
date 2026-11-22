// YouVersion (bible.com) Verse of the Day for the hero profile column

(function () {
  const API_BASE = 'https://api.youversion.com/v1';
  const BOOK_NAMES = {
    GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy',
    JOS: 'Joshua', JDG: 'Judges', RUT: 'Ruth', '1SA': '1 Samuel', '2SA': '2 Samuel',
    '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles',
    EZR: 'Ezra', NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalms', PRO: 'Proverbs',
    ECC: 'Ecclesiastes', SNG: 'Song of Songs', ISA: 'Isaiah', JER: 'Jeremiah', LAM: 'Lamentations',
    EZK: 'Ezekiel', DAN: 'Daniel', HOS: 'Hosea', JOL: 'Joel', AMO: 'Amos', OBA: 'Obadiah',
    JON: 'Jonah', MIC: 'Micah', NAM: 'Nahum', HAB: 'Habakkuk', ZEP: 'Zephaniah', HAG: 'Haggai',
    ZEC: 'Zechariah', MAL: 'Malachi', MAT: 'Matthew', MRK: 'Mark', LUK: 'Luke', JHN: 'John',
    ACT: 'Acts', ROM: 'Romans', '1CO': '1 Corinthians', '2CO': '2 Corinthians', GAL: 'Galatians',
    EPH: 'Ephesians', PHP: 'Philippians', COL: 'Colossians', '1TH': '1 Thessalonians',
    '2TH': '2 Thessalonians', '1TI': '1 Timothy', '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon',
    HEB: 'Hebrews', JAS: 'James', '1PE': '1 Peter', '2PE': '2 Peter', '1JN': '1 John',
    '2JN': '2 John', '3JN': '3 John', JUD: 'Jude', REV: 'Revelation'
  };

  function dayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    return Math.floor((date - start) / 86400000);
  }

  function formatPassageId(passageId) {
    if (!passageId) return '';
    const parts = passageId.split('.');
    if (parts.length < 3) return passageId;
    const book = BOOK_NAMES[parts[0]] || parts[0];
    const chapter = parts[1];
    const verses = parts.slice(2).join('.');
    return `${book} ${chapter}:${verses}`;
  }

  function stripText(content) {
    if (!content) return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = content;
    return (tmp.textContent || tmp.innerText || content).replace(/\s+/g, ' ').trim();
  }

  // Keep attribution short (CC/publisher still credited via link).
  function shortAttribution(version, abbr) {
    if (!version) return abbr ? `© ${abbr}` : '';
    const raw = (version.copyright || version.promotional_content || '').trim();
    const publisher = (version.publisher_name || '').trim();
    const label = abbr || version.abbreviation || version.localized_abbreviation || '';
    if (/creative commons|cc by-sa|by-sa/i.test(raw)) {
      return label ? `© ${label} · CC BY-SA` : 'CC BY-SA';
    }
    if (publisher) {
      return label ? `© ${label}` : `© ${publisher}`;
    }
    if (label) return `© ${label}`;
    if (!raw) return '';
    const firstLine = raw.split(/\n/)[0].trim();
    return firstLine.length > 48 ? `${firstLine.slice(0, 45)}…` : firstLine;
  }

  function headers(appKey) {
    return {
      'X-YVP-App-Key': appKey,
      Accept: 'application/json'
    };
  }

  async function fetchJson(url, appKey) {
    const response = await fetch(url, { headers: headers(appKey) });
    if (!response.ok) {
      throw new Error(`YouVersion API ${response.status}`);
    }
    return response.json();
  }

  async function loadVerseOfTheDay() {
    const root = document.getElementById('hero-votd');
    if (!root) return;

    const appKey = window.YOUVERSION_APP_KEY || '';
    const bibleId = window.YOUVERSION_BIBLE_ID || 3034;
    if (!appKey) return;

    try {
      const day = dayOfYear(new Date());
      const votd = await fetchJson(`${API_BASE}/verse-of-the-days/${day}`, appKey);
      const passageId = votd && votd.passage_id;
      if (!passageId) return;

      const [passage, version] = await Promise.all([
        fetchJson(
          `${API_BASE}/bibles/${bibleId}/passages/${encodeURIComponent(passageId)}?format=text`,
          appKey
        ),
        fetchJson(`${API_BASE}/bibles/${bibleId}`, appKey).catch(function () {
          return null;
        })
      ]);

      const text = stripText(passage && (passage.content || passage.text));
      if (!text) return;

      const textEl = root.querySelector('.hero-votd-text');
      const refEl = root.querySelector('.hero-votd-ref');
      const versionEl = root.querySelector('.hero-votd-version');
      const linkEl = root.querySelector('.hero-votd-link');
      const attrEl = root.querySelector('.hero-votd-attribution');

      if (textEl) textEl.textContent = `\u201C${text}\u201D`;
      if (refEl) {
        refEl.textContent =
          (passage && (passage.reference || passage.human_reference)) || formatPassageId(passageId);
      }

      const abbr =
        (version && (version.abbreviation || version.localized_abbreviation)) || '';
      if (versionEl) versionEl.textContent = abbr;

      if (linkEl) {
        linkEl.href = `https://www.bible.com/bible/${bibleId}/${passageId}`;
      }

      if (attrEl) {
        const credit = shortAttribution(version, abbr);
        const creditUrl =
          (version && (version.youversion_deep_link || version.publisher_url)) ||
          `https://www.bible.com/versions/${bibleId}`;
        if (credit) {
          attrEl.textContent = credit;
          attrEl.href = creditUrl;
          attrEl.removeAttribute('hidden');
        } else {
          attrEl.textContent = '';
          attrEl.setAttribute('hidden', '');
        }
      }

      root.removeAttribute('hidden');
      root.classList.add('is-visible');
    } catch (err) {
      // Keep the block hidden on any failure (missing license, network, rate limit).
      console.warn('Verse of the day unavailable:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadVerseOfTheDay);
  } else {
    loadVerseOfTheDay();
  }
})();
