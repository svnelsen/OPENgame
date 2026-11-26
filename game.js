"use strict";

const app = document.querySelector("#app");
const notice = document.querySelector("#notice");
const storageKey = "meridian-opengame-v1";
const effects = new Audio();
const voice = new Audio();
const music = new Audio("./audio/music/background.mp3");
music.loop = true;
music.volume = 0.055;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let saved = { records: {}, completed: {}, effects: true, music: false };
try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (data && typeof data === "object") saved = { ...saved, ...data };
} catch { /* The game can run with storage disabled. */ }

let active;
let voiceJob;
let noticeTimer;
let drag;

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); }
  catch { /* Keep progress in memory for this visit. */ }
}

function tell(text = "") {
  clearTimeout(noticeTimer);
  notice.textContent = text;
  if (text) noticeTimer = setTimeout(() => { notice.textContent = ""; }, 2300);
}

function syncMusic() {
  if (saved.music && !voiceJob && !document.hidden && !active?.paused) {
    music.play().catch(() => {});
  } else music.pause();
}

function stopVoice() {
  voiceJob?.finish(false);
  voice.pause();
}

function effect(name, quiet = false) {
  if (!saved.effects || (voiceJob && !quiet) || document.hidden || active?.paused) return;
  effects.volume = quiet ? 0.12 : 0.5;
  effects.src = "./audio/effects/" + name + ".mp3";
  effects.play().catch(() => {});
}

function playVoice(folder, name, { rate = 1, onStart, whole = false } = {}) {
  stopVoice();
  tell();
  effects.pause();
  const useSpeech = whole || (folder === "words" && !wordFiles[name.toLowerCase()]);

  return new Promise(resolve => {
    let timeout;
    let utterance;
    let remaining = 8000;
    let deadline;
    const synth = window.speechSynthesis;
    const current = () => voiceJob === job;

    function finish(ok) {
      if (!current()) return;
      voiceJob = undefined;
      clearTimeout(timeout);
      voice.onplaying = voice.onended = voice.onerror = null;
      voice.pause();
      if (utterance) {
        utterance.onstart = utterance.onend = utterance.onerror = null;
        if (!ok) synth.cancel();
      }
      syncMusic();
      resolve(ok);
    }

    function fail() {
      if (!current()) return;
      tell(useSpeech ? "Озвучка en-GB недоступна." : "Запись недоступна. Можно продолжить игру.");
      finish(false);
    }

    function resume() {
      deadline = performance.now() + remaining;
      timeout = setTimeout(fail, remaining);
      if (utterance) {
        synth.resume();
      } else {
        voice.play().catch(error => { if (error.name !== "AbortError") fail(); });
      }
    }

    const job = {
      finish, resume,
      pause() {
        clearTimeout(timeout);
        remaining = Math.max(1, deadline - performance.now());
        if (utterance) synth.pause();
        else voice.pause();
      },
    };
    voiceJob = job;
    syncMusic();

    if (useSpeech) {
      if (!synth || !window.SpeechSynthesisUtterance) return fail();
      const voices = synth.getVoices();
      const british = voices.filter(item => /^en[-_]GB$/i.test(item.lang));
      utterance = new SpeechSynthesisUtterance(name);
      const selected = british.find(item => item.localService) || british[0];
      if (voices.length && !selected) {
        utterance = undefined;
        return fail();
      }
      if (selected) utterance.voice = selected;
      utterance.lang = "en-GB";
      utterance.rate = rate;
      utterance.onstart = () => { if (current()) onStart?.(); };
      utterance.onend = () => finish(true);
      utterance.onerror = fail;
      deadline = performance.now() + remaining;
      timeout = setTimeout(fail, remaining);
      try { synth.speak(utterance); } catch { fail(); }
    } else {
      voice.onplaying = () => { if (current()) onStart?.(); };
      voice.onended = () => finish(true);
      voice.onerror = fail;
      voice.playbackRate = rate;
      voice.src = folder === "words" ? wordFiles[name.toLowerCase()] : folder === "long" ? vowelNames[name] : "./audio/short-vowels/" + name + ".mp3";
      resume();
    }
  });
}


function button(action, label, extra = "") {
  return '<button type="button" class="action" data-action="' + action + '" ' + extra + '>' + label + '</button>';
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function house(kind, inside = "") {
  return '<span aria-hidden="true" class="house-art ' + kind + '"><span class="chimney"></span><span class="roof"></span><span class="walls">' +
    '<span class="window"></span><span class="house-face"></span><span class="doorway"><span class="door"></span></span><span class="lock">' +
    (kind === "open" ? "🔓" : "🔒") + '</span></span></span><strong>' +
    (kind === "open" ? "Открытый слог" : "Закрытый слог") + '</strong><small lang="en">' +
    (kind === "open" ? "Open" : "Closed") + '</small>' + inside;
}

function leave() {
  closeReading();
  closeWorksheet();
  active?.movement?.cancel();
  clearTimeout(active?.advance);
  active = undefined;
  stopVoice();
  effects.pause();
  tell();
}

function menu() {
  leave();
  app.innerHTML = `
    <div class="home">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow" lang="en">THE MAGIC VOWEL HOUSES</p>
          <h1>Волшебные<br>домики <em>гласных</em></h1>
          <p>В закрытом слоге гласная обычно произносит короткий звук. В открытом она часто называет своё имя.</p>
          <div class="home-progress"><span>Пройдено <b>${Object.keys(saved.completed).length} из 6</b></span><progress max="6" value="${Object.keys(saved.completed).length}" aria-label="Пройдено разделов"></progress></div>
        </div>
        <div class="village"><span class="cloud c1"></span><span class="cloud c2"></span><span class="spark s1">✦</span><span class="spark s2">✧</span><span class="spark s3">✦</span>
          <div class="house closed">${house("closed")}</div><div class="house open">${house("open")}</div></div>
      </section>
      <h2 class="choose-title">Во что сыграем?</h2>
      <div class="menu-grid">${sections.map(([name, detail, icon], id) => `
        <button type="button" class="menu-card" data-section="${id}">
          <span class="menu-icon" aria-hidden="true">${icon}</span><span><strong lang="en">${name}</strong><small>${detail}</small></span>
          <span class="menu-check" aria-hidden="true">${saved.completed[id] ? "✓" : ""}</span>
        </button>`).join("")}</div>
    </div>`;
  window.scrollTo(0, 0);
}

function start(id) {
  leave();
  window.scrollTo(0, 0);
  if (id === 4) return openReading(id);
  if (id === 5) return openWorksheet();
  active = { id, index: 0, busy: false };
  if (id === 1) active.items = shuffle([
    ...shuffle(openWords).slice(0, 8).map(word => ({ word, kind: "open" })),
    ...shuffle(closedWords).slice(0, 8).map(word => ({ word, kind: "closed" })),
  ]);
  if (id === 3) {
    const picked = [...shuffle(openWords).slice(0, 3), ...shuffle(memoryClosed).slice(0, 3)];
    active.cards = shuffle(picked.flatMap(word => [
      { word, audio: false, state: "closed" }, { word, audio: true, state: "closed" },
    ]));
    active.first = null;
  }
  draw(active);
}

function frame(title, instructions, contents, count = "") {
  app.innerHTML = '<section class="screen surface"><header class="stage-header">' +
    button("menu", "‹ Меню") + '<h1 lang="en">' + title + '</h1><span class="counter">' + count +
    '</span></header><p class="instruction">' + instructions + '</p>' + contents + '</section>';
}

function draw(round) {
  let instructions, contents, count;
  if (round.id === 0) {
    instructions = round.items ? "Послушай имя буквы и выбери её." : "Послушай короткий звук и имя каждой буквы.";
    contents = round.items ? '<div class="quiz">' +
      button("play-vowel", "🔊 Послушать") + '<div class="quiz-choices">' +
      vowels.map(vowel => '<button class="letter" lang="en" data-guess="' + vowel + '"' +
        (round.busy ? " disabled" : "") + '>' + vowel.toUpperCase() + vowel + '</button>').join("") + '</div></div>' :
      '<div class="vowels">' + vowels.map(vowel => '<article class="vowel"><strong lang="en">' +
        vowel.toUpperCase() + vowel + '</strong><button data-short="' + vowel + '">🔒 Короткий звук</button>' +
        '<button data-long="' + vowel + '">🔓 Имя буквы</button></article>').join("") +
      '</div><div class="center">' + button("quiz", "Начать игру", 'data-primary') + '</div>';
    count = round.items ? round.index + 1 + " / 5" : "";
  } else if (round.id === 1) {
    instructions = "Прочитай слово и выбери его домик. Нажми на слово, если хочешь его услышать.";
    const item = round.items[round.index];
    contents = '<div class="center"><button class="word-card token" data-word="' + item.word + '">' +
      '<span lang="en">' + item.word + '</span> <span aria-hidden="true">🔊</span></button></div>' +
      '<div class="house-row">' + ["closed", "open"].map(kind => '<button class="house ' + kind +
        '" data-house="' + kind + '">' + house(kind, '<span class="house-score">' +
          round.items.slice(0, round.index).filter(entry => entry.kind === kind).length + ' / 8</span>') + '</button>').join("") + '</div>';
    count = round.index + 1 + " / 16";
  } else if (round.id === 2) {
    const [before, after, closedIPA, openIPA] = doorPairs[round.index];
    const opened = round.opened;
    instructions = opened ? "Послушай оба слова и сравни, как звучит гласная." : "Прочитай слово. Нажми на последнюю согласную, чтобы открыть дверь.";
    contents = '<div class="door-stage"><div class="house ' + (opened ? "open" : "closed") + '">' +
      house(opened ? "open" : "closed") + '</div><div><div class="door-word" lang="en">' +
      [...(opened ? after : before)].map((letter, i) =>
        !opened && i === before.length - 1 ? '<button class="letter last" data-action="unlock" aria-label="Убрать ' +
          letter + ' и открыть дверь">' + letter + '<small aria-hidden="true">🔒</small></button>' :
          '<span class="letter' + (opened && /[aeiou]/.test(letter) ? " long-letter" : "") + '">' + letter + '</span>').join("") +
      '</div>' + (opened ? '<div class="compare"><button data-word="' + before + '">' + before + ' <small>' +
        closedIPA + '</small> 🔊</button><span aria-hidden="true">→</span><button data-word="' + after + '">' +
        after + ' <small>' + openIPA + '</small> 🔊</button></div>' + button("next-door", "Дальше") :
        '<button data-word="' + before + '">🔊 Послушать слово</button>') + '</div></div>';
    count = round.index + 1 + " / 8";
  } else {
    instructions = "Открой две карточки. Найди слово и карточку, на которой оно звучит.";
    contents = '<div class="memory">' + round.cards.map((card, i) => '<button type="button" lang="' +
      (card.audio ? "ru" : "en") + '" class="memory-card ' + card.state + '" data-card="' + i + '"' +
      (card.state !== "closed" || round.busy ? " disabled" : "") + ' aria-label="' +
      (card.state === "gone" ? "Пара найдена" : card.state === "closed" ? "Открыть карточку " + (i + 1) :
        card.audio ? "Звучание слова" : card.word) + '">' +
      (card.state === "closed" ? "✦" : card.audio ? "🔊" : card.word) + '</button>').join("") + '</div>';
    count = round.index + " / 6";
  }
  frame(sections[round.id][0], instructions, contents, count);
}

function complete(id) {
  saved.completed[id] = true;
  save();
}

function finish(round) {
  complete(round.id);
  stopVoice();
  effect("win");
  frame(sections[round.id][0], "Отличная работа! Раздел пройден.", '<div class="finish"><span aria-hidden="true">★</span>' +
    button("repeat", "Сыграть ещё раз", 'data-primary') + '</div>');
}

function wrong(message = "Попробуй ещё раз.") {
  effect("wrong");
  tell(message);
}

const waitFor = ms => new Promise(resolve => setTimeout(resolve, ms));
const playWord = word => playVoice("words", word, { rate: 0.92 });

async function guess(round, vowel, control) {
  if (round.busy) return;
  if (vowel !== round.items[round.index]) {
    stopVoice();
    return wrong();
  }
  round.busy = true;
  control.classList.add("correct");
  stopVoice();
  effect("ping");
  await waitFor(140);
  if (active !== round) return;
  await playVoice("long", vowel);
  if (active !== round) return;
  if (++round.index === round.items.length) return finish(round);
  round.busy = false;
  draw(round);
}

async function send(round, kind, target) {
  if (round.busy) return;
  const item = round.items[round.index];
  stopVoice();
  if (kind !== item.kind) return wrong("Попробуй другой домик.");
  round.busy = true;
  const source = app.querySelector("[data-word]");
  animateBlock(round, source, source.getBoundingClientRect(), target.querySelector(".doorway").getBoundingClientRect());
  source.style.visibility = "hidden";
  await Promise.all([playWord(item.word), waitFor(reducedMotion.matches ? 0 : 350)]);
  if (active !== round) return;
  if (++round.index === round.items.length) return finish(round);
  round.busy = false;
  effect("ping");
  draw(round);
}

function scheduleDoor(round, delay = 4300) {
  clearTimeout(round.advance);
  round.advance = setTimeout(() => nextDoor(round), delay);
}

function nextDoor(round) {
  if (active !== round || !round.opened) return;
  clearTimeout(round.advance);
  stopVoice();
  round.doorAudio++;
  if (++round.index === doorPairs.length) return finish(round);
  round.opened = false;
  draw(round);
}

async function unlock(round) {
  if (round.opened) return;
  const serial = round.doorAudio = (round.doorAudio || 0) + 1;
  round.opened = true;
  draw(round);
  stopVoice();
  effect("pop");
  await waitFor(150);
  if (active !== round || !round.opened || serial !== round.doorAudio) return;
  await playWord(doorPairs[round.index][1]);
  if (active === round && round.opened && serial === round.doorAudio) scheduleDoor(round);
}

async function sayDoorWord(round, word) {
  if (!round.opened) return playWord(word);
  const serial = ++round.doorAudio;
  clearTimeout(round.advance);
  await playWord(word);
  if (active === round && round.opened && serial === round.doorAudio) scheduleDoor(round);
}

app.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control || control.disabled) return;
  const { action, section, short, long, guess: vowel, word, house: kind, card } = control.dataset;
  if (section !== undefined) return start(Number(section));
  if (!active) return;
  const round = active;
  if (action === "repeat") return start(round.id);
  if (action === "quiz") {
    stopVoice();
    round.items = shuffle(vowels);
    return draw(round);
  }
  if (action === "play-vowel" && !round.busy) return void playVoice("long", round.items[round.index]);
  if (short) return void playVoice("short", short);
  if (long) return void playVoice("long", long);
  if (vowel) return void guess(round, vowel, control);
  if (kind) return void send(round, kind, control);
  if (word && !round.busy) return void (round.id === 2 ? sayDoorWord(round, word) : playWord(word));
  if (action === "unlock") return void unlock(round);
  if (action === "next-door") return nextDoor(round);
  if (card !== undefined) return void flip(round, Number(card));
});

document.addEventListener("click", event => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  if (control.dataset.action === "menu") menu();
  if (control.dataset.action === "music") {
    saved.music = !saved.music;
    save();
    syncMusicButton();
    syncMusic();
  }
});

function syncMusicButton() {
  document.querySelectorAll('[data-action="music"]').forEach(control => {
    control.setAttribute("aria-pressed", saved.music);
    control.textContent = "Музыка " + (saved.music ? "✓" : "×");
  });
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopVoice();
    effects.pause();
  }
  syncMusic();
});

function floatingBlock(source, from) {
  const block = source.cloneNode(true);
  block.className = "token flight";
  block.tabIndex = -1;
  block.disabled = true;
  block.removeAttribute("data-word");
  block.setAttribute("aria-hidden", "true");
  Object.assign(block.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
  app.append(block);
  return block;
}

function animateBlock(round, source, from, to, returns = false) {
  if (reducedMotion.matches) return;
  const block = floatingBlock(source, from);
  const movement = block.animate([
    { transform: "translate(0,0) scale(1)", opacity: 1 },
    { transform: "translate(" + (to.left + (to.width - from.width) / 2 - from.left) + "px," +
      (to.top + (to.height - from.height) / 2 - from.top) + "px) scale(" + (returns ? "1" : ".38") + ")", opacity: returns ? 1 : .2 },
  ], { duration: returns ? 180 : 350, easing: returns ? "ease-out" : "ease-in-out" });
  round.movement = movement;
  movement.finished.catch(() => {}).finally(() => {
    block.remove();
    if (returns) source.style.visibility = "";
    if (round.movement === movement) round.movement = undefined;
  });
}

async function flip(round, index) {
  const card = round.cards[index];
  if (round.busy || card.state !== "closed") return;
  const first = round.first;
  card.state = "open";
  // Only audio cards speak. A second recording replaces the first.
  const spoken = card.audio ? playVoice("words", card.word) : round.firstVoice;
  if (first === null) {
    round.first = index;
    round.firstVoice = spoken;
    if (!spoken) effect("click");
    draw(round, '[data-card]:not(:disabled)');
    return;
  }
  round.busy = true;

  draw(round);
  await spoken;
  if (active !== round) return;
  const other = round.cards[first];
  const match = other.word === card.word && other.audio !== card.audio;
  effect(match ? "ping" : "wrong");
  await waitFor(match ? 320 : 680);
  if (active !== round) return;
  card.state = other.state = match ? "gone" : "closed";
  if (match) round.index++;
  if (round.index === 6) return finish(round, true);
  round.first = null;
  round.firstVoice = null;
  round.busy = false;

  draw(round, '[data-card]:not(:disabled)');
}
