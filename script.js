
const form = document.getElementById('form');
const search = document.getElementById('search');
const result = document.getElementById('result');
const more = document.getElementById('more');

const karaoke = document.getElementById('karaoke');
const lyricsWindow = document.getElementById('lyrics-window');
const lyricsText = document.getElementById('lyrics-text');
const songTitle = document.getElementById('song-title');
const artistName = document.getElementById('artist-name');

const play = document.getElementById('play');
const restart = document.getElementById('restart');
const speed = document.getElementById('speed');
const progress = document.getElementById('progress');
const smaller = document.getElementById('smaller');
const larger = document.getElementById('larger');
const back = document.getElementById('back');
const fullscreen = document.getElementById('fullscreen');

const apiURL = 'https://api.lyrics.ovh';

let lastResults = null;
let scrollTimer = null;
let scrollPosition = 0;
let fontSize = 26;
let requestId = 0;

// Search for songs or artists
async function searchSongs(term) {
  const currentRequest = ++requestId;

  stopScrolling();

  karaoke.hidden = true;
  result.hidden = false;
  more.hidden = false;

  result.textContent = 'Finding your next sing-along...';
  more.innerHTML = '';

  try {
    const res = await fetch(
      `${apiURL}/suggest/${encodeURIComponent(term)}`
    );

    if (!res.ok) {
      throw new Error('Search failed');
    }

    const data = await res.json();

    if (currentRequest !== requestId) return;

    showDataSafe(data);

  } catch (error) {
    if (currentRequest !== requestId) return;

    result.textContent =
      'Unable to search right now. Please try again.';
  }
}

// Search form
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const searchTerm = search.value.trim();

  if (!searchTerm) {
    alert('Enter an artist or song first!');
  } else {
    searchSongs(searchTerm);
  }
});

// Display search results safely
function showDataSafe(data) {
  lastResults = data;

  result.innerHTML = '';
  more.innerHTML = '';

  result.hidden = false;
  more.hidden = false;
  karaoke.hidden = true;

  if (!Array.isArray(data.data) || data.data.length === 0) {
    result.textContent = 'No songs found. Try another search.';
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'songs';

  data.data.forEach((song) => {
    const li = document.createElement('li');

    const details = document.createElement('div');
    details.className = 'song-details';

    const title = document.createElement('strong');
    title.textContent = song.title;

    const artist = document.createElement('small');
    artist.textContent = song.artist.name;

    details.append(title, artist);

    const button = document.createElement('button');
    button.className = 'btn';
    button.textContent = 'Sing Along';

    button.dataset.artist = song.artist.name;
    button.dataset.songtitle = song.title;

    li.append(details, button);
    ul.appendChild(li);
  });

  result.appendChild(ul);

  if (data.prev) {
    const prevButton = document.createElement('button');

    prevButton.className = 'btn';
    prevButton.textContent = 'Previous';

    prevButton.addEventListener('click', () => {
      getMoreSongs(data.prev);
    });

    more.appendChild(prevButton);
  }

  if (data.next) {
    const nextButton = document.createElement('button');

    nextButton.className = 'btn';
    nextButton.textContent = 'Next';

    nextButton.addEventListener('click', () => {
      getMoreSongs(data.next);
    });

    more.appendChild(nextButton);
  }
}

// Load additional search results
async function getMoreSongs(url) {
  const currentRequest = ++requestId;

  result.textContent = 'Loading more songs...';
  more.innerHTML = '';

  try {
    const pageURL = new URL(url);

    const term =
      pageURL.searchParams.get('q') || search.value.trim();

    const index =
      pageURL.searchParams.get('index') || '0';

    const res = await fetch(
      `${apiURL}/suggest/${encodeURIComponent(term)}?index=${encodeURIComponent(index)}`
    );

    if (!res.ok) {
      throw new Error('Unable to load more songs');
    }

    const data = await res.json();

    if (currentRequest !== requestId) return;

    showDataSafe(data);

  } catch (error) {
    if (currentRequest !== requestId) return;

    result.textContent =
      'Unable to load more songs. Please search again.';
  }
}

// Detect when a song button is clicked
result.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-artist]');

  if (button) {
    const artist = button.dataset.artist;
    const title = button.dataset.songtitle;

    getLyricsSafe(artist, title);
  }
});

// Retrieve lyrics from the original API
async function getLyricsSafe(artist, title) {
  const currentRequest = ++requestId;

  stopScrolling();

  result.textContent = 'Getting the lyrics...';
  more.innerHTML = '';

  try {
    const res = await fetch(
      `${apiURL}/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`
    );

    const data = await res.json();

    if (currentRequest !== requestId) return;

    if (!res.ok || data.error || !data.lyrics) {
      showLyricsError('Lyrics not found. Try another song.');
      return;
    }

    songTitle.textContent = title;
    artistName.textContent = artist;
    lyricsText.textContent = data.lyrics;

    result.hidden = true;
    more.hidden = true;
    karaoke.hidden = false;

    lyricsText.style.fontSize = `${fontSize}px`;

    lyricsWindow.scrollTop = 0;
    scrollPosition = 0;

    updateProgress();

  } catch (error) {
    if (currentRequest !== requestId) return;

    showLyricsError('Unable to load lyrics. Please try again.');
  }
}

// Display an error with a return button
function showLyricsError(message) {
  result.textContent = message;

  const returnButton = document.createElement('button');

  returnButton.className = 'btn';
  returnButton.textContent = 'Back to Results';

  returnButton.addEventListener('click', () => {
    if (lastResults) {
      showDataSafe(lastResults);
    }
  });

  more.appendChild(returnButton);
}

// Start automatic scrolling
function startScrolling() {
  if (scrollTimer !== null) return;

  const maxScroll =
    lyricsWindow.scrollHeight - lyricsWindow.clientHeight;

  if (maxScroll <= 0) return;

  if (lyricsWindow.scrollTop >= maxScroll - 1) {
    lyricsWindow.scrollTop = 0;
  }

  scrollPosition = lyricsWindow.scrollTop;

  play.textContent = 'Ⅱ';
  play.setAttribute('aria-label', 'Pause scrolling');

  scrollTimer = setInterval(() => {
    const maxScroll =
      lyricsWindow.scrollHeight - lyricsWindow.clientHeight;

    scrollPosition += Number(speed.value) * 0.03;

    lyricsWindow.scrollTop = scrollPosition;

    updateProgress();

    if (scrollPosition >= maxScroll) {
      stopScrolling();
    }
  }, 30);
}

// Pause automatic scrolling
function stopScrolling() {
  clearInterval(scrollTimer);

  scrollTimer = null;
  play.textContent = '▶';
  play.setAttribute('aria-label', 'Start scrolling');
}

// Play and pause button
play.addEventListener('click', () => {
  if (scrollTimer === null) {
    startScrolling();
  } else {
    stopScrolling();
  }
});

// Restart lyrics
restart.addEventListener('click', () => {
  stopScrolling();

  scrollPosition = 0;
  lyricsWindow.scrollTop = 0;

  updateProgress();
});

// Update the lyrics progress bar
function updateProgress() {
  const totalHeight =
    lyricsWindow.scrollHeight - lyricsWindow.clientHeight;

  const percentage = totalHeight > 0
    ? (lyricsWindow.scrollTop / totalHeight) * 100
    : 0;

  progress.style.width = `${percentage}%`;
}

lyricsWindow.addEventListener('scroll', updateProgress);
window.addEventListener('resize', updateProgress);

// Pause when the user manually scrolls
lyricsWindow.addEventListener('wheel', stopScrolling);
lyricsWindow.addEventListener('touchstart', stopScrolling);
lyricsWindow.addEventListener('keydown', stopScrolling);

// Increase text size
larger.addEventListener('click', () => {
  fontSize = Math.min(fontSize + 2, 48);

  lyricsText.style.fontSize = `${fontSize}px`;

  scrollPosition = lyricsWindow.scrollTop;
  updateProgress();
});

// Decrease text size
smaller.addEventListener('click', () => {
  fontSize = Math.max(fontSize - 2, 16);

  lyricsText.style.fontSize = `${fontSize}px`;

  scrollPosition = lyricsWindow.scrollTop;
  updateProgress();
});

// Return to previous search results
back.addEventListener('click', async () => {
  stopScrolling();

  if (document.fullscreenElement) {
    await document.exitFullscreen();
  }

  if (lastResults) {
    showDataSafe(lastResults);
  }
});

// Fullscreen karaoke mode
fullscreen.addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) {
      await karaoke.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    alert('Fullscreen is not available in this browser.');
  }
});

document.addEventListener('fullscreenchange', () => {
  scrollPosition = lyricsWindow.scrollTop;
  updateProgress();
});
