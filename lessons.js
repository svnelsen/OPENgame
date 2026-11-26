"use strict";

const vowels = ["a", "e", "i", "o", "u"];
const openWords = "me he she we be go no so hi I".split(" ");
const closedWords = "met bet hen shed wet got not hot pot hit sit cat hat cup bus fish duck ship black chip shop bed".split(" ");
const memoryClosed = "met bet hen wet got not hot hit".split(" ");
const doorPairs = [
  ["met", "me", "/met/", "/miː/"], ["bet", "be", "/bet/", "/biː/"],
  ["hen", "he", "/hen/", "/hiː/"], ["shed", "she", "/ʃed/", "/ʃiː/"],
  ["wet", "we", "/wet/", "/wiː/"], ["got", "go", "/ɡɒt/", "/ɡəʊ/"],
  ["not", "no", "/nɒt/", "/nəʊ/"], ["hit", "hi", "/hɪt/", "/haɪ/"],
];
const lessons = { reading: [
  { icon: "🎒", title: "I", tone: "lilac", lines: ["I", "I can", "I can go", "I can go with", "I can go with him."] },
  { icon: "🌼", title: "She", tone: "gold", lines: ["She", "She can", "She can sit", "She can sit on", "She can sit on the grass."] },
  { icon: "💧", title: "He", tone: "blue", lines: ["He", "He can", "He can swim", "He can swim in", "He can swim in the pond."] },
  { icon: "⭐", title: "We", tone: "pink", lines: ["We", "We can", "We can jump", "We can jump on", "We can jump on the bed."] },
] };
const sections = [
  ["Alphabet Sounds", "Послушай звуки и имена гласных", "Aa"],
  ["Open or Closed?", "Распредели слова по домикам", "🏠"],
  ["Open the Door", "Открой дверь и прочитай новое слово", "🔑"],
  ["Memory Match", "Найди пары: слово и его звучание", "🃏"],
  ["Read & Check", "Прочитай четыре пирамидки", "📖"],
  ["WORKSHEET", "Выполни задания и сохрани лист", "✏️"],
];

function marked(token) {
  return /^(i|go|she|he|we)[.!?]?$/i.test(token) ? '<mark>' + token + '</mark>' : token;
}
