// 日历用本地自然日，星期一至星期日对应 1 至 7。日期字符串不经过 UTC 转换。
const Calendar = (() => {
  'use strict';

  const KEY = 'follow.calendar.v1';
  const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const two = number => String(number).padStart(2, '0');
  const weekday = date => date.getDay() || 7;
  const dateKey = date => [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');

  function shift(date, amount) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 12);
  }

  function weekOf(date) {
    return WEEK.map((_, i) => shift(date, i + 1 - weekday(date)));
  }

  // 原仓库的两份历史示例，共 11 部。只保存每部作品的一份资料。
  const samples = [
    ['卿卿日常', [1, 2, 3, 7], 'https://www.iqiyi.com/v_xqbuvxzo18.html'],
    ['点燃我，温暖你', [1, 2, 3], 'https://v.youku.com/v_show/id_XNTkxNzM1NTgxNg==.html'],
    ['做朋友也没关系', [2], 'https://www.mgtv.com/b/396330/14700722.html'],
    ['机制的恋爱', [2], 'https://www.iqiyi.com/v_24z8tna25xo.html'],
    ['超新星运动会', [3, 4], 'https://v.qq.com/x/cover/mzc00200uv2zp5m/j0041o349id.html'],
    ['时光音乐会', [5], 'https://www.mgtv.com/b/391993/14771036.html'],
    ['最后的赢家', [5], 'https://www.iqiyi.com/v_19jdnkbmwto.html'],
    ['中国潮音', [5], 'https://v.youku.com/v_show/id_XNTIwMDQ3NTY5Ng==.html'],
    ['导演请指教', [5, 6], 'https://v.qq.com/x/cover/mzc00200fll10rg/k004158s3jo.html'],
    ['斗罗大陆', [6], 'https://v.qq.com/x/cover/m441e3rjq9kwpsc/y00419v3mp4.html'],
    ['我们的歌3', [7], 'https://v.qq.com/x/cover/mzc00200kysajl1/e0041v9x2zi.html']
  ];

  function examples() {
    // 按两版节目的先后安排卡片，避免连续三列都是同一张封面。
    return [2, 3, 10, 0, 4, 1, 5, 6, 7, 8, 9].map(cover => {
      const [name, days, link] = samples[cover];
      return { id: 'sample-' + cover, name, days: [...days], link, cover, time: '', watched: [], sample: true };
    });
  }

  function newId() {
    return Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-');
  }

  function safeLink(value) {
    if (typeof value !== 'string' || !/^https?:\/\/[^\s]+$/i.test(value.trim())) return '';
    try {
      const url = new URL(value.trim());
      if (url.username || url.password || !url.hostname) return '';
      return url.href;
    } catch {
      return '';
    }
  }

  const platforms = [
    ['qq.com', '腾讯视频', 'qq'], ['iqiyi.com', '爱奇艺', 'iqiyi'],
    ['youku.com', '优酷', 'youku'], ['mgtv.com', '芒果TV', 'mango'],
    ['bilibili.com', '哔哩哔哩', 'bili'], ['b23.tv', '哔哩哔哩', 'bili'],
    ['youtube.com', 'YouTube', 'youtube'], ['youtu.be', 'YouTube', 'youtube'],
    ['netflix.com', 'Netflix', 'netflix'], ['sohu.com', '搜狐视频', 'sohu']
  ];

  function platform(link) {
    if (!link) return { name: '未设链接', icon: 'link' };
    const host = new URL(link).hostname;
    const found = platforms.find(([suffix]) => host === suffix || host.endsWith('.' + suffix));
    return found ? { name: found[1], icon: found[2] } : { name: host.replace(/^www\./, ''), icon: 'link' };
  }

  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && dateKey(new Date(value + 'T12:00:00')) === value;

  function validCover(cover) {
    if (Number.isInteger(cover)) return cover >= 0 && cover < 12;
    return typeof cover === 'string' && cover.length <= 160000
      && /^data:image\/(?:jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(cover);
  }

  function readBackup(data) {
    if (data?.version !== 1 || !Array.isArray(data.shows)) throw Error('无法识别备份格式');
    const ids = new Set();
    return data.shows.map(item => {
      const { id, name, days, time, link, cover, watched, sample } = item ?? {};
      if (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id) || ids.has(id)
        || typeof name !== 'string' || !name.trim()
        || !Array.isArray(days) || !days.length || days.length > 7
        || !days.every(day => Number.isInteger(day) && day >= 1 && day <= 7)
        || (link !== '' && !safeLink(link))
        || typeof time !== 'string' || (time !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
        || !validCover(cover) || !Array.isArray(watched) || !watched.every(validDate)) {
        throw Error('备份中有无效的片单、日期或链接');
      }
      ids.add(id);
      return {
        id, name: name.trim(), days: [...new Set(days)].sort(), time, link: safeLink(link),
        cover, watched: [...new Set(watched)], sample: sample === true
      };
    });
  }

  // 在惰性的 template 中只读取周标题、文字和链接。旧 DOM 不会进入当前页面。
  function readTable(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const columns = [...template.content.querySelectorAll('.list')];
    if (!columns.length) throw Error('没有找到旧版日历');
    return columns.map(column => ({
      week: column.querySelector('.list_title')?.textContent.trim(),
      list: [...column.querySelectorAll('a')].map(anchor => ({
        name: anchor.textContent.trim(), link: anchor.getAttribute('href')
      }))
    }));
  }

  function migrate(rows, today) {
    const shows = new Map();
    for (const row of rows) {
      const day = WEEK.indexOf(row?.week) + 1;
      if (!day || !Array.isArray(row.list)) throw Error('旧版日历的星期或片单无效');
      for (const source of row.list) {
        if (typeof source?.name !== 'string' || !source.name.trim()) throw Error('旧版节目缺少名称');
        const link = safeLink(source.link);
        // 个人版曾把示例标题截成 5 个字，只对链接和标题都吻合的内置节目补全。
        const index = samples.findIndex(([title, , url]) =>
          url === link && [title, title.slice(0, 5)].includes(source.name.trim()));
        const name = index < 0 ? source.name.trim() : samples[index][0];
        const key = JSON.stringify([name, link]);
        if (!shows.has(key)) {
          shows.set(key, {
            id: newId(), name, link, days: [], time: '', cover: index < 0 ? 11 : index,
            watched: [], sample: false
          });
        }
        const show = shows.get(key);
        if (!show.days.includes(day)) show.days.push(day);
        if (source.islook === true) {
          // Vue 版没有记录具体的观看日。只关联最近一次已到来的更新。
          const last = dateKey(shift(today, -((weekday(today) - day + 7) % 7)));
          if (!show.watched.includes(last)) show.watched.push(last);
        }
      }
    }
    return [...shows.values()].map(show => ({ ...show, days: show.days.sort() }));
  }

  function decode(text, today = new Date()) {
    const raw = text.trim();
    if (raw.startsWith('<')) return migrate(readTable(raw), today);
    const data = JSON.parse(raw);
    return Array.isArray(data) ? migrate(data, today) : readBackup(data);
  }

  function restore() {
    let saved, playlist, table;
    try {
      saved = localStorage.getItem(KEY);
      if (saved === null) {
        playlist = localStorage.getItem('bk_playlist');
        table = localStorage.getItem('bk_update_table');
      }
    } catch {
      return { shows: examples(), temporary: true, warning: '浏览器禁止本地存储，离开页面前请导出备份。' };
    }
    if (saved !== null) {
      try {
        return { shows: readBackup(JSON.parse(saved)) };
      } catch {
        return { shows: [], damaged: true, warning: '本地数据无法读取，原数据已保留。请在数据管理中导出原文件或导入备份。' };
      }
    }

    const rows = [];
    let imported = false;
    let warning = '';
    const today = new Date();
    for (const raw of [playlist, table]) {
      if (raw == null) continue;
      try {
        const source = raw.trim().startsWith('<') ? readTable(raw) : JSON.parse(raw);
        if (!Array.isArray(source)) throw Error();
        migrate(source, today);
        rows.push(...source);
        imported = true;
      } catch {
        warning = '有旧版数据无法识别，已保留原记录。可在数据管理中手动导入。';
      }
    }
    return { shows: imported ? migrate(rows, today) : examples(), imported, warning };
  }

  const encode = shows => JSON.stringify({ version: 1, shows });

  return {
    KEY, WEEK, weekday, dateKey, shift, weekOf, examples, newId, safeLink, platform,
    restore, readBackup, encode, decode
  };
})();
