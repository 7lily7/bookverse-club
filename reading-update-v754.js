(() => {
  'use strict';

  const books = {
    christmas: {
      title: 'Hercule Poirot’s Christmas',
      author: 'Agatha Christie',
      local: 'assets/covers/12-1.jpg'
    },
    mate: {
      title: 'Mate',
      author: 'Ali Hazelwood',
      local: 'assets/covers/12-2.jpg'
    },
    pride: {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      local: 'assets/books/1342.jpg',
      cover: 'https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg'
    },
    flipped: {
      title: 'Flipped',
      chinese: '怦然心动',
      author: 'Wendelin Van Draanen',
      local: 'assets/covers/2027-01-2.jpg',
      cover: 'https://images.penguinrandomhouse.com/cover/9780375825446',
      backup: 'https://covers.openlibrary.org/b/isbn/9780375825446-L.jpg?default=false'
    },
    nocturnes: {
      title: 'Nocturnes',
      chinese: '小夜曲',
      author: 'Kazuo Ishiguro',
      local: 'assets/covers/nocturnes.jpg',
      cover: 'https://covers.openlibrary.org/b/isbn/9780307455789-L.jpg?default=false'
    },
    willows: {
      title: 'The Wind in the Willows',
      chinese: '柳林风声',
      author: 'Kenneth Grahame',
      local: 'assets/books/289.jpg',
      cover: 'https://www.gutenberg.org/cache/epub/289/pg289.cover.medium.jpg',
      link: 'https://www.gutenberg.org/ebooks/289'
    }
  };

  const E = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };

  const zh = () =>
    document.documentElement.lang.startsWith('zh');

  const tr = (en, cn) => zh() ? cn : en;

  const style = E('style');

  style.textContent = `
    #bv754-updates {
      width: 100%;
      box-sizing: border-box;
      margin: 24px auto;
      padding: 20px;
      background: #faf6ef;
      color: #59463b;
      border: 1px solid #dfd0bd;
      border-radius: 18px;
      text-align: left;
    }

    #bv754-updates h2 {
      font-family: Georgia, serif;
      font-size: 26px;
      margin: 0 0 8px;
    }

    .bv754-subtitle {
      font-size: 13px;
      color: #887466;
      margin-bottom: 20px;
    }

    .bv754-section {
      padding: 20px 0;
      border-top: 1px solid #dfd0bd;
    }

    .bv754-section h3 {
      font-family: Georgia, serif;
      font-size: 21px;
      margin: 0 0 12px;
    }

    .bv754-grid {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 14px;
    }

    .bv754-card {
      background: #fffdf8;
      border: 1px solid #e3d7c8;
      border-radius: 12px;
      overflow: hidden;
      min-width: 0;
    }

    .bv754-art {
      background: #ede3d6;
      padding: 16px;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .bv754-cover {
      width: 100%;
      max-width: 160px;
      aspect-ratio: 2/3;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      box-sizing: border-box;
      text-align: center;
      padding: 12px;
      background: #c9ad91;
      color: #513c30;
      box-shadow: 3px 5px 10px #0002;
      border-radius: 2px 5px 5px 2px;
      overflow: hidden;
    }

    .bv754-cover img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      background: #ede3d6;
    }

    .bv754-cover small {
      margin-top: 10px;
    }

    .bv754-info {
      padding: 14px;
      overflow-wrap: anywhere;
    }

    .bv754-info h4 {
      font-family: Georgia, serif;
      font-size: 17px;
      line-height: 1.35;
      margin: 0 0 6px;
    }

    .bv754-info p {
      font-size: 13px;
      margin: 5px 0;
    }

    .bv754-tag {
      display: inline-block;
      padding: 5px 10px;
      border-radius: 20px;
      background: #eee2d0;
      color: #79583d;
      font-size: 12px;
      margin: 5px 0;
    }

    .bv754-note {
      font-size: 13px;
      line-height: 1.6;
      color: #796657;
      margin: 10px 0;
    }

    .bv754-link {
      display: inline-block;
      margin-top: 8px;
      color: #79583d;
      text-decoration: underline;
    }

    @media(max-width: 480px) {
      #bv754-updates {
        padding: 14px;
        margin: 16px auto;
      }

      .bv754-grid {
        gap: 10px;
      }

      .bv754-art {
        padding: 12px;
      }

      .bv754-info {
        padding: 10px;
      }

      .bv754-info h4 {
        font-size: 15px;
      }
    }
  `;

  document.head.append(style);

  function makeCover(book) {
    const cover = E('div', null, 'bv754-cover');

    cover.append(
      E('strong', book.title),
      E('small', book.author)
    );

    const sources = [
      book.local,
      book.cover,
      book.backup
    ].filter(Boolean);

    if (!sources.length) return cover;

    const img = E('img');

    img.alt = book.title + ' cover';
    img.loading = 'lazy';
    img.decoding = 'async';

    let index = 0;

    img.onerror = () => {
      index++;

      if (index < sources.length) {
        img.src = sources[index];
      } else {
        img.remove();
      }
    };

    img.src = sources[0];
    cover.append(img);

    return cover;
  }

  function makeCard(book, status) {
    const card = E('article', null, 'bv754-card');
    const art = E('div', null, 'bv754-art');
    const info = E('div', null, 'bv754-info');

    art.append(makeCover(book));

    info.append(
      E('h4', book.title),
      E('p', book.author)
    );

    if (zh() && book.chinese) {
      info.append(E('p', book.chinese));
    }

    if (status) {
      info.append(E('span', status, 'bv754-tag'));
    }

    if (book.link) {
      const a = E(
        'a',
        tr('Read online', '在线阅读'),
        'bv754-link'
      );

      a.href = book.link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';

      info.append(a);
    }

    card.append(art, info);

    return card;
  }

  function makeSection(title, items, note) {
    const section = E('section', null, 'bv754-section');
    const grid = E('div', null, 'bv754-grid');

    section.append(E('h3', title));

    for (const item of items) {
      grid.append(makeCard(item.book, item.status));
    }

    section.append(grid);

    if (note) {
      section.append(E('p', note, 'bv754-note'));
    }

    return section;
  }

  function renderHome() {
    const home = document.querySelector('#home');

    if (!home) return;

    let panel = document.querySelector('#bv754-updates');

    if (panel && panel.dataset.lang === String(zh())) {
      return;
    }

    if (!panel) {
      panel = E('section');
      panel.id = 'bv754-updates';

      panel.style.gridColumn = '1 / -1';

      home.append(panel);
    }

    panel.dataset.lang = String(zh());

    panel.replaceChildren(
      E('h2', tr(
        'Reading Club Updates',
        '最新共读动态'
      )),
      E('p', tr(
        'New chapters, new stories, new adventures.',
        '一起开启新的阅读旅程。'
      ), 'bv754-subtitle')
    );

    panel.append(

      makeSection(
        '⭐️ ' + tr(
          'December Reads',
          '12月共读'
        ),
        [
          {
            book: books.christmas,
            status: tr('Christmas Special', '圣诞特辑')
          },
          {
            book: books.mate,
            status: tr('Reading Together', '正在共读')
          }
        ],
        tr(
          'Reading groups are open. Join us!',
          '共读群已建立，欢迎加入～'
        )
      ),

      makeSection(
        '💛 ' + tr(
          'January Reads · 2027',
          '2027年1月共读预告'
        ),
        [
          {
            book: books.pride,
            status: tr('Jane Austen Project', '简·奥斯汀专题')
          },
          {
            book: books.flipped,
            status: tr('Confirmed', '已确定')
          }
        ],
        tr(
          'Our first two selections for 2027.',
          '2027年度首月共读书目。'
        )
      ),

      makeSection(
        '🩵 ' + tr(
          'Reading Queue',
          '共读排队'
        ),
        [
          {
            book: books.nocturnes,
            status: tr('Coming Soon', '敬请期待')
          }
        ],
        tr(
          'Reading dates to be announced.',
          '具体共读日期待定。'
        )
      ),

      makeSection(
        '🧡 ' + tr(
          'Beginner Reading Camp · No. 001',
          '初级共读营 · 总第001期'
        ),
        [
          {
            book: books.willows,
            status: tr('December 20, 2026', '2026年12月20日开营')
          }
        ],
        tr(
          'Our first beginner reading camp starts on December 20!',
          '初级共读营将于12月20日开营，敬请期待！'
        )
      )
    );
  }

  function update2027() {
    const year = document.querySelector('#yearSelect');
    const grid = document.querySelector('#bookGrid');

    if (!year || !grid || year.value !== '2027') {
      return;
    }

    const header = grid.querySelector('.bv27-note');

    if (header) {
      header.textContent = tr(
        '2027 Special Reading Project · 8 confirmed titles',
        '2027 共读特殊企划 · 8部已定作品'
      );
    }

    const month = document.querySelector(
      '#monthPicker .active'
    )?.dataset.month || 'all';

    const query = (
      document.querySelector('#bookQuery')?.value || ''
    ).trim().toLowerCase();

    const language =
      document.querySelector('#languageFilter')?.value || '';

    const genre =
      document.querySelector('#genreFilter')?.value || '';

    const matches =
      (month === 'all' || month === 'January') &&
      (!query ||
        'flipped 怦然心动 wendelin van draanen january 一月'
          .includes(query)) &&
      (!language || language.toLowerCase() === 'english') &&
      (!genre || /fiction|novel|romance|young adult/i.test(genre));

    const existing = grid.querySelector('[data-bv754-flipped]');

    if (existing) {
      if (!matches) existing.remove();
      return;
    }

    const cards = [...grid.querySelectorAll('.bv27-card')];

    const pending = cards.find(card => {
      const meta =
        card.querySelector('.book-meta')?.textContent || '';

      const title =
        card.querySelector('h3')?.textContent || '';

      return /January|^1月$/.test(meta) &&
        /To Be Announced|待定/.test(title);
    });

    if (!matches) {
      if (pending) pending.remove();
      return;
    }

    const card = E(
      'article',
      null,
      'book-card bv27-card'
    );

    card.dataset.bv754Flipped = '1';

    const art = E('div', null, 'bv27-art');
    art.append(makeCover(books.flipped));

    const info = E('div', null, 'book-info');

    info.append(
      E('div', tr('January · Book 2', '1月 · 第二书目'), 'book-meta'),
      E('h3', 'Flipped'),
      E('small', 'Wendelin Van Draanen'),
      E('p', tr('English · Young Adult Fiction', '英语 · 青少年小说'))
    );

    card.append(art, info);

    if (pending) {
      pending.replaceWith(card);
    } else {
      const pride = cards.find(c =>
        c.querySelector('h3')?.textContent === 'Pride and Prejudice'
      );

      if (pride) {
        pride.after(card);
      } else if (header) {
        const empty = [...grid.children].find(c =>
          c.tagName === 'P' &&
          /No matching books|没有匹配/.test(c.textContent)
        );

        if (empty) empty.remove();

        header.after(card);
      }
    }
  }

  let scheduled = false;

  function schedule() {
    if (scheduled) return;

    scheduled = true;

    requestAnimationFrame(() => {
      scheduled = false;

      renderHome();
      update2027();
    });
  }

  function init() {
    const main = document.querySelector('main');

    if (!main) return;

    new MutationObserver(schedule).observe(main, {
      childList: true,
      subtree: true
    });

    new MutationObserver(schedule).observe(
      document.documentElement,
      {
        attributes: true,
        attributeFilter: ['lang']
      }
    );

    document.addEventListener('change', schedule);
    document.addEventListener('input', schedule);

    window.addEventListener('hashchange', schedule);

    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
