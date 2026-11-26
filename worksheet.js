"use strict";

const circleWords = "me cat go sit he cup she not we hi".split(" ");
const sortWords = "me met he hen go got".split(" ");
const selectWords = "me bet we hot she got he sit go not".split(" ");
const sentenceOrder = [1, 3, 0, 2];
const sentences = lessons.reading.map(pyramid => pyramid.lines.at(-1));
const snakeText = "meheshewebegosohinoI";
const ranges = [];
let offset = 0;
for (const word of "me he she we be go so hi no I".split(" ")) {
  ranges.push([offset, offset + word.length - 1]);
  offset += word.length;
}

const taskTitles = [
  "Прочитай слова и обведи гласные.",
  "Распредели слова по домикам.",
  "Выбери только слова с открытым слогом.",
  "Соедини одинаковые предложения.",
  "Найди и обведи в змейке все слова из урока.",
];

let worksheet;
let sheetGesture;
let ignoreSheetClick = false;

function freshWorksheet() {
  return { circle: [], sort: [], select: [], pairs: [], snake: [], name: "" };
}

function openWorksheet() {
  worksheet = { data: saved.sheet || freshWorksheet(), group: "", pair: null, anchor: null };
  frame("WORKSHEET", "Читай и выполняй задания по порядку.", '<div class="sheet"></div>');
  drawWorksheet();
}

function closeWorksheet() {
  worksheet = undefined;
  sheetGesture?.ghost?.remove();
  sheetGesture = undefined;
}

function groupOf(word) {
  return openWords.includes(word) ? "open" : "closed";
}

function taskCount(data) {
  return ["circle", "sort", "select", "pairs", "snake"].filter((key, i) =>
    data[key].length === [10, 6, 5, 4, 10][i]).length;
}

function taskPanel(index, body, detail = "") {
  return '<section class="task"><h2><span>' + (index + 1) + '</span>' + taskTitles[index] +
    '</h2>' + (detail ? '<p>' + detail + '</p>' : '') + body + '</section>';
}

function sentenceBoard(data) {
  return '<div class="sentence-board"><svg class="sentence-lines" aria-hidden="true"></svg>' +
    [sentences.map((_, i) => i), sentenceOrder].map((order, side) =>
      '<div class="sentence-col side-' + side + '">' + order.map(i => {
        const paired = data.pairs.includes(i);
        const selected = !paired && worksheet.pair?.id === i && worksheet.pair?.side === side;
        return '<div class="sentence"><button class="sentence-text" lang="en" data-sentence="' + i +
          '">' + (side ? sentences[i].toUpperCase() : sentences[i]) + ' <span aria-hidden="true">🔊</span></button>' +
          '<button class="join' + (paired ? ' paired' : '') + '" data-join="' + i + '" data-side="' + side +
          '" aria-label="Соединить: ' + sentences[i] + '" aria-pressed="' + selected + '"' +
          (paired ? ' disabled' : '') + '>●</button></div>';
      }).join("") + '</div>').join("") + '</div>';
}

function drawPairLines() {
  const board = app.querySelector(".sentence-board");
  if (!worksheet || !board) return;
  const box = board.getBoundingClientRect();
  const svg = board.querySelector("svg");
  svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
  svg.innerHTML = worksheet.data.pairs.map(id => {
    const [a, b] = [...board.querySelectorAll('[data-join="' + id + '"]')].map(dot => {
      const rect = dot.getBoundingClientRect();
      return [rect.left + rect.width / 2 - box.left, rect.top + rect.height / 2 - box.top];
    });
    const middle = (a[0] + b[0]) / 2;
    return '<path d="M' + a.join(' ') + ' C' + middle + ' ' + a[1] + ', ' + middle + ' ' + b[1] +
      ', ' + b.join(' ') + '"/>';
  }).join("");
}
window.addEventListener("resize", drawPairLines);

function drawWorksheet() {
  const { data } = worksheet;
  const count = taskCount(data);
  const circle = '<div class="sheet-words">' + circleWords.map(word => '<div class="letter-word" lang="en">' +
    [...word].map((letter, i) => '<button data-circle="' + word + ':' + i + '" aria-pressed="' +
      (data.circle.includes(word) && /[aeiou]/.test(letter)) + '">' + letter + '</button>').join("") + '</div>').join("") + '</div>';
  const sorting = '<div class="sheet-words sort-tray">' + sortWords.map(word =>
    '<button class="chip" lang="en" data-sort="' + word + '" aria-pressed="' + (worksheet.group === word) +
    '"' + (data.sort.includes(word) ? ' hidden' : '') + '>' + word + '</button>').join("") + '</div>' +
    '<div class="house-row sheet-houses">' + ["open", "closed"].map(kind => '<button class="house ' + kind +
      '" data-drop="' + kind + '">' + house(kind, '<span class="sorted" lang="en">' +
      data.sort.filter(word => groupOf(word) === kind).join(" · ") + '</span>') + '</button>').join("") + '</div>';
  const selection = '<div class="sheet-words">' + selectWords.map(word => '<button class="chip" lang="en" data-select="' +
    word + '" aria-pressed="' + data.select.includes(word) + '">' + word + '</button>').join("") + '</div>';
  const snake = '<div class="snake"><span class="snake-head" aria-hidden="true">🐍</span><div class="snake-body" lang="en">' +
    [...snakeText].map((letter, i) => {
      const found = data.snake.find(start => {
        const range = ranges.find(([left]) => left === start);
        return range && i >= start && i <= range[1];
      });
      return '<button data-snake="' + i + '" aria-pressed="' + (found !== undefined || worksheet.anchor === i) +
        '" class="' + (found !== undefined ? 'found shade-' + (ranges.findIndex(([start]) => start === found) % 2) :
          worksheet.anchor === i ? 'anchor' : '') + '">' + letter + '</button>';
    }).join("") + '</div></div>';
  const sheet = app.querySelector(".sheet");
  sheet.innerHTML = '<div class="sheet-progress"><strong>Выполнено заданий: ' + count + ' из 5</strong>' +
    '<progress max="5" value="' + count + '" aria-label="Выполнено заданий"></progress></div>' +
    taskPanel(0, circle) + taskPanel(1, sorting, "Перетащи слово или нажми на слово, а потом на домик.") +
    taskPanel(2, selection) + taskPanel(3, sentenceBoard(data), "Нажми на точки рядом с одинаковыми предложениями. Нажми на текст, чтобы услышать его.") +
    taskPanel(4, snake, "Проведи по буквам или нажми на первую и последнюю буквы слова.") +
    '<div class="sheet-finish">' + (count === 5 ? '<h2>Отличная работа!</h2><p>Все пять заданий выполнены.</p>' +
      '<label>Твоё имя <input id="child-name" maxlength="60" autocomplete="given-name"></label> ' +
      button("worksheet-png", "Скачать рабочий лист · PNG", "data-primary") : '') +
      button("worksheet-reset", "Начать заново") + '</div>';
  const input = sheet.querySelector("input");
  if (input) input.value = data.name;
  drawPairLines();
}

function correctAnswer(key, value) {
  const { data } = worksheet;
  if (data[key].includes(value)) return;
  const previousCount = taskCount(data);
  data[key].push(value);
  saved.sheet = data;
  if (taskCount(data) === 5 && previousCount < 5) {
    complete(5);
    effect("win");
  } else {
    save();
    effect("ping");
  }
  drawWorksheet();
}

function sortWorksheet(word, kind) {
  if (!sortWords.includes(word)) return tell("Сначала выбери слово.");
  if (groupOf(word) !== kind) return wrong("Попробуй другой домик.");
  worksheet.group = "";
  correctAnswer("sort", word);
}

function chooseSnake(first, last) {
  const start = Math.min(first, last);
  const end = Math.max(first, last);
  worksheet.anchor = null;
  if (!ranges.some(([a, b]) => a === start && b === end)) {
    drawWorksheet();
    return wrong();
  }
  if (worksheet.data.snake.includes(start)) return drawWorksheet();
  correctAnswer("snake", start);
}

app.addEventListener("click", event => {
  if (!worksheet || ignoreSheetClick) return;
  const control = event.target.closest("button");
  if (!control || control.disabled) return;
  const { action, circle, sort, drop, select, sentence, join, side, snake } = control.dataset;
  if (action === "worksheet-png") return drawWorksheetPNG();
  if (action === "worksheet-reset") {
    stopVoice();
    saved.sheet = freshWorksheet();
    save();
    openWorksheet();
    window.scrollTo(0, 0);
  }
  if (circle) {
    const [word, index] = circle.split(":");
    if (!/[aeiou]/.test(word[Number(index)])) return wrong();
    return correctAnswer("circle", word);
  }
  if (sort) {
    worksheet.group = sort;
    app.querySelectorAll("[data-sort]").forEach(item => item.setAttribute("aria-pressed", item === control));
  }
  if (drop) return sortWorksheet(worksheet.group, drop);
  if (select) {
    if (groupOf(select) !== "open") return wrong();
    return correctAnswer("select", select);
  }
  if (sentence !== undefined) return void playVoice("words", sentences[Number(sentence)], { whole: true, rate: 0.92 });
  if (join !== undefined) {
    const id = Number(join);
    const first = worksheet.pair;
    if (!first || first.side === side) {
      worksheet.pair = { id, side };
      app.querySelectorAll("[data-join]").forEach(item => item.setAttribute("aria-pressed", item === control));
      return;
    }
    if (first.id !== id) return wrong("Найди такое же предложение.");
    worksheet.pair = null;
    return correctAnswer("pairs", id);
  }
  if (snake !== undefined) {
    const index = Number(snake);
    if (worksheet.anchor !== null) return chooseSnake(worksheet.anchor, index);
    worksheet.anchor = index;
    control.classList.add("anchor");
    control.setAttribute("aria-pressed", "true");
  }
});

app.addEventListener("input", event => {
  if (!worksheet || event.target.id !== "child-name") return;
  worksheet.data.name = event.target.value;
  saved.sheet = worksheet.data;
  save();
});

app.addEventListener("pointerdown", event => {
  if (!worksheet || !event.isPrimary || event.button !== 0) return;
  ignoreSheetClick = false;
  const source = event.target.closest("[data-sort], [data-snake]");
  if (!source) return;
  sheetGesture = { source, id: event.pointerId, x: event.clientX, y: event.clientY };
});

document.addEventListener("pointermove", event => {
  const gesture = sheetGesture;
  if (!gesture || gesture.id !== event.pointerId) return;
  if (!gesture.moved && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 8) return;
  if (!gesture.moved) gesture.source.setPointerCapture(event.pointerId);
  gesture.moved = true;
  if (!gesture.source.dataset.sort) return;
  if (!gesture.ghost) {
    gesture.ghost = document.createElement("span");
    gesture.ghost.className = "chip drag-ghost";
    gesture.ghost.textContent = gesture.source.textContent;
    document.body.append(gesture.ghost);
  }
  gesture.ghost.style.left = event.clientX + "px";
  gesture.ghost.style.top = event.clientY + "px";
});

document.addEventListener("pointerup", event => {
  const gesture = sheetGesture;
  if (!gesture || gesture.id !== event.pointerId) return;
  sheetGesture = undefined;
  gesture.ghost?.remove();
  if (!worksheet || !gesture.moved) return;
  const end = document.elementFromPoint(event.clientX, event.clientY);
  const { sort, snake } = gesture.source.dataset;
  ignoreSheetClick = true;
  setTimeout(() => { ignoreSheetClick = false; }, 350);
  const kind = end?.closest("[data-drop]")?.dataset.drop;
  const last = end?.closest("[data-snake]")?.dataset.snake;
  if (sort && kind) sortWorksheet(sort, kind);
  if (snake !== undefined && last !== undefined) chooseSnake(Number(snake), Number(last));
});

document.addEventListener("pointercancel", event => {
  if (sheetGesture?.id !== event.pointerId) return;
  sheetGesture.ghost?.remove();
  sheetGesture = undefined;
});

function drawWorksheetPNG() {
  const input = app.querySelector("#child-name");
  const name = input.value.trim();
  if (!name) {
    input.focus();
    return tell("Впиши своё имя, чтобы сохранить результат.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1510;
  const ctx = canvas.getContext("2d");
  const purple = "#532681", ink = "#29173e", yellow = "#ffe581";
  function box(x, y, w, h, color, radius = 18) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }
  function label(value, x, y, size = 30, color = ink, max = 960) {
    ctx.fillStyle = color;
    ctx.font = "700 " + size + "px system-ui";
    ctx.fillText(value, x, y, max);
  }

  box(0, 0, 1080, 1510, "#f2e9ff", 0);
  box(0, 0, 1080, 205, purple, 0);
  label("Meridian School — Reading Marathon — Lesson 3", 52, 52, 30, "#fff");
  label("WORKSHEET · Open Syllable", 52, 117, 48, "#fff");
  label(name, 52, 174, 38, "#fff", 740);
  label("5 из 5", 865, 174, 38, yellow);
  const tops = [225, 420, 688, 880, 1262];
  const heights = [175, 248, 172, 362, 180];
  tops.forEach((top, i) => {
    box(40, top, 1000, heights[i], "#fff");
    label((i + 1) + ". " + taskTitles[i], 64, top + 44, 28, purple);
  });

  circleWords.forEach((word, i) => {
    const x = 77 + i % 5 * 188;
    const y = 316 + Math.floor(i / 5) * 57;
    const letters = [...word];
    ctx.font = "700 35px system-ui";
    const first = letters.findIndex(letter => /[aeiou]/.test(letter));
    const start = x + ctx.measureText(word.slice(0, first)).width;
    const width = ctx.measureText(letters[first]).width;
    if (worksheet.data.circle.includes(word)) box(start - 3, y - 30, width + 6, 36, yellow);
    label(word, x, y, 35);
  });

  ["open", "closed"].forEach((kind, i) => {
    const x = 75 + i * 486;
    const color = i ? "#e8d8ff" : yellow;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, 535);
    ctx.lineTo(x + 222, 479);
    ctx.lineTo(x + 445, 535);
    ctx.fill();
    box(x, 529, 445, 111, color);
    label(i ? "Closed · Закрытый слог" : "Open · Открытый слог", x + 24, 570, 27);
    label(worksheet.data.sort.filter(word => groupOf(word) === kind).join("  ·  "), x + 24, 614, 33);
  });

  selectWords.forEach((word, i) => {
    const x = 76 + i % 5 * 187;
    const y = 778 + Math.floor(i / 5) * 56;
    if (worksheet.data.select.includes(word)) box(x - 7, y - 27, 109, 36, yellow);
    label(word, x, y, 31);
  });

  ctx.strokeStyle = "#8449bd";
  ctx.lineWidth = 5;
  const row = i => 970 + i * 70;
  for (const id of worksheet.data.pairs) {
    const a = row(id) - 7, b = row(sentenceOrder.indexOf(id)) - 7;
    ctx.beginPath();
    ctx.moveTo(453, a);
    ctx.bezierCurveTo(518, a, 548, b, 612, b);
    ctx.stroke();
  }
  sentences.forEach((sentence, i) => label(sentence, 67, row(i), 28, ink, 369));
  sentenceOrder.forEach((id, i) => label(sentences[id].toUpperCase(), 628, row(i), 25, ink, 378));

  box(69, 1328, 944, 80, "#e6f4d5", 40);
  label("🐍", 84, 1386, 40);
  let x = 152;
  ranges.forEach(([start, end], i) => {
    const word = snakeText.slice(start, end + 1);
    ctx.font = "700 40px system-ui";
    const width = ctx.measureText(word).width;
    if (worksheet.data.snake.includes(start)) box(x - 3, 1346, width + 8, 50, i % 2 ? "#ebd9ff" : yellow, 12);
    label(word, x, 1386, 40);
    x += width + 9;
  });
  label("Отличная работа!", 54, 1485, 33, purple);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "Meridian-Reading-Lesson-3.png";
  document.body.append(link);
  link.click();
  link.remove();
}

menu();
syncMusicButton();
