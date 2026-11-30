import { rooms, tour, move, roomAt } from './plan.mjs';
import { buildHouse } from './scenery.mjs';

const $ = id => document.getElementById(id);
const stage = $('stage');
const controls = document.querySelectorAll('header button, header select, #stage button, footer button');
controls.forEach(control => control.disabled = true);

function fail(message) {
  $('loading').textContent = message;
  $('loading').hidden = false;
  controls.forEach(control => control.disabled = true);
}

async function start() {
  const T = await import('../vendor/three-r160.1.min.js');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, 1, 0.07, 90);
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  stage.prepend(renderer.domElement);
  const canvas = renderer.domElement;
  const pad = $('pad');
  const padButtons = [...pad.querySelectorAll('[data-direction]')];
  const house = buildHouse(T, scene);
  const map = $('map').querySelector('canvas');
  const ctx = map.getContext('2d');
  const roomSelect = $('room');
  Object.entries(rooms).forEach(([key, { name }]) => roomSelect.add(new Option(name, key)));

  let room = 'overview';
  let index = -1;
  let walking = false;
  let roofRequested = false;
  let zoom = 1;
  let yaw = 0.55;
  let pitch = 0.83;
  let position = { x: 1, z: 7.05 };
  let frame = 0;
  let last = 0;
  let ready = true;
  let tourComplete = false;
  const pointing = new Map();
  const touches = new Map();
  const keys = new Set();
  const keyboard = { ArrowUp: 'forward', KeyW: 'forward', ArrowDown: 'back', KeyS: 'back',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const direction = {
    forward: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0],
  };
  const walkHint = 'Segure uma seta para andar. Arraste a imagem para olhar.';
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const target = new T.Vector3(0, 0.3, -1.65);
  const aim = new T.Vector3();
  const destination = new T.Vector3();

  function requestFrame() {
    if (ready && !frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function drawMap() {
    ctx.fillStyle = '#e7decd';
    ctx.fillRect(0, 0, 200, 220);
    const xMap = x => (x + 8.5) * 11.75;
    const zMap = z => (z + 10.8) * 12;
    for (const [key, { bounds: [left, right, north, south], color }] of Object.entries(rooms)) {
      ctx.fillStyle = color;
      ctx.fillRect(xMap(left), zMap(north), (right - left) * 11.75 - 1, (south - north) * 12 - 1);
      if (key === room) {
        ctx.strokeStyle = '#3d5547';
        ctx.lineWidth = 4;
        ctx.strokeRect(xMap(left) + 2, zMap(north) + 2, (right - left) * 11.75 - 5, (south - north) * 12 - 5);
      }
    }
    if (walking) {
      ctx.fillStyle = '#944b29';
      ctx.beginPath();
      ctx.arc(xMap(position.x), zMap(position.z), 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#26372d';
    ctx.font = 'bold 20px system-ui';
    ctx.fillText('N', 92, 19);
  }

  function render(time) {
    frame = 0;
    const dt = last ? Math.min(0.10, (time - last) / 1000) : 0;
    last = time;
    const active = activeDirections();
    if (walking && index < 0 && active.size) {
      let x = 0;
      let z = 0;
      for (const movement of active) {
        x += direction[movement][0];
        z += direction[movement][1];
      }
      const scale = 2.15 * dt / Math.max(1, Math.hypot(x, z));
      if (dt && (x || z)) walkBy(x, z, scale);
    }
    if (walking && index < 0 && !tourComplete) {
      const current = roomAt(position.x, position.z) ?? 'entry';
      if (room !== current) {
        room = current;
        roomSelect.value = current === 'entry' ? 'overview' : current;
        $('status').textContent = rooms[current]?.name ?? 'Entrada sul';
      }
    }
    if (walking) {
      destination.set(position.x, 1.62, position.z);
      aim.set(position.x + Math.sin(yaw) * Math.cos(pitch), 1.62 + Math.sin(pitch),
        position.z - Math.cos(yaw) * Math.cos(pitch));
    } else {
      const portrait = Math.max(1, 1 / Math.pow(camera.aspect, 0.74));
      const distance = 26 * zoom * portrait;
      destination.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        target.y + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * distance);
      aim.copy(target);
    }
    camera.position.copy(destination);
    camera.lookAt(aim);
    const nextFov = walking
      ? clamp(2 * Math.atan(Math.tan(80 * Math.PI / 360) * zoom / camera.aspect) * 180 / Math.PI, 36, 121)
      : 49;
    if (camera.fov !== nextFov) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    drawMap();
    if (active.size) requestFrame();
    else last = 0;
  }

  function setMode() {
    const enclosed = walking || roofRequested;
    if (house.roof.visible !== enclosed || house.cutaway.visible !== enclosed) {
      house.roof.visible = enclosed;
      house.cutaway.visible = enclosed;
      renderer.shadowMap.needsUpdate = true;
    }
    $('roof').hidden = walking;
    $('mode').textContent = walking ? 'Vista geral' : 'Passear';
    $('pad').hidden = !walking || index >= 0;
    $('tour-controls').hidden = index < 0;
    $('hint').textContent = index >= 0 ? 'Use Anterior e Próximo para percorrer os seis ambientes.'
      : walking ? walkHint
        : 'Arraste para girar. Use a pinça ou os botões para ajustar o zoom.';
  }

  function show(key) {
    room = key;
    clearInput();
    walking = key !== 'overview';
    zoom = 1;
    if (key === 'overview') {
      yaw = 0.55;
      pitch = 0.83;
    } else if (key === 'entry') {
      position = { x: 1.25, z: 7.05 };
      yaw = Math.atan(0.335);
      pitch = 0;
    } else {
      const [x, z, tx, tz, framing = -0.1] = rooms[key].shot;
      position = { x, z };
      yaw = Math.atan2(tx - x, z - tz);
      pitch = framing;
    }
    roomSelect.value = rooms[key] ? key : 'overview';
    $('status').textContent = index >= 0 ? `${index + 1}/${tour.length} · ${rooms[key].name}`
      : tourComplete ? `Visita concluída · ${rooms[key].name}` : rooms[key]?.name ?? (walking ? 'Entrada sul' : 'Vista geral');
    setMode();
    requestFrame();
  }

  function stopTour(completed = false) {
    if (index < 0) return;
    index = -1;
    tourComplete = completed;
    $('tour').textContent = 'Visita guiada';
    $('status').textContent = completed ? `Visita concluída · ${rooms[room].name}` : rooms[room]?.name ?? 'Vista geral';
    setMode();
    requestFrame();
  }
  function showStep(step) {
    index = step;
    $('previous').disabled = !step;
    $('next').textContent = step === tour.length - 1 ? 'Concluir' : 'Próximo';
    show(tour[step]);
  }
  function clearInput() {
    keys.clear();
    touches.clear();
    pointing.clear();
    updatePad();
    last = 0;
  }

  function walkBy(x, z, distance) {
    tourComplete = false;
    const next = move(position, (Math.sin(yaw) * z + Math.cos(yaw) * x) * distance,
      (-Math.cos(yaw) * z + Math.sin(yaw) * x) * distance);
    const hint = next.x === position.x && next.z === position.z
      ? 'Caminho bloqueado. Vire ou use uma seta lateral.' : walkHint;
    if ($('hint').textContent !== hint) $('hint').textContent = hint;
    position = next;
  }

  function activeDirections() {
    const active = new Set([...Array.from(keys, key => keyboard[key]), ...touches.values()]);
    active.delete(null);
    return active;
  }

  function updatePad() {
    const active = activeDirections();
    for (const button of padButtons) button.toggleAttribute('data-active', active.has(button.dataset.direction));
  }

  roomSelect.onchange = () => {
    stopTour();
    tourComplete = false;
    show(roomSelect.value);
  };
  $('mode').onclick = () => {
    stopTour();
    tourComplete = false;
    clearInput();
    show(walking ? 'overview' : 'entry');
  };
  $('tour').onclick = () => {
    if (index >= 0) return stopTour();
    clearInput();
    tourComplete = false;
    $('tour').textContent = 'Parar visita';
    showStep(0);
  };
  $('previous').onclick = () => showStep(index - 1);
  $('next').onclick = () => {
    if (index + 1 < tour.length) showStep(index + 1);
    else {
      stopTour(true);
      $('tour').focus();
    }
  };
  $('map').onclick = () => {
    stopTour();
    tourComplete = false;
    show('overview');
  };
  $('light').onchange = () => {
    house.light($('light').value);
    renderer.shadowMap.needsUpdate = true;
    requestFrame();
  };
  $('roof').onclick = () => {
    roofRequested = !roofRequested;
    $('roof').setAttribute('aria-pressed', roofRequested);
    $('roof').textContent = roofRequested ? 'Ocultar cobertura' : 'Mostrar cobertura';
    setMode();
    requestFrame();
  };

  function changeZoom(factor) {
    zoom = clamp(zoom * factor, 0.48, 1.7);
    requestFrame();
  }
  $('minus').onclick = () => changeZoom(1.16);
  $('plus').onclick = () => changeZoom(1 / 1.16);
  canvas.onwheel = event => {
    event.preventDefault();
    changeZoom(Math.exp(clamp(event.deltaY, -100, 100) * 0.002));
  };
  canvas.onpointerdown = event => {
    if (event.button !== 0 || pointing.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointing.set(event.pointerId, [event.clientX, event.clientY]);
  };
  canvas.onpointermove = event => {
    const point = pointing.get(event.pointerId);
    if (!point) return;
    const [x, y] = [event.clientX, event.clientY];
    if (pointing.size === 2) {
      const [, [ox, oy]] = [...pointing].find(([id]) => id !== event.pointerId);
      const before = Math.hypot(point[0] - ox, point[1] - oy);
      const after = Math.hypot(x - ox, y - oy);
      if (before > 2 && after > 2) changeZoom(before / after);
    } else {
      yaw -= (x - point[0]) * 0.006;
      pitch = clamp(pitch + (y - point[1]) * 0.006, walking ? -1 : 0.36, walking ? 1 : 1.48);
    }
    pointing.set(event.pointerId, [x, y]);
    requestFrame();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => pointing.delete(event.pointerId);
  pad.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-direction]');
    if (!walking || index >= 0 || !button || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const movement = button.dataset.direction;
    touches.set(event.pointerId, movement);
    updatePad();
    walkBy(...direction[movement], 0.18);
    if (button.hasPointerCapture(event.pointerId) || event.pointerType === 'mouse') {
      button.setPointerCapture(event.pointerId);
    }
    requestFrame();
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch' || !touches.has(event.pointerId)) return;
    const button = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-direction]');
    const movement = pad.contains(button) ? button.dataset.direction : null;
    if (movement === touches.get(event.pointerId)) return;
    touches.set(event.pointerId, movement);
    updatePad();
    requestFrame();
  });
  function releaseMovement(event) {
    if (touches.delete(event.pointerId)) updatePad();
  }
  window.addEventListener('pointerup', releaseMovement);
  window.addEventListener('pointercancel', releaseMovement);
  pad.addEventListener('lostpointercapture', releaseMovement);
  for (const button of padButtons) button.addEventListener('click', event => {
    if (event.detail || event.pointerType || !walking || index >= 0) return;
    walkBy(...direction[button.dataset.direction], 0.18);
    requestFrame();
  });
  window.addEventListener('keydown', event => {
    if (event.code === 'Escape') {
      stopTour();
      clearInput();
    }
    if (!walking || index >= 0 || !keyboard[event.code] || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('select,input,textarea,[contenteditable]')) return;
    event.preventDefault();
    keys.add(event.code);
    updatePad();
    requestFrame();
  });
  window.addEventListener('keyup', event => {
    if (keys.delete(event.code)) updatePad();
  });
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    clearInput();
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else requestFrame();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    ready = false;
    clearInput();
    cancelAnimationFrame(frame);
    frame = 0;
    fail('A conexão com o motor 3D foi interrompida. Se a imagem não voltar, recarregue ou abra a versão estável.');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    ready = true;
    controls.forEach(control => control.disabled = false);
    if (index >= 0) $('previous').disabled = index === 0;
    renderer.shadowMap.needsUpdate = true;
    $('loading').hidden = true;
    requestFrame();
  });

  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
    requestFrame();
  });
  resize.observe(stage);
  house.light('day');
  renderer.shadowMap.needsUpdate = true;
  const morning = $('morning-dialog');
  const narration = window.speechSynthesis;
  $('morning-open').onclick = () => {
    stopTour();
    tourComplete = false;
    show('office');
    morning.showModal();
  };
  $('morning-read').onclick = () => {
    const script = $('morning-text').value.trim();
    const status = $('morning-status');
    const voices = narration?.getVoices() ?? [];
    const voice = voices.find(item => item.localService && item.lang === 'pt-BR')
      ?? voices.find(item => item.localService && /^pt[-_]/i.test(item.lang));
    if (!script || !voice) {
      status.textContent = script ? 'A leitura em voz alta requer uma voz local em português. Você pode ler o roteiro acima.' : 'Cole o roteiro para iniciar.';
      return;
    }
    narration.cancel();
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    status.textContent = 'Leitura iniciada.';
    utterance.onend = () => { status.textContent = 'Leitura concluída.'; };
    utterance.onerror = event => {
      if (!['canceled', 'interrupted'].includes(event.error)) status.textContent = 'A leitura em voz alta falhou.';
    };
    narration.speak(utterance);
  };
  $('morning-stop').onclick = () => {
    narration?.cancel();
    $('morning-status').textContent = 'Leitura interrompida.';
  };
  morning.addEventListener('close', () => narration?.cancel());

  const handoff = new URLSearchParams(location.hash.slice(1));
  const activities = new Map([
    ['morning', ['office', 'Morning Show']],
    ['read', ['lounge', 'Leitura']],
    ['stretch', ['garden', 'Alongamento']],
  ]);
  const activity = activities.get(handoff.get('activity'));
  const look = handoff.get('look')?.trim().slice(0, 100);
  if (activity && look) {
    const summary = $('activity-look');
    summary.textContent = `Look escolhido · ${look} | Atividade selecionada · ${activity[1]}`;
    summary.hidden = false;
    $('morning-open').hidden = handoff.get('activity') !== 'morning';
    show(activity[0]);
  } else {
    show('overview');
  }
  $('loading').hidden = true;
  controls.forEach(control => control.disabled = false);
}

start().catch(error => {
  console.error(error);
  fail('A visita 3D não pôde ser iniciada. A versão estável está disponível no topo da página.');
});
