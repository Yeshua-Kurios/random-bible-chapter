const STORAGE_KEY = "rbc:readLog";
const BIBLE_BOOKS = [
  ["Genesis", 50], ["Exodus", 40], ["Leviticus", 27], ["Numbers", 36],
  ["Deuteronomy", 34], ["Joshua", 24], ["Judges", 21], ["Ruth", 4],
  ["1 Samuel", 31], ["2 Samuel", 24], ["1 Kings", 22], ["2 Kings", 25],
  ["1 Chronicles", 29], ["2 Chronicles", 36], ["Ezra", 10], ["Nehemiah", 13],
  ["Esther", 10], ["Job", 42], ["Psalms", 150], ["Proverbs", 31], ["Ecclesiastes", 12],
  ["Song of Solomon", 8], ["Isaiah", 66], ["Jeremiah", 52], ["Lamentations", 5],
  ["Ezekiel", 48], ["Daniel", 12], ["Hosea", 14], ["Joel", 3], ["Amos", 9],
  ["Obadiah", 1], ["Jonah", 4], ["Micah", 7], ["Nahum", 3], ["Habakkuk", 3],
  ["Zephaniah", 3], ["Haggai", 2], ["Zechariah", 14], ["Malachi", 4]
];

function getTotalChapters() {
  return BIBLE_BOOKS.reduce((sum, [, chapters]) => sum + chapters, 0);
}

function getRandomChapter(readSet) {
  const total = getTotalChapters();
  let key;
  do {
    const bookIndex = Math.floor(Math.random() * BIBLE_BOOKS.length);
    const chapter = Math.floor(Math.random() * BIBLE_BOOKS[bookIndex][1]) + 1;
    key = `${BIBLE_BOOKS[bookIndex][0]} ${chapter}`;
  } while (readSet.has(key));
  return key;
}

function loadReadLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveReadLog(log) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
}

function renderChapter() {
  const readLog = loadReadLog();
  const readSet = new Set(readLog.map(e => e.k));
  const chapterKey = getRandomChapter(readSet);
  
  const [book, chapterNum] = chapterKey.split(" ");
  const [bookName, totalChapters] = BIBLE_BOOKS.find(b => b[0] === book) || [];
  
  document.getElementById("q-reference").textContent = `${book} ${chapterNum}`;
  document.getElementById("q-text").textContent = `Chapter ${chapterNum} of ${bookName} - KJV text would appear here`;
  
  // Store the pending chapter for marking
  localStorage.setItem("rbc:pending", chapterKey);
  renderButtons();
}

function markAsRead() {
  const readLog = loadReadLog();
  const pending = localStorage.getItem("rbc:pending");
  
  if (!pending) return;
  
  const markedAt = Date.now();
  const newEntry = { k: pending, t: markedAt };
  const updatedLog = [...readLog, newEntry];
  saveReadLog(updatedLog);
  
  // Clear pending and show new chapter
  localStorage.removeItem("rbc:pending");
  renderChapter();
}

function renderButtons() {
  const buttonsHtml = `
    <button onclick="markAsRead()">Mark as Read</button>
    <button onclick="renderChapter()">New Chapter</button>
  `;
  document.getElementById("actions").innerHTML = buttonsHtml;
}

// Initialize on load
window.onload = renderChapter;
