(() => {
  'use strict';

  const { KEY, WEEK, dateKey, weekday, weekOf, shift, platform } = Calendar;
  const $ = selector => document.querySelector(selector);
  const mobile = matchMedia('(max-width: 959px)');
  const paths = {
    calendar: 'M6 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1M8 3v4m8-4v4M8 5h8M3 10h18M8 14h1m3 0h1m3 0h.1M8 17.5h1m3 0h1',
    library: 'M4 4v16M9 4v16m5-15 5 15M3 7h2m3 0h2m5 1 2-.7',
    search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 5',
    moon: 'M21 13a9.3 9.3 0 0 1-10-10A9 9 0 1 0 21 13Z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
    settings: 'm10 2-.6 2.4-2 .9-2.3-.8-2 3.5 1.8 1.7v4.6L3.1 16l2 3.5 2.3-.8 2 .9L10 22h4l.6-2.4 2-.9 2.3.8 2-3.5-1.8-1.7V9.7L20.9 8l-2-3.5-2.3.8-2-.9L14 2ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
    plus: 'M12 5v14M5 12h14',
    left: 'm14.5 6-6 6 6 6',
    right: 'm9.5 6 6 6-6 6',
    grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
    list: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 8v.1m-1 3.5h1V16h1',
    database: 'M20 6c0 4-16 4-16 0s16-4 16 0Zm0 0v12c0 4-16 4-16 0V6m16 6c0 4-16 4-16 0',
    play: 'M7 4.8 19 12 7 19.2Z',
    check: 'm5.2 12.6 4.6 4.6 9.5-10',
    more: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
    x: 'M6 6l12 12M6 18 18 6',
    image: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 12 5-5 5 5 3-3 5 5M15.5 9h.1',
    trash: 'M3.5 6h17m-14.5 0 .8 13a2 2 0 0 0 2 2h6.4a2 2 0 0 0 2-2L18 6M9 6V3h6v3m-4.9 4 .3 7m3.5-7-.3 7',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    upload: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
    reset: 'M4 5v6h6M4.3 10a8.2 8.2 0 1 1 1.4 7',
    link: 'm10 13 4-4m-3-2 2-2a4.2 4.2 0 0 1 6 6l-2 2m-4 4-2 2a4.2 4.2 0 0 1-6-6l2-2'
  };

  function el(tag, className, text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon i-' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  function label(node, text) {
    node.title = text;
    node.setAttribute('aria-label', text);
  }

  function initIcons(root) {
    root.querySelectorAll('[data-icon]').forEach(node => node.replaceWith(icon(node.dataset.icon)));
  }

  initIcons(document);
  initIcons($('#card').content);

  const restored = Calendar.restore();
  let { shows, damaged } = restored;
  let today = new Date();
  let selected = today;
  let view = 'week';
  let status = 'all';
  let layout = setting('layout') === 'compact' ? 'compact' : 'cover';
  let toastTimer;
  let unsaved = false;

  function setting(name, value) {
    const key = 'follow.' + name;
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch {
      // 浏览器可能禁止本地存储，界面偏好仍然在本次会话内生效。
    }
  }

  function setTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#15161d' : '#f6f7fb';
    $('#theme').replaceChildren(icon(dark ? 'sun' : 'moon'));
    label($('#theme'), dark ? '切换浅色模式' : '切换深色模式');
  }

  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2300);
  }

  function warning(message) {
    $('#warning').hidden = !message;
    $('#warning').textContent = message || '';
  }

  function save(next, message, replaceDamaged = false) {
    if (damaged && !replaceDamaged) {
      toast('请先在数据管理中导出原文件，再恢复或导入片单');
      return;
    }
    shows = next;
    damaged = false;
    try {
      localStorage.setItem(KEY, Calendar.encode(shows));
      unsaved = false;
      warning('');
      $('#storage-info span').textContent = '数据保存在本机';
    } catch {
      unsaved = true;
      warning('浏览器存储不可用或空间不足，本次修改仅在当前页面有效。离开前请导出备份。');
      $('#storage-info span').textContent = '仅在本次会话有效';
      message = '未写入本地存储，请导出备份';
    }
    render();
    if (message) toast(message);
  }

  function update(show, message) {
    save(shows.map(item => item.id === show.id ? show : item), message);
  }

  function setCover(node, cover) {
    if (typeof cover === 'number') {
      node.style.backgroundPosition = (cover % 3 * 50) + '% ' + (Math.floor(cover / 3) / 3 * 100) + '%';
    } else {
      node.classList.add('custom');
      node.style.backgroundImage = 'url("' + cover + '")';
    }
  }

  function card(show, date) {
    const node = $('#card').content.firstElementChild.cloneNode(true);
    node.dataset.id = show.id;
    const link = node.querySelector('a');
    if (show.link) {
      link.href = show.link;
      label(link, '打开《' + show.name + '》' + (date ? '并标为已看' : ''));
    } else {
      link.role = 'button';
      link.tabIndex = 0;
      link.dataset.action = 'edit';
      label(link, '编辑《' + show.name + '》的播放链接');
    }
    link.draggable = false;
    setCover(node.querySelector('.art'), show.cover);
    node.querySelector('.name').textContent = show.name;
    const source = platform(show.link);
    const badge = node.querySelector('.platform');
    badge.classList.add('p-' + source.icon);
    if (source.icon === 'link') badge.append(icon('link'));
    node.querySelector('.platform-name').textContent = source.name;
    const time = node.querySelector('time');
    if (show.time) {
      time.hidden = false;
      time.dateTime = time.textContent = show.time;
    }
    const mark = node.querySelector('.mark');
    label(node.querySelector('.more'), '编辑《' + show.name + '》');
    if (date) {
      const watched = show.watched.includes(date);
      node.dataset.date = date;
      node.draggable = !mobile.matches;
      node.classList.toggle('watched', watched);
      mark.setAttribute('aria-pressed', watched);
      label(mark, '将《' + show.name + '》标为' + (watched ? '待看' : '已看'));
    } else {
      mark.hidden = true;
      const days = node.querySelector('.recurrence');
      days.hidden = false;
      days.textContent = show.days.length === 7 ? '每天更新' : show.days.map(day => WEEK[day - 1]).join('、');
    }
    return node;
  }

  function dayColumn(date, list) {
    const day = weekday(date);
    const key = dateKey(date);
    const column = el('section', 'day');
    column.dataset.day = day;
    column.classList.toggle('current', key === dateKey(today));
    const header = el('div', 'day-head');
    const title = el('h2', 'day-name');
    title.append(el('span', 'weekday', WEEK[day - 1]), el('span', 'day-number', date.getDate()));
    title.title = key;
    const add = el('button', 'icon-btn add-day');
    add.dataset.action = 'add';
    add.append(icon('plus'));
    label(add, '添加' + WEEK[day - 1] + '追更');
    header.append(title, add);
    column.append(header);
    list.forEach(show => column.append(card(show, key)));
    if (!list.length) {
      const filtered = status !== 'all' || $('#query').value.trim();
      if (filtered && !mobile.matches) {
        column.append(el('p', 'no-match', '暂无匹配'));
      } else {
        const empty = el('button', 'day-empty', filtered ? '清除筛选' : '添加追更');
        empty.dataset.action = filtered ? 'clear-filters' : 'add';
        empty.prepend(icon(filtered ? 'x' : 'plus'));
        column.append(empty);
      }
    }
    return column;
  }

  function dateButton(date, list) {
    const btn = el('button', 'date-btn');
    btn.dataset.day = weekday(date);
    btn.setAttribute('aria-pressed', dateKey(date) === dateKey(selected));
    if (dateKey(date) === dateKey(today)) btn.setAttribute('aria-current', 'date');
    const name = WEEK[weekday(date) - 1];
    label(btn, dateKey(date) + ' ' + name + '，' + list.length + ' 次更新');
    btn.append(el('span', '', name), el('b', '', date.getDate()), el('i', list.length ? 'dot' : ''));
    return btn;
  }

  function emptyState(filtered) {
    const panel = el('div', 'empty');
    const btn = el('button', 'btn main-btn', filtered ? '清除筛选' : '添加追更');
    btn.dataset.action = filtered ? 'clear-filters' : 'add';
    const description = filtered ? '试试其他片名、平台或观看状态。' : '添加第一部作品，选择每周的更新日。';
    panel.append(icon(filtered ? 'search' : 'calendar'), el('h2', '', filtered ? '没有匹配的更新' : '片单还是空的'),
      el('p', '', description), btn);
    return panel;
  }

  function monthLabel(dates) {
    const first = dates[0];
    const last = dates[6];
    const year = date => date.getFullYear() + '年';
    const month = date => (date.getMonth() + 1) + '月';
    if (first.getMonth() === last.getMonth()) return year(first) + month(first);
    const endYear = first.getFullYear() !== last.getFullYear() ? year(last) : '';
    return year(first) + month(first) + ' – ' + endYear + month(last);
  }

  function pressed(selector, property, value) {
    document.querySelectorAll(selector + ' button').forEach(node => {
      node.setAttribute('aria-pressed', node.dataset[property] === value);
    });
  }

  function render() {
    const query = $('#query').value.trim().toLowerCase();
    const library = view === 'library';
    const found = shows.filter(show => !query ||
      (show.name + ' ' + platform(show.link).name).toLowerCase().includes(query));
    const content = $('#content');
    const strip = $('#date-strip');
    const dates = weekOf(selected);
    pressed('#views', 'view', view);
    pressed('#filter', 'status', status);
    pressed('#density', 'layout', layout);
    $('#date-controls').hidden = $('#week-tools').hidden = library;
    $('#heading').textContent = library ? '我的片单' : monthLabel(dates);
    $('#library-count').hidden = !library;
    $('#library-count').textContent = found.length + ' 部';
    $('#sample-notice').hidden = !shows.some(show => show.sample);
    strip.hidden = library || !mobile.matches || !!query;
    strip.replaceChildren();
    content.className = library ? 'library' : 'calendar' + (layout === 'compact' ? ' compact' : '');

    if (library) {
      content.replaceChildren(...found.map(show => card(show)));
      if (!found.length) content.replaceChildren(emptyState(!!query));
      return;
    }

    const order = (a, b) => (a.time || '24:00').localeCompare(b.time || '24:00');
    const lists = dates.map((date, index) => {
      const key = dateKey(date);
      return found.filter(item => item.days.includes(index + 1)
        && (status === 'all' || item.watched.includes(key) === (status === 'watched'))).sort(order);
    });
    const total = shows.reduce((sum, show) => sum + show.days.length, 0);
    const watched = shows.reduce((sum, show) => sum + show.days.filter(day =>
      show.watched.includes(dateKey(dates[day - 1]))).length, 0);
    const current = dates.some(date => dateKey(date) === dateKey(today));
    $('#progress-label').textContent = (current ? '本周' : '该周') + '已看 ' + watched + ' / ' + total;
    $('#progress').max = total || 1;
    $('#progress').value = watched;
    if (!strip.hidden) strip.append(...dates.map((date, i) => dateButton(date, lists[i])));
    if (lists.every(list => !list.length)) {
      content.replaceChildren(emptyState(!!shows.length));
      return;
    }
    const fragment = document.createDocumentFragment();
    dates.forEach((date, index) => {
      if (mobile.matches && (query ? !lists[index].length : weekday(selected) !== index + 1)) return;
      fragment.append(dayColumn(date, lists[index]));
    });
    content.replaceChildren(fragment);
  }

  function clearFilters() {
    $('#query').value = '';
    status = 'all';
  }

  function goTo(date) {
    selected = date;
    render();
  }

  $('#prev').onclick = () => goTo(shift(selected, -7));
  $('#next').onclick = () => goTo(shift(selected, 7));
  $('#today').onclick = () => {
    clearFilters();
    goTo(new Date());
  };
  $('#date-strip').onclick = event => {
    const btn = event.target.closest('button');
    if (btn) goTo(weekOf(selected)[Number(btn.dataset.day) - 1]);
  };
  $('#views').onclick = event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    view = btn.dataset.view;
    render();
  };
  $('#filter').onclick = event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    status = btn.dataset.status;
    render();
  };
  $('#density').onclick = event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    layout = btn.dataset.layout;
    setting('layout', layout);
    render();
  };
  $('#query').oninput = render;
  $('#theme').onclick = () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    setTheme(dark);
    setting('theme', dark ? 'dark' : 'light');
  };
  mobile.addEventListener('change', render);

  // 点击播放仅记录周历中对应的那一天。片单里的链接没有对应的更新日。
  const content = $('#content');
  function toggleWatch(node, play = false) {
    const { id, date } = node.dataset;
    const show = shows.find(item => item.id === id);
    if (!date || !show) return;
    const seen = show.watched.includes(date);
    if (play && seen) return;
    const watched = seen ? show.watched.filter(key => key !== date) : [...show.watched, date];
    update({ ...show, watched });
    if (!play) {
      const match = [...content.querySelectorAll('.card')].find(item =>
        item.dataset.id === id && item.dataset.date === date);
      (match?.querySelector('.mark') || $('#filter [aria-pressed="true"]')).focus({ preventScroll: true });
    }
  }

  content.onclick = event => {
    const target = event.target.closest('button, a');
    if (!target) return;
    const node = target.closest('.card');
    switch (target.dataset.action) {
      case 'mark':
        toggleWatch(node);
        break;
      case 'edit':
        openEditor(shows.find(item => item.id === node.dataset.id));
        break;
      case 'add':
        openEditor(null, Number(target.closest('.day')?.dataset.day) || weekday(selected));
        break;
      case 'clear-filters':
        clearFilters();
        render();
        break;
      default:
        if (target.href) toggleWatch(node, true);
    }
  };
  content.onauxclick = event => {
    if (event.button === 1 && event.target.closest('a[href]')) toggleWatch(event.target.closest('.card'), true);
  };
  content.onkeydown = event => {
    if (event.target.matches('a[role=button]') && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      event.target.click();
    }
  };

  let dragged;
  function stopDrag() {
    dragged = null;
    content.querySelectorAll('.dragging, .receiving').forEach(node => node.classList.remove('dragging', 'receiving'));
  }
  content.ondragstart = event => {
    const node = event.target.closest('.card[draggable=true]');
    if (!node) return;
    dragged = { id: node.dataset.id, from: Number(node.closest('.day').dataset.day) };
    event.dataTransfer.setData('text/plain', node.querySelector('.name').textContent);
    event.dataTransfer.effectAllowed = 'move';
    node.classList.add('dragging');
  };
  content.ondragenter = content.ondragover = event => {
    const column = event.target.closest('.day');
    if (!dragged || !column) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (column.classList.contains('receiving')) return;
    content.querySelector('.receiving')?.classList.remove('receiving');
    if (Number(column.dataset.day) !== dragged.from) column.classList.add('receiving');
  };
  content.ondragend = stopDrag;
  content.ondrop = event => {
    if (!dragged) return;
    event.preventDefault();
    const { from, id } = dragged;
    stopDrag();
    const show = shows.find(item => item.id === id);
    const day = Number(event.target.closest('.day')?.dataset.day);
    if (!day || !show || day === from) return;
    if (show.days.includes(day)) return toast('该作品已在' + WEEK[day - 1] + '更新');
    const days = show.days.map(value => value === from ? day : value).sort();
    update({ ...show, days, sample: false }, '每周更新日已从' + WEEK[from - 1] + '移至' + WEEK[day - 1]);
  };

  // 编辑在表单中进行，只有保存时才替换原记录。
  const editor = $('#editor');
  let editing;
  let customCover;

  WEEK.forEach((day, i) => {
    const option = el('label', 'option');
    const input = el('input', '');
    input.type = 'checkbox';
    input.value = i + 1;
    option.append(input, el('span', '', day));
    $('#day-options').append(option);
  });

  function chooseCovers(selectedCover) {
    const container = $('#cover-options');
    container.replaceChildren();
    const titles = ['古装', '都市', '旅行', '恋爱', '体育', '民谣', '悬疑', '国风', '电影', '奇幻', '演唱会', '胶片'];
    if (customCover) titles.push('自定义');
    titles.forEach((title, index) => {
      const option = el('label', 'option');
      const input = el('input', '');
      input.type = 'radio';
      input.name = 'cover';
      input.value = index;
      label(input, title);
      const cover = index === 12 ? customCover : index;
      input.checked = selectedCover === cover;
      const tile = el('span', 'cover');
      const art = el('span', 'art');
      setCover(art, cover);
      tile.append(art);
      option.append(input, tile);
      container.append(option);
    });
  }

  function openEditor(show, day = weekday(selected)) {
    if (damaged) {
      $('#settings').click();
      return;
    }
    editing = show;
    $('#edit-heading').textContent = show ? '编辑追更' : '添加追更';
    $('#name').value = show?.name || '';
    $('#link').value = show?.link || '';
    $('#time').value = show?.time || '';
    $('#day-options').querySelectorAll('input').forEach(input => {
      input.checked = (show?.days || [day]).includes(Number(input.value));
    });
    customCover = typeof show?.cover === 'string' ? show.cover : null;
    chooseCovers(show?.cover ?? 11);
    $('#edit-error').hidden = true;
    $('#delete').hidden = !show;
    $('#image-status').textContent = '';
    $('#save').disabled = false;
    $('#choose-image').disabled = false;
    editor.showModal();
    $('#name').focus();
  }

  $('#add').onclick = () => openEditor(null);
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.onclick = () => btn.closest('dialog').close();
  });

  function formError(message, field) {
    const error = $('#edit-error');
    error.textContent = message;
    error.hidden = false;
    if (field) $(field).focus();
    error.scrollIntoView({ block: 'nearest' });
  }

  let imageTask = 0;
  editor.addEventListener('close', () => { imageTask++; });
  $('#choose-image').onclick = () => $('#image').click();
  $('#image').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const task = ++imageTask;
    $('#edit-error').hidden = true;
    $('#save').disabled = $('#choose-image').disabled = true;
    $('#image-status').textContent = '正在处理…';
    try {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 ** 2) {
        throw Error('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片');
      }
      const bitmap = await createImageBitmap(file);
      if (task !== imageTask) {
        bitmap.close();
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 270;
      const ratio = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
      const w = bitmap.width * ratio;
      const h = bitmap.height * ratio;
      canvas.getContext('2d').drawImage(bitmap, (480 - w) / 2, (270 - h) / 2, w, h);
      bitmap.close();
      const encoded = canvas.toDataURL('image/jpeg', 0.82);
      customCover = encoded.length <= 160000 ? encoded : canvas.toDataURL('image/jpeg', 0.62);
      chooseCovers(customCover);
      $('#image-status').textContent = '已选择自定义封面';
    } catch (error) {
      $('#image-status').textContent = '';
      formError(error.message.startsWith('请选择') ? error.message : '无法读取图片，请换一张重试');
    } finally {
      if (task === imageTask) $('#save').disabled = $('#choose-image').disabled = false;
    }
  };

  $('#edit-form').onsubmit = event => {
    event.preventDefault();
    if ($('#save').disabled) return;
    const name = $('#name').value.trim();
    const raw = $('#link').value.trim();
    const link = Calendar.safeLink(raw);
    const time = $('#time').value.slice(0, 5);
    const days = [...document.querySelectorAll('#day-options :checked')].map(input => Number(input.value));
    const choice = Number($('#edit-form').elements.cover.value);
    const cover = choice === 12 ? customCover : choice;
    if (!name) return formError('请输入片名', '#name');
    if (raw && !link) return formError('请输入有效的 http:// 或 https:// 播放链接', '#link');
    if (!days.length) return formError('请至少选择一个更新日', '#day-options input');
    if (!$('#time').validity.valid) return formError('请填写完整时间或清空时间', '#time');
    if (shows.some(item => item.id !== editing?.id && item.name === name && item.link === link)) {
      return formError('片单中已有相同作品，请编辑原作品的更新日', '#name');
    }
    const next = { name, link, days, time, cover, id: editing?.id ?? Calendar.newId(),
      watched: editing?.watched || [], sample: false };
    if (!days.includes(weekday(selected))) selected = weekOf(selected)[days[0] - 1];
    clearFilters();
    editor.close();
    if (editing) update(next, '已保存修改');
    else save([...shows, next], '已添加追更');
  };

  function confirmAction(title, message, action) {
    const dialog = $('#confirm');
    $('#confirm-heading').textContent = title;
    $('#confirm-message').textContent = message;
    $('#accept').textContent = action;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise(resolve => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    });
  }

  $('#delete').onclick = async () => {
    const { id, name } = editing;
    if (!await confirmAction('删除追更', '将移除《' + name + '》的所有更新日和观看记录。', '删除')) return;
    editor.close();
    save(shows.filter(item => item.id !== id), '已删除追更');
  };

  const manage = $('#manage');
  $('#settings').onclick = $('#storage-info').onclick = () => {
    const count = shows.reduce((sum, item) => sum + item.watched.length, 0);
    $('#summary').textContent = damaged ? '当前数据无法读取' : shows.length + ' 部作品 · ' + count + ' 条已看记录';
    $('#export span').textContent = damaged ? '导出原文件' : '导出备份';
    $('#import-error').hidden = true;
    manage.showModal();
  };

  $('#export').onclick = () => {
    const raw = damaged ? localStorage.getItem(KEY) : Calendar.encode(shows);
    const blob = new Blob([raw], { type: 'application/json' });
    const a = el('a', '');
    a.href = URL.createObjectURL(blob);
    a.download = '追更日历-' + dateKey(new Date()) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  function replaceAll(next, message) {
    manage.close();
    clearFilters();
    selected = new Date();
    save(next, message, true);
  }

  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const errorBox = $('#import-error');
    errorBox.hidden = true;
    try {
      if (file.size > 16 * 1024 ** 2) throw Error('备份文件超过 16 MB');
      const next = Calendar.decode(await file.text());
      if (!manage.open) return;
      const message = '文件中有 ' + next.length + ' 部作品。导入将替换当前片单和已看记录，建议先导出备份。';
      if (await confirmAction('导入备份', message, '确认导入')) replaceAll(next, '已导入 ' + next.length + ' 部作品');
    } catch (error) {
      errorBox.textContent = error instanceof SyntaxError ? '无法解析文件，请选择有效的日历备份。' : error.message;
      errorBox.hidden = false;
    }
  };

  $('#remove-samples').onclick = async () => {
    const next = shows.filter(item => !item.sample);
    if (await confirmAction('移除历史示例', '将删除未编辑的示例及其观看记录。你自己添加或编辑过的作品会保留。', '移除示例')) {
      clearFilters();
      save(next, '已移除示例');
    }
  };

  $('#reset').onclick = async () => {
    if (await confirmAction('恢复示例片单', '将用原项目的 11 部历史示例替换当前片单和已看记录。建议先导出备份。', '确认恢复')) {
      replaceAll(Calendar.examples(), '已恢复示例片单');
    }
  };
  $('#clear').onclick = async () => {
    if (await confirmAction('清空全部数据', '将删除全部追更作品和已看记录。清空后无法撤销，建议先导出备份。', '确认清空')) {
      replaceAll([], '已清空追更记录');
    }
  };

  // 在跨日或从后台恢复时刷新今天的位置，同时保留用户正在查看的其他周。
  function checkDay() {
    const now = new Date();
    if (dateKey(today) === dateKey(now)) return;
    if (dateKey(selected) === dateKey(today)) selected = now;
    today = now;
    render();
  }
  document.addEventListener('visibilitychange', checkDay);
  window.addEventListener('focus', checkDay);
  setInterval(checkDay, 30000);

  window.addEventListener('storage', event => {
    if (event.key !== KEY || !event.newValue) return;
    if (unsaved) {
      warning('其他页面已更改片单，本页仍有未保存记录。请先导出备份，再刷新查看其他页面的更改。');
      return;
    }
    try {
      const next = Calendar.readBackup(JSON.parse(event.newValue));
      if ($('#confirm').open) $('#confirm').close('cancel');
      if (manage.open) manage.close();
      // 保留尚未提交的表单，并沿用另一标签页最新的已看日期。
      if (editor.open && editing) {
        const latest = next.find(item => item.id === editing.id);
        if (!latest) {
          $('#delete').hidden = true;
          $('#edit-heading').textContent = '添加追更';
          formError('该作品已在其他页面删除。保存可将当前内容添加为新作品。');
        } else if (['name', 'link', 'time', 'cover'].some(key => latest[key] !== editing[key])
          || latest.days.join() !== editing.days.join()) {
          formError('该作品已在其他页面修改。保存会覆盖那些修改，取消可查看最新内容。');
        }
        editing = latest;
      }
      shows = next;
      damaged = false;
      warning('');
      render();
      if (!editor.open) toast('已同步其他标签页的片单');
    } catch {
      damaged = true;
      warning('其他标签页的数据无法读取，当前内容已保留。请先导出备份。');
    }
  });

  setTheme(setting('theme') === 'dark');
  if (restored.imported) save(shows, '已从旧版迁移 ' + shows.length + ' 部作品');
  else render();
  if (restored.temporary) $('#storage-info span').textContent = '仅在本次会话有效';
  if (restored.warning && $('#warning').hidden) warning(restored.warning);
})();
