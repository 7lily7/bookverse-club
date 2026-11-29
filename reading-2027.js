(() => {
  const titles = [
    ['Pride and Prejudice', 1342],
    ['Sense and Sensibility', 161],
    ['Emma', 158],
    ['Northanger Abbey', 121],
    ['Persuasion', 105],
    ['Mansfield Park', 141]
  ];

  const months = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'
  ];

  const extra = [
    ['Organizer’s pick', '主理人选书'],
    ['Year of the Goat · Vote', '羊年特辑 · 投票'],
    ['Organizer’s pick', '主理人选书'],
    ['Member vote', '成员投票'],
    ['Organizer’s pick', '主理人选书'],
    ['Member vote', '成员投票'],
    ['Organizer’s pick', '主理人选书'],
    ['Member vote', '成员投票'],
    ['Organizer’s pick', '主理人选书']
  ];

  const E = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };

  const style = E('style');
  style.textContent = `
    .bv27-cover {
      aspect-ratio: 2/3;
      max-width: 150px;
      width: 70%;
      margin: auto;
      display: grid;
      place-content: center;
      text-align: center;
      position: relative;
      background: #e7d9c7;
      color: #65483e;
      border: 1px solid #b69a82;
      padding: 12px;
      box-sizing: border-box;
      overflow: hidden;
    }
    .bv27-cover img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .bv27-cover small {
      display: block;
      margin-top: 12px;
    }
    .bv27-art {
      min-height: 190px;
      display: grid;
      place-items: center;
      background: #f4ece3;
      padding: 16px;
    }
    .bv27-pending {
      border-style: dashed;
      background: #f8f2e9;
    }
    .bv27-note {
      grid-column: 1/-1;
      padding: 12px;
      border-bottom: 1px solid #d8c6b5;
    }
    .bv27-card .book-info {
      padding: 14px;
    }
  `;
  document.head.append(style);

  let queued = false;
  let last = '';

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      render();
    });
  }

  function render() {
    const year = document.querySelector('#yearSelect');
    const grid = document.querySelector('#bookGrid');

    if (!year || !grid) return;

    if (year.value !== '2027') {
      last = '';
      return;
    }

    const zh = document.documentElement.lang.startsWith('zh');
    const tr = (a, b) => zh ? b : a;

    const month = document.querySelector(
      '#monthPicker .active'
    )?.dataset.month || 'all';

    const q = (
      document.querySelector('#bookQuery')?.value || ''
    ).trim().toLowerCase();

    const lang = document.querySelector(
      '#languageFilter'
    )?.value || '';

    const genre = document.querySelector(
      '#genreFilter'
    )?.value || '';

    const key = JSON.stringify([month, q, lang, genre, zh]);

    if (
      last === key &&
      grid.firstElementChild?.classList.contains('bv27-note')
    ) return;

    last = key;

    const rows = [];

    for (let i = 0; i < 12; i++) {
      if (i < 6) {
        rows.push({
          i,
          title: titles[i][0],
          id: titles[i][1],
          author: 'Jane Austen',
          note: tr('Jane Austen Project', '简·奥斯汀专题')
        });
      } else if (i < 9) {
        rows.push({
          i,
          title: 'Middlemarch',
          id: 145,
          author: 'George Eliot',
          note: tr(
            `Long Read · Part ${i - 5}/3`,
            `大部头共读 · 第${i - 5}/3阶段`
          )
        });
      } else if (i === 9) {
        rows.push({
          i,
          title: tr('Free Reading Month', '自由阅读月'),
          note: tr(
            'Revisit a previous club book',
            '可选一本往期共读书籍'
          )
        });
      } else if (i === 10) {
        rows.push({
          i,
          note: tr('Member vote', '成员投票')
        });
      } else {
        rows.push({
          i,
          note: tr(
            'Christmas Special · Maugham tentative',
            '圣诞特辑 · 暂定毛姆'
          )
        });
      }

      if (i !== 9) {
        rows.push({
          i,
          note: i < 9
            ? tr(...extra[i])
            : i === 10
              ? tr('Organizer’s pick', '主理人选书')
              : tr('Member vote', '成员投票')
        });
      }
    }

    const header = E(
      'div',
      tr(
        '2027 Special Reading Project · 7 confirmed titles',
        '2027 共读特殊企划 · 7部已定作品'
      ),
      'bv27-note'
    );

    grid.replaceChildren(header);

    let count = 0;

    for (const b of rows) {
      if (month !== 'all' && month !== months[b.i]) continue;

      const title = b.title || tr('To Be Announced', '待定');

      if (
        q &&
        !`${title} ${b.author || ''} ${b.note} ${months[b.i]}`
          .toLowerCase().includes(q)
      ) continue;

      if (lang && (!b.id || lang.toLowerCase() !== 'english'))
        continue;

      if (genre && (!b.id || !/classic|fiction|novel/i.test(genre)))
        continue;

      count++;

      const card = E('article', null, 'book-card bv27-card');
      const art = E('div', null, 'bv27-art');

      const cover = E(
        'div',
        null,
        'bv27-cover' + (b.id ? '' : ' bv27-pending')
      );

      cover.append(
        E('strong', title),
        E('small', b.author || '❦')
      );

      if (b.id) {
        const img = E('img');
        img.alt = title + ' cover';
        img.loading = 'lazy';

        img.onerror = () => {
          if (!img.dataset.retry) {
            img.dataset.retry = '1';
            img.src =
              `https://www.gutenberg.org/cache/epub/${b.id}/pg${b.id}.cover.medium.jpg`;
          } else {
            img.remove();
          }
        };

        img.src = `assets/books/${b.id}.jpg`;
        cover.append(img);
      }

      art.append(cover);

      const info = E('div', null, 'book-info');

      info.append(
        E('div', zh ? `${b.i + 1}月` : months[b.i], 'book-meta'),
        E('h3', title),
        E('small', b.note)
      );

      if (b.author) info.append(E('p', b.author));

      if (b.id) {
        const a = E(
          'a',
          tr('Read public-domain edition', '阅读公版原著'),
          'book-action'
        );

        a.href = `https://www.gutenberg.org/ebooks/${b.id}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        info.append(a);
      }

      card.append(art, info);
      grid.append(card);
    }

    if (!count) {
      grid.append(E('p', tr('No matching books.', '没有匹配的书目。')));
    }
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
    document.addEventListener('click', schedule);

    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
