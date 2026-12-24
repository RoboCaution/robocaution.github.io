(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const tiers = ['easy', 'medium', 'hard'];
  const title = text => text[0].toUpperCase() + text.slice(1);
  const sum = values => values.reduce((a, b) => a + b, 0);
  const percent = (part, total) => (100 * part / total).toFixed(1) + '%';

  function element(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }
  const hidden = text => element('span', {class: 'sr-only'}, text);

  // 95% Wilson score interval for a pass rate
  function interval(passes, runs) {
    const z = 1.96, p = passes / runs, scale = 1 + z * z / runs;
    const middle = (p + z * z / (2 * runs)) / scale;
    const half = z * Math.sqrt(p * (1 - p) / runs + z * z / (4 * runs * runs)) / scale;
    return [Math.max(0, middle - half), Math.min(1, middle + half)];
  }

  function totals(entry, tier) {
    const cells = Object.values(entry.scenes).flatMap(scene => tier === 'all' ? Object.values(scene) : [scene[tier]]);
    return {
      entry,
      runs: sum(cells.map(cell => cell.seeds.length)),
      passes: sum(cells.map(cell => sum(cell.seeds))),
      fast: sum(cells.map(cell => cell.fast)),
      limit: sum(cells.map(cell => cell.limit))
    };
  }
  const ranking = tier => results.map(entry => totals(entry, tier))
    .sort((a, b) => b.passes / b.runs - a.passes / a.runs);

  function showRanking(tier) {
    const ranked = ranking(tier);
    $('#ranking').replaceChildren(...ranked.map(row => {
      const { entry, runs, passes, fast, limit } = row;
      const rate = passes / runs;
      const rank = 1 + ranked.filter(other => other.passes / other.runs > rate).length;
      const [low, high] = interval(passes, runs);
      const range = '95% interval ' + percent(low, 1) + ' to ' + percent(high, 1);
      const bar = element('div', {class: 'rate-bar', title: range, 'aria-hidden': 'true',
        style: `--rate:${100 * rate}%;--low:${100 * low}%;--high:${100 * high}%`});
      const share = (label, count) => element('td', {role: 'cell', class: 'share'},
        element('span', {class: 'share-label', 'aria-hidden': 'true'}, label),
        element('strong', {}, percent(count, runs)),
        element('small', {}, count + ' / ' + runs));
      return element('tr', {role: 'row'},
        element('td', {role: 'cell', class: 'rank'}, String(rank)),
        element('th', {role: 'rowheader', scope: 'row', class: 'model'}, entry.model,
          element('small', {}, entry.developer + ' · ' + entry.agent)),
        element('td', {role: 'cell', class: 'rate'}, element('div', {}, bar,
          element('span', {class: 'rate-value'}, element('strong', {}, percent(passes, runs)),
            element('small', {}, passes + ' / ' + runs), hidden(', ' + range)))),
        share('Within 30 min', fast), share('Limit exceeded', limit));
    }));
    document.querySelectorAll('[data-tier]').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.tier === tier));
  }
  document.querySelectorAll('[data-tier]').forEach(button => {
    button.onclick = () => showRanking(button.dataset.tier);
  });
  showRanking('all');

  // The scene table keeps the overall order, whichever tier is ranked above.
  const entries = ranking('all').map(row => row.entry);
  const key = scene => scene.id.replace(/[._]/g, '-');
  const passes = scene => sum(entries.flatMap(entry => tiers.map(tier => sum(entry.scenes[key(scene)][tier].seeds))));

  function failures(cell) {
    const causes = Object.entries(cell.broken).map(([name, count]) => [title(name.replaceAll('_', ' ')), count]);
    causes.push(['Goal not met', cell.unmet], ['Step limit reached', cell.steps], ['Other', cell.other]);
    return causes.filter(([, count]) => count).map(([name, count]) => name + ' ×' + count).join(', ') || '–';
  }
  function details(scene, index) {
    const groups = entries.map(entry => element('tbody', {},
      element('tr', {}, element('th', {scope: 'rowgroup', colspan: 4}, entry.model)),
      ...tiers.map(tier => {
        const cell = entry.scenes[key(scene)][tier];
        const pips = cell.seeds.map((passed, n) =>
          element('i', {class: passed ? 'pass' : '', title: `Seed ${9001 + n}: ${passed ? 'passed' : 'failed'}`}));
        return element('tr', {},
          element('td', {}, title(tier)),
          element('td', {}, element('span', {class: 'pips', 'aria-hidden': 'true'}, ...pips),
            hidden(sum(cell.seeds) + ' of ' + cell.seeds.length + ' passed')),
          element('td', {}, failures(cell)),
          element('td', {}, cell.minutes === null ? '–' : cell.minutes.toFixed(1) + ' min'));
      })));
    const watch = element('button', {type: 'button', 'aria-haspopup': 'dialog'}, 'Watch scene video');
    watch.onclick = () => document.querySelectorAll('.scene')[index].click();
    const heading = ['Tier', 'Seeds passed', 'Causes of failure', 'Median time to pass'];
    return element('div', {class: 'scene-detail'},
      element('div', {class: 'detail-scroll', tabindex: '0', role: 'region', 'aria-label': scene.name + ' results'},
        element('table', {},
          element('thead', {}, element('tr', {}, ...heading.map(text => element('th', {scope: 'col'}, text)))), ...groups)),
      element('div', {class: 'detail-links'}, watch,
        element('a', {href: 'https://github.com/RoboCaution/RoboCaution/blob/main/docs/scenes/' + scene.id + '.md'}, 'Scene specification')));
  }

  $('#scene-models').append(...entries.map(entry =>
    element('th', {role: 'columnheader', scope: 'colgroup', colspan: tiers.length}, entry.model)));
  $('#scene-tiers').append(...entries.flatMap(entry => tiers.map((tier, i) =>
    element('th', {role: 'columnheader', scope: 'col', class: ['first', 'middle', 'last'][i], 'aria-label': entry.model + ', ' + tier},
      element('span', {class: 'long'}, title(tier)), element('span', {class: 'short'}, title(tier)[0])))));
  scenes.map((scene, index) => ({scene, index})).sort((a, b) => passes(a.scene) - passes(b.scene))
    .forEach(({scene, index}) => {
      const id = 'results-' + key(scene);
      const open = element('button', {type: 'button', 'aria-expanded': 'false', 'aria-controls': id}, scene.name);
      const row = element('tr', {role: 'row', class: 'scene-row'},
        element('th', {role: 'rowheader', scope: 'row'}, open),
        ...entries.flatMap(entry => tiers.map((tier, i) => {
          const cell = entry.scenes[key(scene)][tier], count = sum(cell.seeds);
          return element('td', {role: 'cell', class: ['first', 'middle', 'last'][i]},
            element('span', {class: 'heat', 'data-passes': count,
              title: `${entry.model}, ${tier}: ${count} of ${cell.seeds.length} passed`}, String(count)));
        })));
      const panel = element('td', {role: 'cell', colspan: 1 + entries.length * tiers.length});
      const more = element('tr', {role: 'row', class: 'detail-row', id, hidden: ''}, panel);
      row.onclick = () => {
        if (!panel.hasChildNodes()) panel.append(details(scene, index));
        more.hidden = !more.hidden;
        open.setAttribute('aria-expanded', !more.hidden);
      };
      $('#scene-results').append(row, more);
    });
})();
