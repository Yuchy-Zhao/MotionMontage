'use strict';
const DATA = window.MOTION_MONTAGE;
const $ = id => document.getElementById(id);
const errorText = 'This video could not be loaded. Please reload the page.';
function setVideo(id, media) {
  const v = $(id); v.pause(); v.poster = media.poster; v.src = media.src;
  v.load();
}
function text(id, value) { $(id).textContent = value; }
const indices = {dataset:0, joint:0, camera:0, two:0, three:0, downstream:0, reconstruction:0, inwild:0};
let datasetItems = [], datasetItem, showSource = false;
let datasetSource = 'synthetic', datasetShotType = 'single';
const comparisonItems = {joint: DATA.comparisons.filter(item => item.mode === 'joint'), camera: DATA.comparisons.filter(item => item.mode === 'camera')};
let downstreamShots = 2, downstreamItems = [];
let reconstructionItems = [], inwildItems = [];
const playbackResets = new Map();
function updateGallery(key, items) {
  const index = indices[key];
  text(key + '-count', `${String(index+1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}`);
  document.querySelectorAll(`#${key}-captions details`).forEach(d => {d.open = false;});
}

function renderDataset() {
  datasetItem = datasetItems[indices.dataset];
  updateGallery('dataset', datasetItems);
  showSource = false;
  setVideo('dataset-player', datasetItem.video);
  $('dataset-player').style.aspectRatio = `${datasetItem.video.width} / ${datasetItem.video.height}`;
  $('dataset-labels').style.gridTemplateColumns = datasetItem.video.viewWidths.map(width => `${width}fr`).join(' ');
  $('dataset-labels').hidden = false;
  text('dataset-motion', datasetItem.motion); text('dataset-camera', datasetItem.camera);
  $('source-toggle').hidden = !datasetItem.original;
  text('source-toggle', 'View source video ↗');
}
function filterDataset() {
  datasetItems = DATA.dataset.filter(item => item.source === datasetSource &&
    (datasetShotType === 'single' ? item.shotCount === 1 : item.shotCount > 1));
  indices.dataset = 0; renderDataset();
}
function selectSource(source) {
  datasetSource = source;
  document.querySelectorAll('[data-source]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.source === source)));
  filterDataset();
}
function selectDatasetShots(type) {
  datasetShotType = type;
  document.querySelectorAll('[data-dataset-shots]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.datasetShots === type)));
  filterDataset();
}
document.querySelectorAll('[data-source]').forEach(b => b.addEventListener('click', () => selectSource(b.dataset.source)));
document.querySelectorAll('[data-dataset-shots]').forEach(b => b.addEventListener('click', () => selectDatasetShots(b.dataset.datasetShots)));
$('source-toggle').addEventListener('click', () => {
  showSource = !showSource;
  setVideo('dataset-player', showSource ? datasetItem.original : datasetItem.video);
  $('dataset-labels').hidden = showSource;
  const media = showSource ? datasetItem.original : datasetItem.video;
  $('dataset-player').style.aspectRatio = `${media.width} / ${media.height}`;
  text('source-toggle', showSource ? 'View reconstruction ↗' : 'View source video ↗');
});
function renderReconstruction() {
  const item = reconstructionItems[indices.reconstruction], media = item.full;
  updateGallery('reconstruction', reconstructionItems);
  setVideo('reconstruction-player', media);
  $('reconstruction-player').style.aspectRatio = `${media.width} / ${media.height}`;
  text('reconstruction-caption', item.caption);
}
function selectReconstruction(baseline) {
  reconstructionItems = DATA.reconstruction.filter(item => item.baseline === baseline);
  indices.reconstruction = 0;
  document.querySelectorAll('[data-reconstruction-baseline]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.reconstructionBaseline === baseline)));
  renderReconstruction();
}
document.querySelectorAll('[data-reconstruction-baseline]').forEach(button => button.addEventListener('click', () => selectReconstruction(button.dataset.reconstructionBaseline)));
function selectInwild(shots) {
  inwildItems = DATA.inwild.filter(item => item.shotCount === shots);
  indices.inwild = 0;
  document.querySelectorAll('[data-inwild-shots]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.inwildShots) === shots)));
  renderMulti('inwild', inwildItems);
}
document.querySelectorAll('[data-inwild-shots]').forEach(button => button.addEventListener('click', () => selectInwild(Number(button.dataset.inwildShots))));
function renderComparison(mode) {
  playbackResets.get('play-' + mode)?.();
  const items = comparisonItems[mode], item = items[indices[mode]];
  updateGallery(mode, items);
  for (const role of ['gt', 'ours', 'baseline']) setVideo(`${mode}-${role}-player`, item[role]);
  text(mode + '-motion', item.motion); text(mode + '-camera', item.camera);
}
function renderMulti(kind, items = DATA[kind]) {
  const item = items[indices[kind]];
  updateGallery(kind, items);
  setVideo(kind + '-player', item.video); text(kind + '-motion', item.motion);
  if (item.video.width) $(kind + '-player').style.aspectRatio = `${item.video.width} / ${item.video.height}`;
  $(kind + '-timeline').replaceChildren(); $(kind + '-script').replaceChildren();
  item.shots.forEach((shot, i) => {
    const button = document.createElement('button'); button.type = 'button';
    button.textContent = `Shot ${i+1} · ${shot.start.toFixed(1)}–${shot.end.toFixed(1)} s`;
    button.style.flex = String(shot.end - shot.start);
    button.setAttribute('aria-label', `Play shot ${i+1} from ${shot.start.toFixed(1)} seconds`);
    button.addEventListener('click', async () => {
      const v = $(kind + '-player');
      try { if (v.readyState < 1) { v.load(); await new Promise((resolve, reject) => { v.addEventListener('loadedmetadata', resolve, {once:true}); v.addEventListener('error', reject, {once:true}); }); }
        if ($(kind + '-block').hidden) return;
        v.currentTime = shot.start; await v.play();
      } catch { text(kind + '-motion', errorText); }
    });
    $(kind + '-timeline').append(button);
    const p = document.createElement('p'), strong = document.createElement('strong');
    strong.textContent = `Shot ${i+1}`; p.append(strong, document.createTextNode(shot.caption));
    $(kind + '-script').append(p);
  });
}
function selectMulti(kind) {
  document.querySelectorAll('[data-multi]').forEach(button => {
    const active = button.dataset.multi === kind;
    button.setAttribute('aria-pressed', String(active));
    $(button.dataset.multi + '-player').pause();
    $(button.dataset.multi + '-block').hidden = !active;
  });
  renderMulti(kind);
}
document.querySelectorAll('[data-multi]').forEach(button => button.addEventListener('click', () => selectMulti(button.dataset.multi)));
selectMulti('two');
function renderDownstream() {
  playbackResets.get('play-downstream')?.();
  const item = downstreamItems[indices.downstream];
  updateGallery('downstream', downstreamItems);
  setVideo('render-player', item.render); setVideo('video-player', item.video);
  text('play-downstream', '▶ Play both');
}
function selectDownstream(shots) {
  downstreamShots = shots;
  downstreamItems = DATA.downstream.filter(item => item.shotCount === shots);
  indices.downstream = 0;
  document.querySelectorAll('[data-downstream]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.downstream) === shots)));
  renderDownstream();
}
document.querySelectorAll('[data-downstream]').forEach(button => button.addEventListener('click', () => selectDownstream(Number(button.dataset.downstream))));
document.querySelectorAll('[data-carousel]').forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.carousel;
  const items = key === 'dataset' ? datasetItems : comparisonItems[key] ? comparisonItems[key] : key === 'downstream' ? downstreamItems : key === 'reconstruction' ? reconstructionItems : key === 'inwild' ? inwildItems : DATA[key];
  indices[key] = (indices[key] + Number(button.dataset.step) + items.length) % items.length;
  if (key === 'dataset') renderDataset();
  else if (comparisonItems[key]) renderComparison(key);
  else if (key === 'downstream') renderDownstream();
  else if (key === 'reconstruction') renderReconstruction();
  else if (key === 'inwild') renderMulti('inwild', inwildItems);
  else renderMulti(key);
}));
function pairedPlayback(buttonId, ids) {
  const button = $(buttonId), videos = ids.map($);
  const playLabel = ids.length > 2 ? '▶ Play all' : '▶ Play both';
  const pauseLabel = ids.length > 2 ? 'Ⅱ Pause all' : 'Ⅱ Pause both';
  let pending;
  playbackResets.set(buttonId, () => {
    pending?.abort(); pending = undefined;
    videos.forEach(v => v.pause()); button.disabled = false; button.textContent = playLabel;
  });
  button.addEventListener('click', async () => {
    if (videos.some(v => !v.paused)) { videos.forEach(v => v.pause()); button.textContent = playLabel; return; }
    const controller = new AbortController(); pending = controller;
    const sources = videos.map(v => v.src);
    button.disabled = true; button.textContent = 'Loading…';
    try {
      await Promise.all(videos.map(v => new Promise((resolve, reject) => {
        if (v.readyState >= 3) return resolve();
        const cleanup = () => { clearTimeout(timer); v.removeEventListener('canplay', onReady); v.removeEventListener('error', onError); controller.signal.removeEventListener('abort', onAbort); };
        const onReady = () => { cleanup(); resolve(); };
        const onError = () => { cleanup(); reject(new Error('Video unavailable')); };
        const onAbort = () => { cleanup(); reject(new Error('Playback cancelled')); };
        const timer = setTimeout(onError, 20000);
        v.addEventListener('canplay', onReady); v.addEventListener('error', onError); controller.signal.addEventListener('abort', onAbort); v.load();
      })));
      if (controller.signal.aborted || videos.some((v,i) => v.src !== sources[i])) return;
      videos.forEach(v => {v.currentTime = 0;});
      await Promise.all(videos.map(v => v.play()));
      if (!controller.signal.aborted) button.textContent = pauseLabel;
    } catch {
      if (!controller.signal.aborted) { videos.forEach(v => v.pause()); button.textContent = 'Retry playback'; }
    } finally { if (pending === controller) { pending = undefined; button.disabled = false; } }
  });
  videos.forEach(v => { for (const event of ['pause', 'ended']) v.addEventListener(event, () => {
    if (videos.every(x => x.paused || x.ended) && !button.disabled) button.textContent = playLabel;
  }); });
}
for (const mode of ['joint', 'camera']) {
  pairedPlayback('play-' + mode, ['gt', 'ours', 'baseline'].map(role => `${mode}-${role}-player`));
  renderComparison(mode);
}
pairedPlayback('play-downstream', ['render-player','video-player']);
selectSource('synthetic'); selectDownstream(2); selectReconstruction('E.T.'); selectInwild(2);
const observer = new IntersectionObserver(entries => entries.forEach(e => { if (!e.isIntersecting) e.target.pause(); }), {threshold:0});
document.querySelectorAll('video').forEach(v => { observer.observe(v); v.addEventListener('error', () => { v.setAttribute('aria-label', errorText); }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('video').forEach(v => v.pause()); });
