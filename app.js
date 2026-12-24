(function () {
  'use strict';

  var AR = '٠١٢٣٤٥٦٧٨٩';
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[Number(d)]; }); };
  var daysWord = function (n) { return n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : ar(n) + ' أيام'; };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var loadLabel = function (load, kg) {
    if (load === 'body') return 'وزن الجسم';
    if (load === 'db1') return ar(kg) + ' كيلو، دمبل واحد';
    if (load === 'dbLight') return '١٠ لـ ١٢ كيلو لكل دمبل';
    return ar(kg) + ' كيلو لكل دمبل';
  };

  var SWITCH = new Date(2026, 11, 26);
  var STORE_KEY = 'sabry-workout-day';
  var app = document.getElementById('app');
  var data = null;
  var active = 0;
  var deferredPrompt = null;

  var heavierNow = function () { return Date.now() >= SWITCH.getTime(); };

  function defaultIndex(days) {
    var start = new Date().getDay();
    for (var step = 0; step <= 7; step += 1) {
      for (var i = 0; i < days.length; i += 1) {
        if (days[i].weekday === (start + step) % 7 && !days[i].rest) return i;
      }
    }
    return 0;
  }

  function savedIndex(days) {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw === null) return null;
      var value = Number(raw);
      return days[value] ? value : null;
    } catch (e) {
      return null;
    }
  }

  function remember(index) {
    try { localStorage.setItem(STORE_KEY, String(index)); } catch (e) { /* private mode */ }
  }

  function exerciseCard(ex, kg, heavier, copy) {
    var next = !heavier && ex.next !== ex.now
      ? '<p class="ex-next">من السبت: ' + esc(ex.next) + '</p>'
      : '';
    var note = ex.note ? '<p class="ex-note">' + esc(ex.note) + '</p>' : '';
    var cues = ex.cues.map(function (cue) { return '<li>' + esc(cue) + '</li>'; }).join('');
    return '<article class="ex">' +
      '<img class="ex-img" src="images/' + esc(ex.img) + '.jpg" alt="' + esc(ex.alt) + '" loading="lazy" width="760" height="760">' +
      '<div class="ex-body">' +
        '<h3 class="ex-name">' + esc(ex.name) + '</h3>' +
        '<p class="ex-meta">' + esc(ex.muscle) + '، ' + loadLabel(ex.load, kg) + '</p>' +
        '<p class="ex-dose">' + esc(ex.now) + '</p>' +
        next + note +
        '<ul class="cues">' + cues + '</ul>' +
        '<div class="tempo"><span>' + esc(copy.tempo) + '</span><span>' + esc(copy.rest) + '</span></div>' +
      '</div>' +
    '</article>';
  }

  function weekRow(item) {
    return '<div class="week-row">' +
      '<span class="n">' + esc(item.label) + ': ' + esc(item.focus || 'راحة') + '</span>' +
      '<span class="v">' + (item.rest ? 'راحة' : ar(item.exercises.length) + ' تمارين') + '</span>' +
    '</div>';
  }

  function render() {
    var days = data.days;
    var day = days[active];
    var heavier = heavierNow();
    var kg = heavier ? 20 : 10;
    var daysLeft = Math.ceil((SWITCH.getTime() - Date.now()) / 86400000);

    var chips = days.map(function (item, index) {
      return '<button type="button" class="day" data-day="' + index + '" aria-pressed="' + (index === active) + '">' + esc(item.label) + '</button>';
    }).join('');

    var body;
    if (day.rest) {
      body = '<p class="rest">يوم راحة. مشي خفيف وتمدد، ومن غير أوزان. الراحة جزء من التمرين مش زيادة عليه.</p>';
    } else {
      var cards = day.exercises.map(function (ex) { return exerciseCard(ex, kg, heavier, data); }).join('');
      body = '<div class="grid">' + cards + '</div>' +
        '<p class="finisher">' + esc(data.finisher) + '</p>';
    }

    app.innerHTML =
      '<header class="head">' +
        '<h1>' + esc(data.title) + '</h1>' +
        '<p class="fact">' + esc(data.fact) + '</p>' +
        '<p class="intro">' + esc(data.intro) + '</p>' +
      '</header>' +
      '<img class="cover" src="images/cover.jpg" alt="' + esc(data.coverAlt) + '" width="1200" height="800">' +
      '<button type="button" class="install" id="install" hidden>ثبّت التطبيق على شاشتك</button>' +
      '<div class="load">' +
        '<div class="load-row"><span class="load-k">دلوقتي</span><span class="load-v">' +
          (heavier ? 'دمبلين ٢٠ كيلو، ٢٠ في كل إيد' : 'دمبلين ١٠ كيلو، ١٠ في كل إيد') +
        '</span></div>' +
        '<div class="load-row"><span class="load-k">' + (heavier ? 'قبل كده' : 'من السبت ٢٦ ديسمبر') + '</span><span class="load-n">' +
          (heavier ? 'كان ١٠ كيلو في كل إيد' : '٢٠ كيلو في كل إيد') +
        '</span></div>' +
        '<div class="load-row"><span class="load-k">الرفرفة الجانبية والخلفية</span><span class="load-n">١٠ لـ ١٢ كيلو، ثابتة</span></div>' +
        '<p class="load-note">' +
          (heavier
            ? 'الصفحة اتحوّلت لوحدها على الوزن الجديد، والتكرارات قلت معاه. الرفرفة الجانبية والخلفية فضلت ١٠ لـ ١٢ كيلو زي ما هي.'
            : 'باقي ' + daysWord(daysLeft) + '، والصفحة هتغيّر الوزن والتكرارات لوحدها. الرفرفة الجانبية والخلفية مش بتتغير معاهم.') +
        '</p>' +
      '</div>' +
      '<div class="days" role="group" aria-label="أيام الأسبوع">' + chips + '</div>' +
      '<section class="panel">' +
        '<div class="panel-head">' +
          '<h2>' + esc(day.label) + ': ' + esc(day.focus || 'راحة') + '</h2>' +
          (day.rest ? '' : '<span class="eyebrow">' + esc(day.god) + '</span>') +
        '</div>' +
        body +
      '</section>' +
      '<div class="week"><p class="week-label">الأسبوع كله</p>' + days.map(weekRow).join('') + '</div>' +
      '<p class="foot">الصور مرسومة للتطبيق ده. الأرقام نقطة بداية: لو آخر تكرار سهل زوّد مجموعة، ولو الفورم باظ قلل التكرار. الرفرفة الجانبية والخلفية آخرها ١٢ كيلو.</p>';

    if (deferredPrompt) {
      var btn = document.getElementById('install');
      if (btn) btn.hidden = false;
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target.closest('[data-day]');
    if (!target) return;
    var index = Number(target.getAttribute('data-day'));
    if (!data || !data.days[index]) return;
    active = index;
    remember(index);
    render();
    var panel = document.querySelector('.panel');
    if (panel) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    var btn = document.getElementById('install');
    if (btn) btn.hidden = false;
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    var btn = document.getElementById('install');
    if (btn) btn.hidden = true;
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('#install') || !deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () {
      deferredPrompt = null;
      var btn = document.getElementById('install');
      if (btn) btn.hidden = true;
    }).catch(function () {});
  });

  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {});
  }

  fetch('workout.json', { cache: 'no-cache' })
    .then(function (res) { return res.json(); })
    .then(function (json) {
      data = json;
      var saved = savedIndex(data.days);
      active = saved === null ? defaultIndex(data.days) : saved;
      render();
      registerWorker();
    })
    .catch(function () {
      app.innerHTML = '<p class="loading">مش قادر يحمّل التمرين. افتح الصفحة تاني وانت متصل بالنت.</p>';
    });
})();
