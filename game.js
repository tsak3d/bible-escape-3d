// =============================================================================
// ΤΟ ΤΑΞΙΔΙ ΤΗΣ ΓΡΑΦΗΣ — ΚΥΡΙΟΣ ΚΩΔΙΚΑΣ 3D ESCAPE ΠΑΙΧΝΙΔΙΟΥ
// Πρώτο πρόσωπο 3D + Raycasting + Δυναμικός Ήχος ανά Δωμάτιο + 5 Γρίφοι
// =============================================================================

(function () {
  if (!window.THREE) return;
  const DATA = window.GAME_DATA;
  const audio = window.audioEngine;

  // ---- Κατάσταση Παιχνιδιού ----
  const state = {
    started: false,
    difficulty: 'normal', // 'easy' (Α'-Γ') | 'normal' (Δ'-ΣΤ')
    timerMinutes: 25,
    secondsLeft: 25 * 60,
    timerRunning: false,
    hintsLeft: 3,
    currentRoomId: 0,
    solvedRooms: { 1: false, 2: false, 3: false, 4: false, 5: false },
    earnedSeals: [],
    davidStonesFound: 0,
    modalOpen: false,
    victoryAchieved: false,
    startTimestamp: null
  };

  // ---- Three.js Scene / Camera / Renderer ----
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.Fog(0x131b2e, 18, 52);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 1.72, 4.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  container.appendChild(renderer.domElement);

  // Ισορροπημένος φυσικός φωτισμός ώστε να μην «καίγεται» καμία υφή
  const hemiLight = new THREE.HemisphereLight(0xfff4d6, 0x334155, 0.68);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff7e6, 0.36);
  dirLight.position.set(8, 16, 10);
  scene.add(dirLight);

  const playerLantern = new THREE.PointLight(0xffe4b5, 0.42, 14);
  camera.add(playerLantern);
  scene.add(camera);

  // Κατασκευή 3D Κόσμου
  const world = window.BibleWorld3D.build(scene);

  // ---- Έλεγχος Κάμερας & Κίνησης (Υποστήριξη PC, Touch, Smart TV & Τηλεχειριστηρίου!) ----
  let yaw = 0;   // 0 = κοιτάει προς -Z
  let pitch = 0;
  let targetPos = null; // για ομαλή μετάβαση ή βήμα τηλεχειριστηρίου
  let targetYaw = null; // για ομαλή στροφή 30° με κλικ τηλεχειριστηρίου
  let autoWalk = false; // συνεχές αυτόματο περπάτημα (ιδανικό για projector χωρίς ποντίκι)
  const keys = {};
  const padState = { fwd: false, back: false, left: false, right: false };

  function setAutoWalk(enabled) {
    autoWalk = enabled;
    const autoBtn = document.getElementById('pad-auto');
    if (autoBtn) {
      autoBtn.classList.toggle('auto-active', autoWalk);
      autoBtn.textContent = autoWalk ? '⏹️' : '🚶';
    }
  }

  function stepMove(dir) {
    // Κάθε κλικ (π.χ. OK σε τηλεχειριστήριο TV) προχωρά ομαλά 2.6m μπροστά ή πίσω!
    setAutoWalk(false);
    const activeYaw = targetYaw !== null ? targetYaw : yaw;
    const basePos = targetPos ? targetPos.clone() : camera.position.clone();
    const stepVec = new THREE.Vector3(-Math.sin(activeYaw), 0, -Math.cos(activeYaw));
    basePos.addScaledVector(stepVec, dir * 2.6);
    world.clampPlayerPosition(basePos);
    targetPos = basePos;
    audio.playStep();
  }

  function stepTurn(dir) {
    // Κάθε κλικ (π.χ. OK σε τηλεχειριστήριο TV) στρίβει ομαλά 30° αριστερά ή δεξιά!
    const baseYaw = targetYaw !== null ? targetYaw : yaw;
    targetYaw = baseYaw + dir * (Math.PI / 6);
    audio.playClick();
  }

  let isDragging = false;
  let dragMoved = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let stepAccumulator = 0;

  // Raycaster για hover & click σε 3D αντικείμενα
  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2();
  let hoveredInteractive = null;

  const hoverTooltip = document.getElementById('hover-tooltip');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg, type = 'success') {
    toastEl.textContent = msg;
    toastEl.className = type === 'info' ? 'show toast-info' : 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.className = '';
    }, 3400);
  }

  // ---- Ενημέρωση HUD, Story Banner & Θεματικού Ήχου ----
  function getRoomByZ(z) {
    for (const r of DATA.rooms) {
      if (z <= r.zRange[0] && z > r.zRange[1]) return r;
    }
    return DATA.rooms[DATA.rooms.length - 1];
  }

  function updateRoomContext(force = false) {
    const room = getRoomByZ(camera.position.z);
    if (!force && room.id === state.currentRoomId) return;
    state.currentRoomId = room.id;

    const isSolved = !!state.solvedRooms[room.id];
    const ambMode = isSolved && room.solvedAmbience ? room.solvedAmbience : room.ambience;
    const ambLabel = isSolved && room.solvedAmbienceLabel ? room.solvedAmbienceLabel : room.ambienceLabel;

    // Εναλλαγή θεματικού ήχου δωματίου!
    if (state.started) {
      audio.setAmbience(ambMode);
    }

    // Ενημέρωση Top Story Reference Banner
    const badgeEl = document.getElementById('banner-testament');
    badgeEl.textContent = room.testament;
    badgeEl.className = 'testament-badge ' + (room.testamentType === 'new' ? 'new' : room.testamentType === 'finale' ? 'finale' : '');

    document.getElementById('banner-sound').textContent = '🎵 ' + ambLabel;
    document.getElementById('banner-title').textContent = room.title;
    document.getElementById('banner-ref').textContent = '📜 ' + room.reference;

    const puzzleBtn = document.getElementById('banner-puzzle-btn');
    if (room.id === 0) {
      puzzleBtn.style.display = 'none';
    } else {
      puzzleBtn.style.display = 'inline-block';
      puzzleBtn.textContent = isSolved ? '✅ Λυμένο (Προβολή)' : '🔒 Άνοιγμα Γρίφου Δωματίου';
    }

    // Χρώμα ατμοσφαιρικής ομίχλης ανά δωμάτιο
    const fogColors = {
      0: 0x161e2e,
      1: isSolved ? 0x1e3a5f : 0x1c140e,
      2: 0x3b2f1e,
      3: isSolved ? 0x1e3a5f : 0x0f172a,
      4: 0x3a2a1a,
      5: 0x385948
    };
    scene.fog.color.setHex(fogColors[room.id] || 0x131b2e);

    renderRoomStepper();
  }

  function renderSealsHUD() {
    const slots = document.querySelectorAll('.seal-slot');
    const sealOrder = ['hope', 'courage', 'faith', 'love'];
    slots.forEach((el, idx) => {
      if (state.earnedSeals.includes(sealOrder[idx])) {
        el.classList.add('earned');
      } else {
        el.classList.remove('earned');
      }
    });
  }

  function isRoomUnlocked(roomId) {
    if (roomId <= 1) return true;
    return !!state.solvedRooms[roomId - 1];
  }

  function renderRoomStepper() {
    const bar = document.getElementById('room-stepper');
    bar.innerHTML = '';
    DATA.rooms.forEach(r => {
      const btn = document.createElement('button');
      const unlocked = isRoomUnlocked(r.id);
      const solved = !!state.solvedRooms[r.id];
      btn.className = 'room-chip' + (state.currentRoomId === r.id ? ' active' : '') + (solved ? ' solved' : '') + (!unlocked ? ' locked' : '');
      btn.textContent = (solved ? '✓ ' : !unlocked ? '🔒 ' : '') + r.shortTitle;
      btn.onclick = () => {
        if (!unlocked) {
          audio.playError();
          showToast('Λύστε πρώτα τον γρίφο του προηγούμενου δωματίου!', 'info');
          return;
        }
        audio.playClick();
        setAutoWalk(false);
        targetPos = new THREE.Vector3(0, 1.72, r.spawnZ);
        targetYaw = null;
        yaw = 0;
        pitch = 0;
      };
      bar.appendChild(btn);
    });
  }

  // ---- Timer Loop ----
  function updateTimerDisplay() {
    const el = document.getElementById('timer-display');
    if (state.timerMinutes === 0) {
      el.textContent = '∞ Ελεύθερο';
      return;
    }
    const mins = Math.floor(state.secondsLeft / 60);
    const secs = state.secondsLeft % 60;
    el.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  setInterval(() => {
    if (!state.started || !state.timerRunning || state.victoryAchieved || state.timerMinutes === 0) return;
    if (state.secondsLeft > 0) {
      state.secondsLeft--;
      updateTimerDisplay();
      if (state.secondsLeft === 0) {
        showToast('⏰ Ο χρόνος έληξε — αλλά μπορείτε να συνεχίσετε μέχρι να ολοκληρώσετε την αποστολή!', 'info');
      }
    }
  }, 1000);

  // ---- Modals Management ----
  const modalOverlay = document.getElementById('modal-overlay');
  const modalContent = document.getElementById('modal-content');

  function openModal(html) {
    setAutoWalk(false);
    targetPos = null;
    targetYaw = null;
    modalContent.innerHTML = `<button class="modal-close" id="modal-close-btn" title="Κλείσιμο">✕</button>` + html;
    modalOverlay.classList.remove('hidden');
    state.modalOpen = true;
    document.getElementById('modal-close-btn').onclick = closeModal;
  }

  function closeModal() {
    modalOverlay.classList.add('hidden');
    state.modalOpen = false;
  }

  // ---- Story Reader Modal ----
  function openStoryModal(roomId) {
    audio.playClick();
    const room = DATA.rooms.find(r => r.id === roomId) || DATA.rooms[0];
    openModal(`
      <div class="modal-kicker">${room.testament} · ${room.reference}</div>
      <h2 class="modal-title">📖 ${room.title}</h2>
      <div class="story-box">${room.storySummary}</div>
      <div class="moral-box">✨ Μήνυμα Ιστορίας: ${room.storyMoral}</div>
      <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
        ${room.id > 0 ? `<button class="primary-btn" id="story-go-puzzle">🔒 Πάμε στον Γρίφο!</button>` : ''}
        <button class="secondary-btn" id="story-ok">Συνέχεια στην Εξερεύνηση</button>
      </div>
    `);
    document.getElementById('story-ok').onclick = closeModal;
    const gp = document.getElementById('story-go-puzzle');
    if (gp) gp.onclick = () => openRoomPuzzle(room.id);
  }

  // ---- Hint Modal ----
  function useHint() {
    audio.playClick();
    const room = DATA.rooms.find(r => r.id === state.currentRoomId) || DATA.rooms[0];
    if (state.hintsLeft <= 0) {
      openModal(`
        <div class="modal-kicker">💡 Κάρτες Βοήθειας</div>
        <h2 class="modal-title">Ο Σοφός Ξεναγός</h2>
        <div class="story-box">Χρησιμοποιήσατε ήδη τις 3 κάρτες βοήθειας, αλλά εδώ είναι μια φιλική υπενθύμιση για την τάξη:<br><br><strong>${room.hint}</strong></div>
        <div style="text-align:right"><button class="primary-btn" id="hint-ok">Ευχαριστούμε!</button></div>
      `);
      document.getElementById('hint-ok').onclick = closeModal;
      return;
    }
    state.hintsLeft--;
    document.getElementById('hint-count').textContent = state.hintsLeft;
    openModal(`
      <div class="modal-kicker">💡 Κάρτα Βοήθειας (Απομένουν ${state.hintsLeft})</div>
      <h2 class="modal-title">Βοήθεια για: ${room.title}</h2>
      <div class="story-box">${room.hint}</div>
      <div style="text-align:right"><button class="primary-btn" id="hint-ok">Κατάλαβα!</button></div>
    `);
    document.getElementById('hint-ok').onclick = closeModal;
  }

  // ---- Completion Handler for Rooms 1–4 ----
  function completeRoom(roomId) {
    const alreadySolved = state.solvedRooms[roomId];
    state.solvedRooms[roomId] = true;
    const room = DATA.rooms.find(r => r.id === roomId);

    if (room.seal && !state.earnedSeals.includes(room.seal.id)) {
      state.earnedSeals.push(room.seal.id);
    }

    world.solveRoomVisuals(roomId);
    renderSealsHUD();
    renderRoomStepper();
    updateRoomContext(true);

    audio.playSuccess();
    setTimeout(() => audio.playDoorOpen(), 620);

    const nextRoom = DATA.rooms.find(r => r.id === roomId + 1);
    openModal(`
      <div class="modal-kicker">🎉 Συγχαρητήρια στην Τάξη!</div>
      <h2 class="modal-title">${room.seal.icon} Κερδίσατε τη Σφραγίδα: «${room.seal.name}»!</h2>
      <div class="story-box">
        Ολοκληρώσατε το δωμάτιο <strong>${room.title}</strong> (${room.reference})!<br><br>
        ${roomId === 1 ? '🌈 Η βροχή σταμάτησε και το Ουράνιο Τόξο φάνηκε στο παράθυρο της Κιβωτού! ' : ''}
        ${roomId === 3 ? '🌅 Η τρικυμία γαλήνεψε και ο ουρανός άνοιξε πάνω από τη λίμνη της Γαλιλαίας! ' : ''}
        Η πύλη προς το επόμενο επεισόδιο (<strong>${nextRoom.title}</strong>) μόλις άνοιξε!
      </div>
      <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
        <button class="secondary-btn" id="stay-room">Παραμονή στο Δωμάτιο</button>
        <button class="primary-btn" id="walk-next">🚪 Προχωράμε στο Επόμενο Δωμάτιο →</button>
      </div>
    `);
    document.getElementById('stay-room').onclick = closeModal;
    document.getElementById('walk-next').onclick = () => {
      closeModal();
      targetPos = new THREE.Vector3(0, 1.72, nextRoom.spawnZ);
      yaw = 0;
      pitch = 0;
    };
  }

  // ===========================================================================
  // ΟΙ 5 ΔΙΑΔΡΑΣΤΙΚΟΙ ΓΡΙΦΟΙ ΤΩΝ ΔΩΜΑΤΙΩΝ
  // ===========================================================================
  function openRoomPuzzle(roomId) {
    audio.playClick();
    if (roomId === 1) openPuzzleNoah();
    else if (roomId === 2) openPuzzleDavid();
    else if (roomId === 3) openPuzzleGalilee();
    else if (roomId === 4) openPuzzleSamaritan();
    else if (roomId === 5) openPuzzleResurrection();
  }

  // ---- ΓΡΙΦΟΣ 1: ΚΙΒΩΤΟΣ ΤΟΥ ΝΩΕ (Ζευγάρια + Λουκέτο 4-0-2) ----
  function openPuzzleNoah() {
    const p = DATA.puzzles.noah;
    const shuffledRight = [...p.pairs].sort(() => Math.random() - 0.5);
    let selectedLeft = null;
    const matched = new Set();
    const digits = [0, 0, 0];

    function render() {
      const allMatched = matched.size === p.pairs.length;
      openModal(`
        <div class="modal-kicker">Δωμάτιο 1 · Παλαιά Διαθήκη · Γένεση 6–9</div>
        <h2 class="modal-title">🚢 Το Λουκέτο της Κιβωτού του Νώε</h2>

        <div class="wide-two-col">
          <div class="col-panel">
            <div style="font-weight:800; color:#fde68a; font-size:0.96rem;">Βήμα 1: Ταιριάξτε τα 4 ζευγάρια της ιστορίας (${matched.size}/4)</div>
            <div class="match-grid">
              <div class="match-col">
                ${p.pairs.map(item => `
                  <button class="match-item ${matched.has(item.id) ? 'matched' : selectedLeft === item.id ? 'selected' : ''}"
                          data-left="${item.id}" ${matched.has(item.id) ? 'disabled' : ''}>
                    ${item.left}
                  </button>`).join('')}
              </div>
              <div class="match-col">
                ${shuffledRight.map(item => `
                  <button class="match-item ${matched.has(item.id) ? 'matched' : ''}"
                          data-right="${item.id}" ${matched.has(item.id) ? 'disabled' : ''}>
                    ${item.right}
                  </button>`).join('')}
              </div>
            </div>
          </div>

          <div class="padlock-panel" style="opacity:${allMatched ? 1 : 0.45}; pointer-events:${allMatched ? 'auto' : 'none'}">
            <div style="font-weight:800; color:#fde047; font-size:1.02rem;">🔐 Βήμα 2: Ψηφιακό Λουκέτο (3 Ψηφία)</div>
            <div style="font-size:0.88rem; color:#cbd5e1; margin-top:4px; line-height:1.35;">
              ${p.lockClue}
              ${state.difficulty === 'easy' ? '<br><span style="color:#86efac;">(Βοήθεια Α’–Γ’: 40 μέρες βροχή + 2 ζώα = 4 - 0 - 2)</span>' : ''}
            </div>
            <div class="digit-row">
              ${digits.map((d, i) => `
                <div class="digit-wheel">
                  <button class="digit-btn" data-up="${i}">▲</button>
                  <div class="digit-val">${d}</div>
                  <button class="digit-btn" data-down="${i}">▼</button>
                </div>`).join('')}
            </div>
            <button class="primary-btn" id="noah-unlock">🔓 Ξεκλείδωμα Κιβωτού</button>
            <div class="feedback-msg" id="noah-fb"></div>
          </div>
        </div>
      `);

      modalContent.querySelectorAll('[data-left]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          selectedLeft = btn.dataset.left;
          render();
        };
      });

      modalContent.querySelectorAll('[data-right]').forEach(btn => {
        btn.onclick = () => {
          if (!selectedLeft) {
            audio.playError();
            return;
          }
          if (btn.dataset.right === selectedLeft) {
            audio.playSuccess();
            matched.add(selectedLeft);
            selectedLeft = null;
            render();
          } else {
            audio.playError();
            selectedLeft = null;
            render();
            const fb = document.getElementById('noah-fb');
            if (fb) { fb.textContent = 'Δοκιμάστε ξανά αυτό το ζευγάρι!'; fb.className = 'feedback-msg err'; }
          }
        };
      });

      modalContent.querySelectorAll('[data-up]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          const idx = +btn.dataset.up;
          digits[idx] = (digits[idx] + 1) % 10;
          render();
        };
      });
      modalContent.querySelectorAll('[data-down]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          const idx = +btn.dataset.down;
          digits[idx] = (digits[idx] + 9) % 10;
          render();
        };
      });

      const unlockBtn = document.getElementById('noah-unlock');
      if (unlockBtn) {
        unlockBtn.onclick = () => {
          if (digits.join('') === p.lockCode) {
            completeRoom(1);
          } else {
            audio.playError();
            const fb = document.getElementById('noah-fb');
            fb.textContent = 'Όχι ακόμα! Σκεφτείτε: 40 ημέρες βροχή και 2 ζώα σε κάθε ζευγάρι!';
            fb.className = 'feedback-msg err';
          }
        };
      }
    }
    render();
  }

  // ---- ΓΡΙΦΟΣ 2: ΚΟΙΛΑΔΑ ΤΟΥ ΔΑΒΙΔ (3 Ερωτήσεις + Κωδικός 5-1-7) ----
  function openPuzzleDavid() {
    const p = DATA.puzzles.david;
    const answered = [false, false, false];
    const digits = [0, 0, 0];

    function render() {
      const allAnswered = answered.every(Boolean);
      openModal(`
        <div class="modal-kicker">Δωμάτιο 2 · Παλαιά Διαθήκη · Α’ Βασιλειών 17</div>
        <h2 class="modal-title">🛡️ Η Χάλκινη Ασπίδα του Δαβίδ</h2>

        <div class="wide-two-col david-cols">
          <div class="col-panel" style="gap:0;">
            ${p.questions.map((q, qi) => `
              <div class="quiz-q">
                <h4>${qi + 1}. ${q.q} ${answered[qi] ? `<span style="color:#4ade80;">✓ Ψηφίο: ${q.digitRevealed}</span>` : ''}</h4>
                <div class="quiz-opts horizontal-opts">
                  ${q.options.map((opt, oi) => `
                    <button class="quiz-opt ${answered[qi] && oi === q.correct ? 'correct' : ''}"
                            data-q="${qi}" data-o="${oi}" ${answered[qi] ? 'disabled' : ''}>
                      ${opt}
                    </button>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="padlock-panel" style="opacity:${allAnswered ? 1 : 0.55};">
            <div style="font-size:0.86rem; color:#fde68a; margin-bottom:6px;">🪨 Λείοι λίθοι από το ρυάκι: <strong>${state.davidStonesFound}/5</strong></div>
            <div style="font-weight:800; color:#fde047; font-size:1rem;">🔐 Κωδικός Χάλκινης Πύλης</div>
            <div style="font-size:0.86rem; color:#cbd5e1; margin-top:4px;">
              Αποκαλυμμένα ψηφία: <strong>${p.questions.map((q, i) => answered[i] ? q.digitRevealed : '?').join(' - ')}</strong>
            </div>
            <div class="digit-row" style="pointer-events:${allAnswered ? 'auto' : 'none'}">
              ${digits.map((d, i) => `
                <div class="digit-wheel">
                  <button class="digit-btn" data-up="${i}">▲</button>
                  <div class="digit-val">${d}</div>
                  <button class="digit-btn" data-down="${i}">▼</button>
                </div>`).join('')}
            </div>
            <button class="primary-btn" id="david-unlock" ${allAnswered ? '' : 'disabled style="opacity:0.5; cursor:not-allowed;"'}>🔓 Άνοιγμα Πύλης</button>
            <div class="feedback-msg" id="david-fb"></div>
          </div>
        </div>
      `);

      modalContent.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.onclick = () => {
          const qi = +btn.dataset.q;
          const oi = +btn.dataset.o;
          if (oi === p.questions[qi].correct) {
            audio.playSuccess();
            answered[qi] = true;
            if (state.difficulty === 'easy') digits[qi] = +p.questions[qi].digitRevealed;
            render();
          } else {
            audio.playError();
            btn.classList.add('wrong');
          }
        };
      });

      modalContent.querySelectorAll('[data-up]').forEach(btn => {
        btn.onclick = () => { audio.playClick(); const i = +btn.dataset.up; digits[i] = (digits[i] + 1) % 10; render(); };
      });
      modalContent.querySelectorAll('[data-down]').forEach(btn => {
        btn.onclick = () => { audio.playClick(); const i = +btn.dataset.down; digits[i] = (digits[i] + 9) % 10; render(); };
      });

      const ub = document.getElementById('david-unlock');
      if (ub) {
        ub.onclick = () => {
          if (digits.join('') === p.lockCode) {
            completeRoom(2);
          } else {
            audio.playError();
            const fb = document.getElementById('david-fb');
            fb.textContent = 'Ελέγξτε τα 3 ψηφία που αποκαλύφθηκαν παραπάνω (5 - 1 - 7)!';
            fb.className = 'feedback-msg err';
          }
        };
      }
    }
    render();
  }

  // ---- ΓΡΙΦΟΣ 3: ΤΡΙΚΥΜΙΑ ΣΤΗ ΓΑΛΙΛΑΙΑ (Χρονική Σειρά Γεγονότων) ----
  function openPuzzleGalilee() {
    const p = DATA.puzzles.galilee;
    // Ανακατεμένη αρχική σειρά (πάντα διαφορετική από τη σωστή)
    const items = [p.correctOrder[2], p.correctOrder[0], p.correctOrder[3], p.correctOrder[1]];

    function render(feedback = '') {
      openModal(`
        <div class="modal-kicker">Δωμάτιο 3 · Καινή Διαθήκη · Κατά Μάρκον 4:35–41</div>
        <h2 class="modal-title">⛵ Η Κατάπαυση της Τρικυμίας</h2>
        <p class="modal-subtitle">
          Βάλτε τις 4 στιγμές του θαύματος στη <strong>σωστή χρονική σειρά</strong> (1 → 2 → 3 → 4) με τα βελάκια ◄ / ►!
          ${state.difficulty === 'easy' ? ' <span style="color:#86efac;">(Βοήθεια Α’–Γ’: 1ο μπαίνουν στο πλοίο ⛵, 4ο γαληνεύει η θάλασσα 🌅)</span>' : ''}
        </p>

        <div class="order-list">
          ${items.map((item, idx) => `
            <div class="order-card">
              <div class="order-num">${idx + 1}</div>
              <div style="flex:1; font-size:0.95rem; font-weight:600; line-height:1.35;">${item.icon} ${item.text}</div>
              <div class="order-controls">
                <button class="digit-btn" data-moveup="${idx}" ${idx === 0 ? 'disabled' : ''} title="Προς τα πίσω (πιο νωρίς)">◄</button>
                <button class="digit-btn" data-movedown="${idx}" ${idx === items.length - 1 ? 'disabled' : ''} title="Προς τα μπροστά (πιο αργά)">►</button>
              </div>
            </div>
          `).join('')}
        </div>

        <div style="text-align:center;">
          <button class="primary-btn" id="galilee-check">🌅 «Σιώπα, ησύχασε!» — Έλεγχος Σειράς</button>
          <div class="feedback-msg err" id="galilee-fb">${feedback}</div>
        </div>
      `);

      modalContent.querySelectorAll('[data-moveup]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          const i = +btn.dataset.moveup;
          [items[i - 1], items[i]] = [items[i], items[i - 1]];
          render();
        };
      });
      modalContent.querySelectorAll('[data-movedown]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          const i = +btn.dataset.movedown;
          [items[i + 1], items[i]] = [items[i], items[i + 1]];
          render();
        };
      });

      document.getElementById('galilee-check').onclick = () => {
        const isCorrect = items.every((it, idx) => it.id === p.correctOrder[idx].id);
        if (isCorrect) {
          completeRoom(3);
        } else {
          audio.playError();
          render('Κάποια κάρτα δεν είναι στη σωστή σειρά ακόμα — σκεφτείτε τι συνέβη πρώτα και τι τελευταίο!');
        }
      };
    }
    render();
  }

  // ---- ΓΡΙΦΟΣ 4: Ο ΚΑΛΟΣ ΣΑΜΑΡΕΙΤΗΣ (Ερώτηση + Κώδικας Συμβόλων → ΑΓΑΠΗ) ----
  function openPuzzleSamaritan() {
    const p = DATA.puzzles.samaritan;
    let valuesSolved = false;
    let entered = [];

    function render(feedback = '') {
      openModal(`
        <div class="modal-kicker">Δωμάτιο 4 · Καινή Διαθήκη · Κατά Λουκάν 10:25–37</div>
        <h2 class="modal-title">💛 Ο Κώδικας του Καλού Σαμαρείτη</h2>

        <div class="wide-two-col equal-cols">
          <div class="col-panel">
            <div class="quiz-q" style="margin-bottom:0;">
              <h4>Βήμα 1: ${p.valuesQuestion.q}</h4>
              <div class="quiz-opts">
                ${p.valuesQuestion.options.map((opt, oi) => `
                  <button class="quiz-opt ${valuesSolved && oi === p.valuesQuestion.correct ? 'correct' : ''}"
                          data-val="${oi}" ${valuesSolved ? 'disabled' : ''}>
                    ${opt}
                  </button>`).join('')}
              </div>
            </div>

            <div class="quiz-q" style="margin-bottom:0;">
              <h4 style="margin-bottom:6px;">🔑 Πίνακας Συμβόλων</h4>
              <div class="cipher-legend">
                ${p.cipherLegend.map(c => `<div class="legend-pill">${c.symbol} = ${c.letter}</div>`).join('')}
              </div>
            </div>
          </div>

          <div class="padlock-panel" style="opacity:${valuesSolved ? 1 : 0.45}; pointer-events:${valuesSolved ? 'auto' : 'none'}">
            <div style="font-weight:800; color:#fde047; font-size:1.02rem;">🔐 Βήμα 2: Αποκρυπτογραφήστε τη Λέξη-Κλειδί!</div>
            <div class="cipher-code-row">
              ${p.encodedSequence.map((sym, idx) => `
                <div class="cipher-slot">
                  <div class="sym">${sym}</div>
                  <div class="ltr">${entered[idx] || '_'}</div>
                </div>
              `).join('')}
            </div>

            <div class="letter-bank">
              ${p.cipherLegend.map(c => `<button class="letter-tile" data-letter="${c.letter}">${c.letter}</button>`).join('')}
              <button class="secondary-btn" id="cipher-clear" style="padding:8px 14px;">⌫ Σβήσιμο</button>
            </div>

            <button class="primary-btn" id="samaritan-unlock">🔓 Ξεκλείδωμα Πύλης Ιεριχούς</button>
            <div class="feedback-msg err">${feedback}</div>
          </div>
        </div>
      `);

      modalContent.querySelectorAll('[data-val]').forEach(btn => {
        btn.onclick = () => {
          if (+btn.dataset.val === p.valuesQuestion.correct) {
            audio.playSuccess();
            valuesSolved = true;
            if (state.difficulty === 'easy') entered = ['Α'];
            render();
          } else {
            audio.playError();
            btn.classList.add('wrong');
          }
        };
      });

      modalContent.querySelectorAll('[data-letter]').forEach(btn => {
        btn.onclick = () => {
          if (entered.length < p.targetWord.length) {
            audio.playClick();
            entered.push(btn.dataset.letter);
            render();
          }
        };
      });

      const clr = document.getElementById('cipher-clear');
      if (clr) clr.onclick = () => { audio.playClick(); entered.pop(); render(); };

      const ub = document.getElementById('samaritan-unlock');
      if (ub) {
        ub.onclick = () => {
          if (entered.join('') === p.targetWord) {
            completeRoom(4);
          } else {
            audio.playError();
            render('Κοιτάξτε προσεκτικά κάθε σύμβολο στον πίνακα παραπάνω (π.χ. ❤️ = Α)!');
          }
        };
      }
    }
    render();
  }

  // ---- ΓΡΙΦΟΣ 5: ΦΩΤΕΙΝΟΣ ΚΗΠΟΣ ΤΗΣ ΑΝΑΣΤΑΣΗΣ (Χρονολογικός Βωμός των 4 Σφραγίδων) ----
  function openPuzzleResurrection() {
    const p = DATA.puzzles.resurrection;
    const seals = DATA.rooms.filter(r => r.seal).map(r => r.seal);
    const placed = [null, null, null, null];
    let selectedSealId = null;

    function render(feedback = '') {
      const allPlaced = placed.every(Boolean);
      openModal(`
        <div class="modal-kicker">Τελικός Σταθμός · Καινή Διαθήκη · Κατά Ματθαίον 28 & Ιωάννην 20</div>
        <h2 class="modal-title">✨ Ο Βωμός των 4 Σφραγίδων στον Κήπο της Ανάστασης</h2>

        <div class="wide-two-col altar-cols">
          <div class="col-panel">
            <div style="font-size:0.9rem; color:#cbd5e1; line-height:1.4;">
              1. Διαλέξτε μία από τις 4 Σφραγίδες.<br>2. Πατήστε τη σωστή θέση δεξιά (Παλαιά → Καινή Διαθήκη).
            </div>
            <div class="seal-picker">
              ${seals.map(s => {
                const isUsed = placed.includes(s.id);
                return `
                  <button class="seal-pick-btn ${selectedSealId === s.id ? 'selected' : ''}"
                          data-seal="${s.id}" ${isUsed ? 'disabled' : ''}>
                    ${s.icon} ${s.name} ${state.difficulty === 'easy' ? `(${s.storyShort})` : ''}
                  </button>`;
              }).join('')}
            </div>
            <button class="primary-btn" id="altar-finish" style="width:100%; ${allPlaced ? '' : 'opacity:0.5; cursor:not-allowed;'}" ${allPlaced ? '' : 'disabled'}>
              ☀️ Ολοκλήρωση Αποστολής!
            </button>
            <div class="feedback-msg err">${feedback}</div>
          </div>

          <div class="altar-slots">
            ${p.slots.map((sl, idx) => {
              const sealObj = seals.find(x => x.id === placed[idx]);
              return `
                <button type="button" class="altar-slot ${sealObj ? 'filled' : ''}" data-slot="${idx}" style="text-align:left; color:#f8fafc;">
                  <div style="font-size:0.78rem; color:#fde047; font-weight:800;">${sl.eraLabel}</div>
                  <div style="font-size:0.95rem; font-weight:700; margin:4px 0;">${sl.prompt}</div>
                  <div style="margin-top:6px; font-size:1.02rem; font-weight:800; color:${sealObj ? '#86efac' : '#94a3b8'};">
                    ${sealObj ? `${sealObj.icon} Σφραγίδα: ${sealObj.name}` : '⬇ Κλικ για τοποθέτηση'}
                  </div>
                </button>`;
            }).join('')}
          </div>
        </div>
      `);

      modalContent.querySelectorAll('[data-seal]').forEach(btn => {
        btn.onclick = () => {
          audio.playClick();
          selectedSealId = btn.dataset.seal;
          render();
        };
      });

      modalContent.querySelectorAll('[data-slot]').forEach(slotEl => {
        slotEl.onclick = () => {
          const idx = +slotEl.dataset.slot;
          if (placed[idx]) {
            // Αφαίρεση για αλλαγή
            audio.playClick();
            placed[idx] = null;
            render();
            return;
          }
          if (!selectedSealId) {
            audio.playError();
            render('Διαλέξτε πρώτα μια σφραγίδα από τα κουμπιά παραπάνω!');
            return;
          }
          audio.playClick();
          placed[idx] = selectedSealId;
          selectedSealId = null;
          render();
        };
      });

      const fin = document.getElementById('altar-finish');
      if (fin) {
        fin.onclick = () => {
          const ok = p.slots.every((sl, idx) => placed[idx] === sl.expectedSeal);
          if (ok) {
            triggerGrandVictory();
          } else {
            audio.playError();
            render('Κάποια σφραγίδα βρίσκεται σε λάθος ιστορία! Κάντε κλικ πάνω της για να τη μετακινήσετε.');
          }
        };
      }
    }
    render();
  }

  function triggerGrandVictory() {
    state.solvedRooms[5] = true;
    state.victoryAchieved = true;
    state.timerRunning = false;
    world.solveRoomVisuals(5);
    updateRoomContext(true);
    audio.playVictoryFanfare();

    const elapsedSec = state.startTimestamp ? Math.round((Date.now() - state.startTimestamp) / 1000) : 0;
    const m = Math.floor(elapsedSec / 60);
    const s = elapsedSec % 60;

    openModal(`
      <div class="modal-kicker">🏆 ΜΕΓΑΛΗ ΝΙΚΗ ΤΗΣ ΤΑΞΗΣ! 🏆</div>
      <h2 class="modal-title">☀️ Ο Αρχαίος Χάρτης της Γραφής Ολοκληρώθηκε!</h2>
      <div class="wide-two-col equal-cols">
        <div class="col-panel">
          <div class="story-box" style="margin-bottom:10px;">
            Μπράβο σε όλα τα παιδιά! Με συνεργασία, παρατηρητικότητα και γνώση ενώσατε την <strong>Παλαιά</strong> με την <strong>Καινή Διαθήκη</strong> στον Φωτεινό Κήπο της Ανάστασης σε <strong>${m} λ. ${s} δ.</strong>!
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="secondary-btn" id="vic-explore">🌿 Εξερεύνηση στον Κήπο</button>
            <button class="primary-btn" id="vic-restart">🔄 Νέο Παιχνίδι</button>
          </div>
        </div>

        <div class="victory-list">
          <div class="victory-row"><span>🌈 <strong>1. Ελπίδα</strong> — Η Κιβωτός του Νώε</span><span style="color:#fde68a;">Παλαιά · Γένεση 6–9</span></div>
          <div class="victory-row"><span>⭐ <strong>2. Θάρρος</strong> — Ο Μικρός Δαβίδ</span><span style="color:#fde68a;">Παλαιά · Α’ Βασιλειών 17</span></div>
          <div class="victory-row"><span>⚓ <strong>3. Πίστη</strong> — Τρικυμία στη Γαλιλαία</span><span style="color:#fde68a;">Καινή · Μάρκος 4:35–41</span></div>
          <div class="victory-row"><span>💛 <strong>4. Αγάπη</strong> — Ο Καλός Σαμαρείτης</span><span style="color:#fde68a;">Καινή · Λουκάς 10:25–37</span></div>
          <div class="victory-row"><span>☀️ <strong>5. Φως & Ζωή</strong> — Κήπος Ανάστασης</span><span style="color:#fde68a;">Καινή · Ιωάννης 20</span></div>
        </div>
      </div>
    `);
    document.getElementById('vic-explore').onclick = closeModal;
    document.getElementById('vic-restart').onclick = () => window.location.reload();
  }

  // ---- Click σε 3D Αντικείμενα ----
  function handleInteract(meta) {
    if (!meta) return;
    if (meta.type === 'story') {
      openStoryModal(meta.roomId);
    } else if (meta.type === 'info') {
      audio.playClick();
      showToast(meta.infoText || meta.label, 'info');
    } else if (meta.type === 'puzzle') {
      openRoomPuzzle(meta.roomId);
    } else if (meta.type === 'door') {
      const door = world.doors[meta.doorKey];
      if (door && door.open) {
        audio.playClick();
        showToast('Η πύλη είναι ανοιχτή — προχωρήστε ευθεία!', 'info');
      } else {
        openRoomPuzzle(meta.roomId);
      }
    } else if (meta.type === 'david_stone') {
      const stoneObj = world.animatables.davidStones[meta.stoneIdx];
      if (stoneObj && !stoneObj.collected) {
        stoneObj.collected = true;
        stoneObj.mesh.visible = false;
        state.davidStonesFound++;
        audio.playStonePickup(state.davidStonesFound);
        if (state.davidStonesFound === 5) {
          showToast('🪨 Βρήκατε και τους 5 λείους λίθους του Δαβίδ! Πηγαίνετε στη Χάλκινη Ασπίδα!');
        } else {
          showToast(`🪨 Συλλέξατε τον λείο λίθο #${state.davidStonesFound} από τους 5!`, 'info');
        }
      }
    }
  }

  // ---- Input Listeners (Keyboard + Smart TV Remote D-Pad + Mouse Drag + Touch Pad) ----
  function resolveDirectionKey(e) {
    const code = e.code || '';
    const key = e.key || '';
    const kc = e.keyCode || e.which || 0;
    if (code === 'ArrowUp' || code === 'KeyW' || key === 'ArrowUp' || key === 'Up' || key === 'w' || key === 'W' || kc === 38) return 'up';
    if (code === 'ArrowDown' || code === 'KeyS' || key === 'ArrowDown' || key === 'Down' || key === 's' || key === 'S' || kc === 40) return 'down';
    if (code === 'ArrowLeft' || code === 'KeyA' || key === 'ArrowLeft' || key === 'Left' || key === 'a' || key === 'A' || kc === 37) return 'left';
    if (code === 'ArrowRight' || code === 'KeyD' || key === 'ArrowRight' || key === 'Right' || key === 'd' || key === 'D' || kc === 39) return 'right';
    return null;
  }

  function isBackKey(e) {
    const key = e.key || '';
    const kc = e.keyCode || e.which || 0;
    return key === 'Escape' || key === 'Backspace' || key === 'GoBack' || key === 'BrowserBack' || kc === 27 || kc === 461 || kc === 10009;
  }

  window.addEventListener('keydown', e => {
    if (state.modalOpen) {
      if (isBackKey(e)) {
        e.preventDefault();
        closeModal();
      }
      return;
    }
    if (!state.started) return;

    const dir = resolveDirectionKey(e);
    if (!dir) return;

    // Αν είναι εστιασμένο κάποιο κουμπί HUD (π.χ. πλοήγηση με D-pad τηλεχειριστηρίου), μόνο αν ΔΕΝ είναι κουμπί μενού κινούμε την κάμερα
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    const isPadButton = document.activeElement && document.activeElement.classList.contains('pad-btn');
    if (activeTag === 'BUTTON' && !isPadButton) return;

    e.preventDefault();
    keys[dir] = true;
    setAutoWalk(false);

    // Εγγύηση κίνησης ακόμα κι αν το τηλεχειριστήριο TV στέλνει στιγμιαίο tap (χωρίς hold)!
    if (!e.repeat) {
      if (dir === 'up') stepMove(1);
      else if (dir === 'down') stepMove(-1);
      else if (dir === 'left') stepTurn(1);
      else if (dir === 'right') stepTurn(-1);
    } else {
      targetPos = null;
      targetYaw = null;
    }
  });

  window.addEventListener('keyup', e => {
    const dir = resolveDirectionKey(e);
    if (dir) keys[dir] = false;
  });

  renderer.domElement.addEventListener('pointerdown', e => {
    if (state.modalOpen) return;
    isDragging = true;
    dragMoved = false;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    targetPos = null;
    targetYaw = null;
  });

  window.addEventListener('pointermove', e => {
    if (state.modalOpen) return;
    mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

    if (isDragging) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
      yaw -= dx * 0.0045;
      pitch = Math.max(-0.55, Math.min(0.55, pitch - dy * 0.0035));
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });

  let lastPointerInteractAt = 0;
  window.addEventListener('pointerup', () => {
    if (isDragging && !dragMoved && !state.modalOpen && hoveredInteractive) {
      lastPointerInteractAt = Date.now();
      handleInteract(hoveredInteractive);
    }
    isDragging = false;
  });

  // Εφεδρικός click listener στον 3D καμβά για Smart TV browsers που στέλνουν μόνο 'click' (χωρίς pointerdown/up)
  renderer.domElement.addEventListener('click', e => {
    if (state.modalOpen || !state.started) return;
    if (Date.now() - lastPointerInteractAt < 250) return;
    mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObjects(world.interactables, false);
    if (hits.length > 0 && hits[0].distance < 16) {
      handleInteract(hits[0].object.userData.interactive);
    }
  });

  // On-screen Classroom Walk Pad bindings:
  // Υποστηρίζει ΤΑΥΤΟΧΡΟΝΑ παρατεταμένο κράτημα (ποντίκι/αφή) ΚΑΙ απλό κλικ (τηλεχειριστήριο Smart TV / Projector)!
  function bindPad(id, prop, onSingleClick) {
    const el = document.getElementById(id);
    if (!el) return;
    let downAt = 0;
    let heldLong = false;
    let holdTimer = null;

    const startHold = (e) => {
      if (e.type === 'touchstart') e.preventDefault();
      downAt = Date.now();
      heldLong = false;
      clearTimeout(holdTimer);
      // Αν κρατηθεί > 160ms, περνάει σε συνεχή κίνηση (ποντίκι / touchscreen)
      holdTimer = setTimeout(() => {
        heldLong = true;
        padState[prop] = true;
        targetPos = null;
        targetYaw = null;
        setAutoWalk(false);
      }, 160);
    };

    const endHold = () => {
      clearTimeout(holdTimer);
      padState[prop] = false;
    };

    el.addEventListener('pointerdown', startHold);
    el.addEventListener('pointerup', endHold);
    el.addEventListener('pointerleave', endHold);
    el.addEventListener('pointercancel', endHold);
    el.addEventListener('mousedown', startHold);
    el.addEventListener('mouseup', endHold);
    el.addEventListener('touchstart', startHold, { passive: false });
    el.addEventListener('touchend', endHold);

    // Κλικ με τηλεχειριστήριο TV (OK) ή σύντομο πάτημα -> καθαρό, ομαλό βήμα ή στροφή 30°!
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (!state.started || state.modalOpen) return;
      if (heldLong && Date.now() - downAt > 180) {
        heldLong = false;
        return;
      }
      onSingleClick();
    });
  }

  bindPad('pad-fwd', 'fwd', () => stepMove(1));
  bindPad('pad-back', 'back', () => stepMove(-1));
  bindPad('pad-left', 'left', () => stepTurn(1));
  bindPad('pad-right', 'right', () => stepTurn(-1));

  document.getElementById('pad-center').onclick = () => {
    if (!state.started) return;
    audio.playClick();
    targetYaw = 0;
    pitch = 0;
    showToast('👁️ Η κάμερα ευθυγραμμίστηκε ευθεία μπροστά!', 'info');
  };

  document.getElementById('pad-auto').onclick = () => {
    if (!state.started) return;
    audio.playClick();
    targetPos = null;
    setAutoWalk(!autoWalk);
    showToast(autoWalk ? '🚶 Αυτόματο περπάτημα ενεργό — πατήστε ξανά για παύση!' : '⏹️ Σταμάτησε το αυτόματο περπάτημα.', 'info');
  };

  // HUD Buttons
  document.getElementById('banner-story-btn').onclick = () => openStoryModal(state.currentRoomId);
  document.getElementById('banner-puzzle-btn').onclick = () => openRoomPuzzle(state.currentRoomId);
  document.getElementById('hint-btn').onclick = useHint;
  document.getElementById('pause-btn').onclick = () => {
    audio.playClick();
    state.timerRunning = !state.timerRunning;
    document.getElementById('pause-btn').textContent = state.timerRunning ? '⏸️' : '▶️';
  };
  document.getElementById('sound-btn').onclick = () => {
    audio.init();
    const muted = audio.toggleMute();
    document.getElementById('sound-btn').textContent = muted ? '🔇 Ήχος: Κλειστός' : '🔊 Ήχος: Ενεργός';
  };

  // ---- Welcome Screen Setup ----
  document.querySelectorAll('[data-diff]').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('[data-diff]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.difficulty = btn.dataset.diff;
    };
  });
  document.querySelectorAll('[data-time]').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('[data-time]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.timerMinutes = +btn.dataset.time;
      state.secondsLeft = state.timerMinutes * 60;
      updateTimerDisplay();
    };
  });

  document.getElementById('start-game-btn').onclick = () => {
    audio.init();
    audio.playSuccess();
    state.started = true;
    state.timerRunning = true;
    state.startTimestamp = Date.now();
    document.getElementById('start-overlay').classList.add('hidden');
    updateTimerDisplay();
    updateRoomContext(true);
    showToast('🧭 Καλώς ήρθατε! Προχωρήστε μπροστά προς τον διάδρομο της Κιβωτού του Νώε!', 'info');
  };

  // Resize Handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---- Main Animation Loop ----
  const clock = new THREE.Clock();
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.getElapsedTime();

    if (state.started && !state.modalOpen) {
      // Στροφή (συνεχής με παρατεταμένο πάτημα Ή ομαλή στροφή 30° από κλικ τηλεχειριστηρίου!)
      const turnSpeed = 1.95;
      if (keys['left'] || padState.left) {
        yaw += turnSpeed * dt;
        targetYaw = null;
      } else if (keys['right'] || padState.right) {
        yaw -= turnSpeed * dt;
        targetYaw = null;
      } else if (targetYaw !== null) {
        const diff = targetYaw - yaw;
        if (Math.abs(diff) < 0.015) {
          yaw = targetYaw;
          targetYaw = null;
        } else {
          yaw += diff * Math.min(1, dt * 8.5);
        }
      }

      // Μετακίνηση μπρος/πίσω (συνεχής, autoWalk για projector, ή ομαλό βήμα από κλικ τηλεχειριστηρίου!)
      const moveSpeed = autoWalk ? 4.2 : 6.2;
      let move = 0;
      if (keys['up'] || padState.fwd || autoWalk) move += 1;
      if (keys['down'] || padState.back) move -= 1;

      if (move !== 0 && !targetPos) {
        const prevZ = camera.position.z;
        const prevX = camera.position.x;
        forwardVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        camera.position.addScaledVector(forwardVec, move * moveSpeed * dt);
        world.clampPlayerPosition(camera.position);

        // Αν το αυτόματο περπάτημα φτάσει σε κλειστή πόρτα/τοίχο, σταματά ευγενικά
        if (autoWalk && Math.hypot(camera.position.x - prevX, camera.position.z - prevZ) < 0.005) {
          setAutoWalk(false);
        }

        // Απαλός ρυθμός βημάτων
        stepAccumulator += dt * Math.abs(move);
        if (stepAccumulator > 0.42) {
          stepAccumulator = 0;
          audio.playStep();
        }
      } else if (targetPos) {
        camera.position.lerp(targetPos, Math.min(1, dt * 6.5));
        if (camera.position.distanceTo(targetPos) < 0.06) {
          camera.position.copy(targetPos);
          targetPos = null;
        }
      }

      // Εφαρμογή περιστροφής κάμερας
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Έλεγχος αλλαγής δωματίου & ήχου
      updateRoomContext(false);

      // Raycast για hover feedback σε 3D αντικείμενα
      raycaster.setFromCamera(mouseNDC, camera);
      const hits = raycaster.intersectObjects(world.interactables, false);
      if (hits.length > 0 && hits[0].distance < 15) {
        hoveredInteractive = hits[0].object.userData.interactive;
        hoverTooltip.textContent = hoveredInteractive.label;
        hoverTooltip.classList.remove('hidden');
        container.classList.add('pointer-hover');
      } else {
        hoveredInteractive = null;
        hoverTooltip.classList.add('hidden');
        container.classList.remove('pointer-hover');
      }
    }

    world.update(dt, elapsed);
    renderer.render(scene, camera);
  }

  // Αρχική προετοιμασία UI
  updateTimerDisplay();
  renderSealsHUD();
  updateRoomContext(true);
  animate();
})();
