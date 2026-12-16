// =============================================================================
// 3D WORLD BUILDER — 5 ΘΕΜΑΤΙΚΑ ΔΩΜΑΤΙΑ + ΔΙΑΔΡΟΜΟΙ (Three.js)
// Procedural CanvasTextures + 3D ελληνικές πινακίδες αναφοράς + animations
// =============================================================================

window.BibleWorld3D = (function () {
  // ---- Βοηθητικά Procedural Textures ----
  function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function createWoodTexture(base = '#6b4226', line = '#3d2211', rx = 2, ry = 2) {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, w, 30);
        ctx.fillStyle = line;
        ctx.fillRect(0, y + 30, w, 2);
        // Νερά ξύλου
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y + 12);
        ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y + 20, w, y + 14);
        ctx.stroke();
      }
    }, rx, ry);
  }

  function createStoneTexture(base = '#6d6860', mortar = '#4a4640', rx = 2, ry = 2) {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = mortar;
      ctx.fillRect(0, 0, w, h);
      const rows = 4;
      const cols = 4;
      const rw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (rw / 2);
        for (let c = -1; c <= cols; c++) {
          const shade = ((r * 7 + c * 13) % 24) - 12;
          ctx.fillStyle = shadeColor(base, shade);
          ctx.fillRect(c * rw + offset + 3, r * rh + 3, rw - 6, rh - 6);
        }
      }
    }, rx, ry);
  }

  function createGrassTexture(rx = 4, ry = 4) {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#4f9c4b';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 450; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.fillStyle = Math.random() > 0.5 ? '#66b55b' : '#3c8039';
        ctx.fillRect(x, y, 3, 7);
      }
    }, rx, ry);
  }

  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0x0000ff) + percent));
    return `rgb(${r},${g},${b})`;
  }

  // Δημιουργία ελληνικής 3D πινακίδας / παπύρου με τίτλο & βιβλική αναφορά
  function createGreekSignTexture(title, subtitle, badge, bg = '#2b1d12', border = '#f5c542', textCol = '#fff8e7') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    // Φόντο
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#18100a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    // Πλαίσιο
    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, 988, 348);
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, 956, 316);

    // Badge
    if (badge) {
      ctx.fillStyle = border;
      ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badge.toUpperCase(), 512, 95, 910);
    }

    // Κύριος τίτλος
    ctx.fillStyle = textCol;
    ctx.font = 'bold 60px "Segoe UI", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 512, 195, 910);

    // Βιβλική αναφορά
    if (subtitle) {
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 36px "Segoe UI", Arial, sans-serif';
      ctx.fillText(subtitle, 512, 275, 910);
    }

    // Μικρή προτροπή
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('📖 Κάντε κλικ για να διαβάσετε την ιστορία', 512, 330, 910);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createWaterTexture(rx = 3, ry = 4) {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(0.5, '#0369a1');
      grad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(224,242,254,0.38)' : 'rgba(56,189,248,0.28)';
        ctx.lineWidth = 2 + (i % 3);
        const y = Math.random() * h;
        const x = Math.random() * w;
        const len = 28 + Math.random() * 55;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len * 0.5, y - 6, x + len, y);
        ctx.stroke();
      }
    }, rx, ry);
  }

  function createHayTexture(rx = 2, ry = 2) {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c89b3c';
      ctx.fillRect(0, 0, w, h);
      const colors = ['#e5b94e', '#b5842a', '#f2cf6d', '#9e6f1e'];
      for (let i = 0; i < 420; i++) {
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 2 + (i % 2);
        const x = Math.random() * w;
        const y = Math.random() * h;
        const ang = (Math.random() - 0.5) * 1.4;
        const len = 18 + Math.random() * 28;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
    }, rx, ry);
  }

  function createSailTexture() {
    return makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f8eed6';
      ctx.fillRect(0, 0, w, h);
      // Υφή υφάσματος & οριζόντιες ραφές πανιού
      ctx.fillStyle = 'rgba(139, 98, 56, 0.08)';
      for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
      ctx.strokeStyle = 'rgba(120, 82, 45, 0.28)';
      ctx.lineWidth = 3;
      for (let y = 36; y < h; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Σκούρο περίγραμμα πανιού
      ctx.strokeStyle = 'rgba(110, 74, 38, 0.45)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
    }, 1, 1);
  }

  function createGlowTexture(inner = 'rgba(255,245,190,0.95)', mid = 'rgba(255,140,20,0.45)', outer = 'rgba(255,60,0,0)') {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, inner);
    g.addColorStop(0.4, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }

  function createBannerTexture(line1, line2, bg = '#1e293b', accent = '#f5c542') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.fillStyle = accent;
    ctx.font = 'bold 48px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, 512, 108, 920);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 35px "Segoe UI", Arial, sans-serif';
    ctx.fillText(line2, 512, 182, 920);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  // ---- Κύρια συνάρτηση κατασκευής κόσμου ----
  function build(scene) {
    const interactables = [];
    const doors = {};
    const animatables = {
      torches: [],
      lanterns: [],
      rainSystem: null,
      rainbowGroup: null,
      noahLight: null,
      davidStones: [],
      streamMesh: null,
      galileeWaves: null,
      galileeSail: null,
      galileeStormLight: null,
      galileeSkyMat: null,
      galileeSolved: false,
      floatingSparkles: null,
      gardenPillars: [],
      victoryPetals: null,
      victoryActive: false,
      glowingProps: []
    };

    function registerInteractive(meshOrGroup, meta) {
      meshOrGroup.traverse(obj => {
        if (obj.isMesh) {
          obj.userData.interactive = meta;
          interactables.push(obj);
        }
      });
      if (meta.pulse) {
        animatables.glowingProps.push({ obj: meshOrGroup, baseY: meshOrGroup.position.y, phase: Math.random() * Math.PI * 2 });
      }
    }

    function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    }

    const torchGlowTex = createGlowTexture();
    const torchFlameOuterMat = new THREE.MeshBasicMaterial({
      color: 0xff5500,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const torchFlameMidMat = new THREE.MeshBasicMaterial({
      color: 0xffaa11,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const torchFlameCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff7c2,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    function addTorch(parent, x, y, z, wallDir = 0) {
      const group = new THREE.Group();
      group.position.set(x, y, z);

      // Μεταλλικό στήριγμα τοίχου (πλάκα στον τοίχο + οριζόντιος βραχίονας + δακτύλιος στήριξης)
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x262626, metalness: 0.72, roughness: 0.42 });
      const dir = wallDir !== 0 ? Math.sign(wallDir) : (x < 0 ? -1 : 1);

      // Πλάκα βιδωμένη ακριβώς πάνω στον τοίχο (απόσταση 0.34m)
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.18), ironMat);
      plate.position.set(dir * 0.32, -0.08, 0);
      group.add(plate);

      // Οριζόντιο + διαγώνιο στήριγμα από τον τοίχο προς τη δάδα
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), ironMat);
      arm.position.set(dir * 0.16, 0.02, 0);
      group.add(arm);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), ironMat);
      brace.position.set(dir * 0.17, -0.14, 0);
      brace.rotation.z = dir * 0.62;
      group.add(brace);

      // Μεταλλικός δακτύλιος που αγκαλιάζει το ξύλο της δάδας
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 14), ironMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.02, 0);
      group.add(collar);

      // Ελαφριά φυσική κλίση της δάδας προς το εσωτερικό του χώρου
      const torchStick = new THREE.Group();
      torchStick.rotation.z = dir * 0.14;
      group.add(torchStick);

      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.04, 0.68, 8),
        new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 0.9 })
      );
      torchStick.add(handle);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.075, 0.16, 10), ironMat);
      cup.position.y = 0.34;
      torchStick.add(cup);

      const ember = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff6b00 })
      );
      ember.position.y = 0.41;
      torchStick.add(ember);

      // Πολυεπίπεδη ρεαλιστική φλόγα (εξωτερική κόκκινη-πορτοκαλί, μεσαία χρυσή, εσωτερικός λευκός πυρήνας)
      const outerFlame = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), torchFlameOuterMat);
      outerFlame.scale.set(0.95, 2.2, 0.95);
      outerFlame.position.y = 0.62;
      torchStick.add(outerFlame);

      const midFlame = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), torchFlameMidMat);
      midFlame.scale.set(0.85, 2.0, 0.85);
      midFlame.position.y = 0.58;
      torchStick.add(midFlame);

      const coreFlame = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), torchFlameCoreMat);
      coreFlame.scale.set(0.8, 1.7, 0.8);
      coreFlame.position.y = 0.53;
      torchStick.add(coreFlame);

      // Απαλή φωτεινή άλως γύρω από τη φλόγα
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: torchGlowTex,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.y = 0.66;
      halo.scale.set(1.25, 1.45, 1);
      torchStick.add(halo);

      // 4 μικρές ανοδικές σπίθες φωτιάς
      const sparks = [];
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 5), sparkMat);
        sp.position.set(0, 0.65 + i * 0.16, 0);
        torchStick.add(sp);
        sparks.push({ mesh: sp, offset: i * 0.25 + Math.random() * 0.5 });
      }

      parent.add(group);
      animatables.torches.push({
        outerFlame,
        midFlame,
        coreFlame,
        halo,
        sparks,
        phase: Math.random() * 12
      });
      return group;
    }

    function addCorridor(zStart, zEnd, width, height, wallMat, floorMat, ceilMat, banner1, banner2, bannerBg, bannerAccent) {
      const len = Math.abs(zEnd - zStart);
      const zMid = (zStart + zEnd) / 2;
      const g = new THREE.Group();

      addBox(g, width + 0.04, 0.3, len - 0.02, floorMat, 0, -0.15, zMid);
      addBox(g, width + 0.04, 0.3, len - 0.02, ceilMat, 0, height + 0.15, zMid);
      // Πλαϊνοί τοίχοι διαδρόμου υποχωρημένοι 2cm έξω από το άνοιγμα (μηδέν coplanar faces!) & κομμένοι στις ενώσεις
      const sideLen = Math.max(0.5, len - 0.40);
      addBox(g, 0.4, height - 0.02, sideLen, wallMat, -width / 2 - 0.22, (height - 0.02) / 2, zMid);
      addBox(g, 0.4, height - 0.02, sideLen, wallMat, width / 2 + 0.22, (height - 0.02) / 2, zMid);

      // Αψίδες (διακριτά ύψη & βάθη — μηδέν Z-fighting σε οροφή, τοίχους ή γωνίες!)
      const archMat = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.85 });
      for (let z = zStart - 2.2; z > zEnd + 1.5; z -= 4.4) {
        addBox(g, 0.44, height - 0.38, 0.42, archMat, -width / 2 + 0.20, (height - 0.38) / 2, z);
        addBox(g, 0.44, height - 0.38, 0.42, archMat, width / 2 - 0.20, (height - 0.38) / 2, z);
        addBox(g, width + 0.04, 0.36, 0.48, archMat, 0, height - 0.20, z);
      }

      // Δάδες συμμετρικά στο μέσο ανάμεσα στις κολόνες (ΠΟΤΕ μέσα σε κολόνα!)
      addTorch(g, -width / 2 + 0.34, 2.45, zMid);
      addTorch(g, width / 2 - 0.34, 2.45, zMid);

      // Επιγραφή ΠΑΝΩ από την πόρτα (μπροστά από το πλαίσιο της πόρτας, 100% ορατή & ευανάγνωστη!)
      const bTex = createBannerTexture(banner1, banner2, bannerBg, bannerAccent);
      const bannerW = Math.min(4.2, width - 1.1);
      const bannerH = 1.02;
      const bannerY = 4.22; // Πόρτα τελειώνει στο y=3.53 -> καθαρή απόσταση από πάνω!

      const backMat = new THREE.MeshStandardMaterial({ color: 0x261a10, roughness: 0.85 });
      const frontSignGroup = new THREE.Group();
      frontSignGroup.position.set(0, bannerY, zStart + 0.38);
      addBox(frontSignGroup, bannerW + 0.14, bannerH + 0.12, 0.08, backMat, 0, 0, -0.05);
      const bMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(bannerW, bannerH),
        new THREE.MeshBasicMaterial({ map: bTex })
      );
      frontSignGroup.add(bMesh);
      g.add(frontSignGroup);

      // Δεύτερη επιγραφή στο βάθος του διαδρόμου πριν την είσοδο στο νέο δωμάτιο
      const endSignGroup = new THREE.Group();
      endSignGroup.position.set(0, bannerY, zEnd + 0.95);
      addBox(endSignGroup, bannerW * 0.9 + 0.12, bannerH * 0.9 + 0.1, 0.08, backMat, 0, 0, -0.05);
      const endMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(bannerW * 0.9, bannerH * 0.9),
        new THREE.MeshBasicMaterial({ map: bTex })
      );
      endSignGroup.add(endMesh);
      g.add(endSignGroup);

      scene.add(g);
    }

    function addDoor(doorKey, zPos, width, height, colorHex, label, roomId, startsOpen = false, surroundMat = null, openingWidth = 5.6) {
      const group = new THREE.Group();
      group.position.set(0, 0, zPos);

      // Ενιαία τοιχοποιία & κάσα ΧΩΡΙΣ ΚΑΜΙΑ coplanar επιφάνεια (100% μηδέν Z-fighting / flashing!)
      const wallFillMat = surroundMat || new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.85 });
      const jambW = 0.28;
      const headerH = 0.26;
      const totalH = 4.94; // Σταματά ακριβώς κάτω από τα υπέρθυρα των δωματίων (y >= 4.96)

      // 1. Ξύλινη κάσα (καθαρά ξεχωριστή από την τοιχοποιία — ποτέ coplanar σε x=±width/2 ή y=height!)
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.8 });
      addBox(group, jambW, height, 0.52, frameMat, -width / 2 - jambW / 2, height / 2, 0);
      addBox(group, jambW, height, 0.52, frameMat, width / 2 + jambW / 2, height / 2, 0);
      addBox(group, width + jambW * 2 + 0.04, headerH, 0.56, frameMat, 0, height + headerH / 2, 0);

      // 2. Πλαϊνή τοιχοποιία ΑΥΣΤΗΡΑ ΕΞΩ από την ξύλινη κάσα (x = ±(width/2 + jambW) έως ±openingWidth/2)
      const outerJambX = width / 2 + jambW;
      const sideW = Math.max(0.08, openingWidth / 2 - outerJambX);
      const sideH = height + headerH;
      addBox(group, sideW, sideH, 0.36, wallFillMat, -outerJambX - sideW / 2, sideH / 2, 0);
      addBox(group, sideW, sideH, 0.36, wallFillMat, outerJambX + sideW / 2, sideH / 2, 0);

      // 3. Συμπαγές υπέρθυρο ΑΥΣΤΗΡΑ ΠΑΝΩ από την κάσα (y = height + headerH έως totalH)
      const topH = totalH - sideH;
      addBox(group, openingWidth, topH, 0.36, wallFillMat, 0, sideH + topH / 2, 0);

      const leafMat = new THREE.MeshStandardMaterial({
        map: createWoodTexture(colorHex, '#26150a', 1, 2),
        roughness: 0.72,
        metalness: 0.12
      });

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-width / 2, 0, 0);
      const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(width / 2 - 0.04, height, 0.24), leafMat);
      leftLeaf.position.set(width / 4, height / 2, 0);
      leftPivot.add(leftLeaf);

      const rightPivot = new THREE.Group();
      rightPivot.position.set(width / 2, 0, 0);
      const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(width / 2 - 0.04, height, 0.24), leafMat);
      rightLeaf.position.set(-width / 4, height / 2, 0);
      rightPivot.add(rightLeaf);

      // Χρυσό λουκέτο πάνω στη δεξιά πόρτα
      const lockMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25, emissive: 0x664400 });
      const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.35), lockMat);
      lockBody.position.set(-width / 2 + 0.25, 1.75, 0.16);
      rightPivot.add(lockBody);

      group.add(leftPivot);
      group.add(rightPivot);
      scene.add(group);

      const doorData = {
        key: doorKey,
        z: zPos,
        roomId,
        open: startsOpen,
        progress: startsOpen ? 1 : 0,
        leftPivot,
        rightPivot,
        lockBody
      };
      if (startsOpen) {
        leftPivot.rotation.y = -Math.PI * 0.48;
        rightPivot.rotation.y = Math.PI * 0.48;
        lockBody.visible = false;
      }
      doors[doorKey] = doorData;

      registerInteractive(leftLeaf, { type: 'door', doorKey, roomId, label });
      registerInteractive(rightLeaf, { type: 'door', doorKey, roomId, label });
      registerInteractive(lockBody, { type: 'door', doorKey, roomId, label });

      return doorData;
    }

    function addStoryPlaque(parent, roomId, title, refText, badge, x, y, z, rotY = 0, bg = '#2b1d12', border = '#f5c542', withStand = false) {
      const plaqueGroup = new THREE.Group();
      plaqueGroup.position.set(x, y, z);
      plaqueGroup.rotation.y = rotY;

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.26, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.8 })
      );
      plaqueGroup.add(board);

      const tex = createGreekSignTexture(title, refText, badge, bg, border);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(3.06, 1.14),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      face.position.z = 0.08;
      plaqueGroup.add(face);

      // Όμορφη στήλη-βάση όταν στέκεται ελεύθερη μέσα στον χώρο
      if (withStand) {
        const postMat = new THREE.MeshStandardMaterial({ color: 0x4a321f, roughness: 0.85 });
        const postH = Math.max(0.4, y - 0.63);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, postH, 0.22), postMat);
        post.position.set(0, -0.63 - postH / 2, -0.04);
        plaqueGroup.add(post);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.6), postMat);
        foot.position.set(0, -y + 0.08, -0.04);
        plaqueGroup.add(foot);
      }

      parent.add(plaqueGroup);
      registerInteractive(plaqueGroup, {
        type: 'story',
        roomId,
        label: `📖 Διαβάστε την Ιστορία: ${title} (${refText})`
      });
    }

    // Κοινά υλικά
    const stoneWallMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#6b635a', '#443f39', 3, 2), roughness: 0.9 });
    const stoneFloorMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#5a534b', '#3a3530', 4, 4), roughness: 0.85 });
    const sandstoneMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#c99a62', '#9e7442', 3, 2), roughness: 0.92 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#5c381f', '#361e0e', 3, 2), roughness: 0.85 });
    const warmWoodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#8a5a32', '#523217', 3, 3), roughness: 0.8 });

    // =========================================================================
    // ΔΩΜΑΤΙΟ 0: Η ΑΙΘΟΥΣΑ ΤΟΥ ΑΡΧΑΙΟΥ ΧΑΡΤΗ (z: +8 έως -12)
    // =========================================================================
    {
      const g = new THREE.Group();
      addBox(g, 14.4, 0.3, 20, stoneFloorMat, 0, -0.15, -2);
      addBox(g, 14.4, 0.3, 20, darkWoodMat, 0, 5.55, -2);
      // Πίσω τοίχος (+8)
      addBox(g, 14.4, 5.4, 0.4, stoneWallMat, 0, 2.7, 8);
      // Πλαϊνοί τοίχοι (κομμένοι καθαρά ανάμεσα στον πίσω και μπροστινό τοίχο — μηδέν Z-fighting στις γωνίες!)
      addBox(g, 0.4, 5.4, 19.6, stoneWallMat, -7, 2.7, -2);
      addBox(g, 0.4, 5.4, 19.6, stoneWallMat, 7, 2.7, -2);
      // Μπροστινός τοίχος (-12) με άνοιγμα διαδρόμου 5.5 (ύψος ανοίγματος 5.0, μη επικαλυπτόμενα τμήματα!)
      addBox(g, 4.45, 5.4, 0.4, stoneWallMat, -4.975, 2.7, -12);
      addBox(g, 4.45, 5.4, 0.4, stoneWallMat, 4.975, 2.7, -12);
      addBox(g, 5.50, 0.40, 0.4, stoneWallMat, 0, 5.20, -12);

      // Βιβλιοθήκες αριστερά & δεξιά
      const shelfMat = new THREE.MeshStandardMaterial({ color: 0x4e2d18, roughness: 0.85 });
      const bookColors = [0x991b1b, 0x1d4ed8, 0x047857, 0xb45309, 0x6d28d9];
      [-6.3, 6.3].forEach(sideX => {
        for (let z = -8; z <= 4; z += 4) {
          addBox(g, 0.8, 3.6, 2.6, shelfMat, sideX, 1.8, z);
          for (let row = 0; row < 4; row++) {
            for (let b = 0; b < 5; b++) {
              const bm = new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length] });
              addBox(g, 0.45, 0.45, 0.32, bm, sideX + (sideX < 0 ? 0.25 : -0.25), 0.7 + row * 0.78, z - 0.9 + b * 0.45);
            }
          }
        }
      });

      // Βάθρο με τον Αρχαίο Χάρτη στο κέντρο
      const ped = new THREE.Group();
      ped.position.set(0, 0, -4.5);
      addBox(ped, 1.6, 1.15, 1.6, new THREE.MeshStandardMaterial({ color: 0x7c6f60, roughness: 0.7 }), 0, 0.575, 0);
      const mapScroll = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.08, 1.25),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0x452f00, roughness: 0.5 })
      );
      mapScroll.position.set(0, 1.32, 0);
      mapScroll.rotation.x = 0.25;
      ped.add(mapScroll);
      g.add(ped);

      registerInteractive(ped, {
        type: 'story',
        roomId: 0,
        label: '🗺️ Αρχαίος Χάρτης της Αγίας Γραφής (Κλικ για οδηγίες αποστολής)',
        pulse: false
      });

      addStoryPlaque(
        g, 0,
        'Το Ταξίδι της Γραφής',
        'Παλαιά & Καινή Διαθήκη · 5 Ζωντανοί Κόσμοι',
        'Αφετηρία Αποστολής',
        -4.75, 2.45, -11.65, 0, '#1e293b', '#facc15', false
      );

      // Δάδες στα ανοιχτά τμήματα του πέτρινου τοίχου ΑΝΑΜΕΣΑ & μπροστά από τις βιβλιοθήκες (ΠΟΤΕ κρυμμένες!)
      addTorch(g, -6.46, 2.65, -10.4, -1);
      addTorch(g, 6.46, 2.65, -10.4, 1);
      addTorch(g, -6.46, 2.65, -6.0, -1);
      addTorch(g, 6.46, 2.65, -6.0, 1);
      addTorch(g, -6.46, 2.65, -2.0, -1);
      addTorch(g, 6.46, 2.65, -2.0, 1);
      addTorch(g, -6.46, 2.65, 2.0, -1);
      addTorch(g, 6.46, 2.65, 2.0, 1);

      const roomLight = new THREE.PointLight(0xffe0a3, 1.1, 22);
      roomLight.position.set(0, 4.4, -2);
      g.add(roomLight);

      scene.add(g);
    }

    // ΔΙΑΔΡΟΜΟΣ 1 (z: -12 έως -22) -> Κιβωτός του Νώε
    addCorridor(
      -12, -22, 5.5, 5.0,
      stoneWallMat, stoneFloorMat, darkWoodMat,
      'ΠΑΛΑΙΑ ΔΙΑΘΗΚΗ',
      'Διάδρομος προς την Κιβωτό του Νώε (Γένεση 6–9)',
      '#3b2314', '#fbbf24'
    );
    addDoor('door0', -22, 4.4, 3.25, '#704220', '🚪 Είσοδος στην Κιβωτό του Νώε', 0, true, darkWoodMat, 5.6);

    // =========================================================================
    // ΔΩΜΑΤΙΟ 1: ΜΕΣΑ ΣΤΗΝ ΚΙΒΩΤΟ ΤΟΥ ΝΩΕ (z: -22 έως -40, Γένεση 6–9)
    // =========================================================================
    {
      const g = new THREE.Group();
      // Ξύλινο αμπάρι (δάπεδο, οροφή, πλευρές πλοίου — μηδέν επικάλυψη γωνιών & δοκαριών!)
      addBox(g, 16.4, 0.3, 18, warmWoodMat, 0, -0.15, -31);
      addBox(g, 16.4, 0.35, 18, darkWoodMat, 0, 5.98, -31);

      // Επικλινής δεξιός τοίχος Κιβωτού (κομμένος ανάμεσα στα -22 & -40) + Αριστερός τοίχος με άνοιγμα παραθύρου
      addBox(g, 0.45, 6.0, 17.50, darkWoodMat, 8.2, 2.9, -31, 0, 0, 0.14);
      // Αριστερός τοίχος γύρω από το παράθυρο (καμία κολόνα μπροστά στο παράθυρο & καθαρές γωνίες!)
      addBox(g, 0.45, 5.8, 6.35, darkWoodMat, -8.0, 2.9, -25.42);   // z: -22.25 έως -28.60
      addBox(g, 0.45, 5.8, 7.35, darkWoodMat, -8.0, 2.9, -36.08);   // z: -32.40 έως -39.75
      addBox(g, 0.45, 1.5, 3.8, darkWoodMat, -8.0, 0.75, -30.5);    // κάτω από παράθυρο
      addBox(g, 0.45, 1.3, 3.8, darkWoodMat, -8.0, 5.15, -30.5);    // πάνω από παράθυρο

      // Ξύλινα δοκάρια (νομείς πλοίου) — κάθετοι στύλοι σταματούν ακριβώς κάτω από τα οριζόντια δοκάρια!
      for (let z = -24; z >= -38; z -= 3.5) {
        if (Math.abs(z - (-30.5)) > 1.8) {
          addBox(g, 0.44, 5.26, 0.44, darkWoodMat, -7.56, 2.63, z);
        }
        addBox(g, 0.44, 5.26, 0.44, darkWoodMat, 7.56, 2.63, z, 0, 0, 0.14);
        addBox(g, 15.6, 0.44, 0.48, darkWoodMat, 0, 5.48, z);
      }

      // Εμπρός & πίσω τοίχοι με ανοίγματα ύψους 5.0 (μη επικαλυπτόμενα τμήματα — μηδέν Z-fighting!)
      addBox(g, 5.45, 5.8, 0.45, darkWoodMat, -5.525, 2.9, -22);
      addBox(g, 5.45, 5.8, 0.45, darkWoodMat, 5.525, 2.9, -22);
      addBox(g, 5.60, 0.84, 0.45, darkWoodMat, 0, 5.38, -22);

      addBox(g, 5.45, 5.8, 0.45, darkWoodMat, -5.525, 2.9, -40);
      addBox(g, 5.45, 5.8, 0.45, darkWoodMat, 5.525, 2.9, -40);
      addBox(g, 5.60, 0.84, 0.45, darkWoodMat, 0, 5.38, -40);

      // Κρεμαστά φανάρια που κουνιούνται απαλά
      [-3, 3].forEach(lx => {
        [-27, -34].forEach(lz => {
          const lGroup = new THREE.Group();
          lGroup.position.set(lx, 5.3, lz);
          addBox(lGroup, 0.05, 1.1, 0.05, new THREE.MeshStandardMaterial({ color: 0x222222 }), 0, -0.55, 0);
          const glass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.15, 0.42, 8),
            new THREE.MeshBasicMaterial({ color: 0xffd166 })
          );
          glass.position.y = -1.25;
          lGroup.add(glass);
          g.add(lGroup);
          animatables.lanterns.push({ group: lGroup, phase: lx + lz });
        });
      });

      // Ξύλινα κιβώτια & ζευγάρια ζώων (2 περιστέρια, 2 πρόβατα, 2 λιοντάρια)
      const crateMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#9b6a3a', '#4d3014', 1, 1) });
      addBox(g, 1.6, 1.1, 1.6, crateMat, 5.8, 0.55, -26);
      addBox(g, 1.4, 1.1, 1.4, crateMat, 5.8, 0.55, -35);
      addBox(g, 1.8, 1.0, 2.8, crateMat, -5.8, 0.5, -35.5);

      // 2 Λεπτομερή Λευκά Περιστέρια (με φτερά, ουρά, μάτια, πόδια & κλαδί ελιάς!)
      function makeDove(x, y, z, rotY = -Math.PI / 2) {
        const d = new THREE.Group();
        d.position.set(x, y, z);
        d.rotation.y = rotY;
        const white = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.42 });
        const softGray = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
        const darkEye = new THREE.MeshBasicMaterial({ color: 0x111827 });
        const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
        const footMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
        const twigMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });

        // Πόδια που ακουμπούν στο κιβώτιο
        [-0.06, 0.06].forEach(fz => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6), footMat);
          leg.position.set(0.02, 0.07, fz);
          d.add(leg);
        });

        // Σμιλεμένο σώμα & στήθος
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), white);
        body.scale.set(1.38, 0.88, 0.85);
        body.position.set(0, 0.24, 0);
        d.add(body);

        // Φτερά δεξιά & αριστερά
        [-1, 1].forEach(side => {
          const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), softGray);
          wing.scale.set(1.45, 0.52, 0.28);
          wing.position.set(-0.04, 0.27, side * 0.17);
          wing.rotation.y = side * 0.15;
          wing.rotation.z = 0.18;
          d.add(wing);
        });

        // Βεντάλια ουράς (3 φτερά)
        [-0.14, 0, 0.14].forEach((tz, ti) => {
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.09), softGray);
          tail.position.set(-0.34, 0.24, tz * 0.6);
          tail.rotation.y = (ti - 1) * 0.22;
          tail.rotation.z = 0.18;
          d.add(tail);
        });

        // Λαιμός & κεφάλι
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.15, 10), white);
        neck.position.set(0.21, 0.36, 0);
        neck.rotation.z = -0.25;
        d.add(neck);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 12), white);
        head.position.set(0.26, 0.45, 0);
        d.add(head);

        // Ματάκια
        [-0.085, 0.085].forEach(ez => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), darkEye);
          eye.position.set(0.32, 0.48, ez);
          d.add(eye);
        });

        // Ράμφος
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 8), beakMat);
        beak.position.set(0.41, 0.44, 0);
        beak.rotation.z = -Math.PI / 2 - 0.1;
        d.add(beak);

        // Κλαδάκι ελιάς με 3 φύλλα στο ράμφος!
        const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6), twigMat);
        twig.position.set(0.47, 0.41, 0.06);
        twig.rotation.x = Math.PI / 2 + 0.35;
        d.add(twig);
        [[-0.02, 0.04], [0.06, 0.1], [0.02, 0.16]].forEach(([lx, lz], li) => {
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), leafMat);
          lf.scale.set(1.5, 0.3, 0.7);
          lf.position.set(0.46 + lx, 0.4 + li * 0.01, 0.04 + lz);
          d.add(lf);
        });

        g.add(d);
      }
      makeDove(5.45, 1.1, -25.6, -2.2);
      makeDove(6.15, 1.1, -26.35, -1.7);

      // 2 Λεπτομερή Αφράτα Προβατάκια (πολλαπλές τούφες μαλλιού, αυτιά, μάτια, οπλές, ουρά!)
      function makeSheep(x, y, z, rotY) {
        const s = new THREE.Group();
        s.position.set(x, y, z);
        s.rotation.y = rotY;
        const wool = new THREE.MeshStandardMaterial({ color: 0xfbf9f3, roughness: 0.92 });
        const woolCream = new THREE.MeshStandardMaterial({ color: 0xf1ebd8, roughness: 0.94 });
        const faceMat = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.8 });
        const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6 });
        const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const eyePupil = new THREE.MeshBasicMaterial({ color: 0x111827 });

        // 4 πόδια με σκούρες οπλές
        [-0.3, 0.3].forEach(lx => {
          [-0.2, 0.2].forEach(lz => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.52, 8), faceMat);
            leg.position.set(lx, 0.3, lz);
            s.add(leg);
            const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.1, 8), hoofMat);
            hoof.position.set(lx, 0.05, lz);
            s.add(hoof);
          });
        });

        // Αφράτο σώμα από πολλαπλές τούφες μαλλιού!
        const puffs = [
          [0, 0.72, 0, 0.42, wool],
          [-0.28, 0.74, 0.14, 0.3, woolCream],
          [-0.28, 0.74, -0.14, 0.3, wool],
          [0.24, 0.76, 0.14, 0.31, wool],
          [0.24, 0.76, -0.14, 0.31, woolCream],
          [0, 0.88, 0, 0.32, wool],
          [-0.1, 0.66, 0.24, 0.26, woolCream],
          [-0.1, 0.66, -0.24, 0.26, wool]
        ];
        puffs.forEach(([px, py, pz, pr, pm]) => {
          const pf = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 10), pm);
          pf.position.set(px, py, pz);
          s.add(pf);
        });

        // Αφράτη ουρίτσα
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), wool);
        tail.position.set(-0.56, 0.74, 0);
        s.add(tail);

        // Κεφάλι + μουσούδα + φουντίτσα μαλλιού στο μέτωπο
        const headGroup = new THREE.Group();
        headGroup.position.set(0.56, 0.86, 0);
        headGroup.rotation.z = -0.18;

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), faceMat);
        skull.scale.set(1.25, 0.92, 0.88);
        headGroup.add(skull);

        const topWool = new THREE.Mesh(new THREE.SphereGeometry(0.15, 9, 9), wool);
        topWool.position.set(-0.04, 0.16, 0);
        headGroup.add(topWool);

        // Πεσμένα αυτιά
        [-1, 1].forEach(side => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), faceMat);
          ear.scale.set(0.7, 0.45, 1.35);
          ear.position.set(-0.06, 0.03, side * 0.22);
          ear.rotation.x = side * 0.55;
          headGroup.add(ear);
        });

        // Εκφραστικά μάτια
        [-0.12, 0.12].forEach(ez => {
          const ew = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeWhite);
          ew.position.set(0.14, 0.05, ez);
          headGroup.add(ew);
          const ep = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyePupil);
          ep.position.set(0.175, 0.05, ez);
          headGroup.add(ep);
        });

        s.add(headGroup);
        g.add(s);
      }
      makeSheep(5.0, 0, -30.2, Math.PI * 0.88);
      makeSheep(5.45, 0, -32.1, Math.PI * 1.08);

      // Σανός! Χρυσά δεμάτια σανού δεμένα με σχοινί + σκόρπιος σανός γύρω από τα πρόβατα
      const hayMat = new THREE.MeshStandardMaterial({ map: createHayTexture(2, 1), roughness: 0.95 });
      const twineMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });
      function makeHayBale(x, y, z, rotY = 0) {
        const hb = new THREE.Group();
        hb.position.set(x, y, z);
        hb.rotation.y = rotY;
        addBox(hb, 1.35, 0.68, 0.85, hayMat, 0, 0.34, 0);
        // 2 σχοινιά δεσίματος
        [-0.36, 0.36].forEach(tx => {
          addBox(hb, 0.05, 0.71, 0.88, twineMat, tx, 0.34, 0);
        });
        g.add(hb);
      }
      makeHayBale(6.2, 0, -33.4, 0.15);
      makeHayBale(6.35, 0.68, -33.55, -0.1);
      makeHayBale(5.95, 0, -28.4, -0.25);
      makeHayBale(-5.8, 0, -26.2, 0.3);
      makeHayBale(-5.5, 0, -27.3, -0.12);
      makeHayBale(-5.7, 0.68, -26.75, 0.18);

      // Σκόρπιος χρυσός σανός στο ξύλινο πάτωμα δίπλα στα ζώα
      const looseHayMat = new THREE.MeshStandardMaterial({ map: createHayTexture(3, 3), roughness: 0.96 });
      [[5.0, -30.9, 2.3], [-5.4, -27.0, 2.0], [5.4, -28.2, 1.5]].forEach(([hx, hz, hr]) => {
        const mound = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.7, hr, 0.14, 12), looseHayMat);
        mound.position.set(hx, 0.07, hz);
        g.add(mound);
      });

      // Πραγματικό Ξύλινο Παράθυρο Κιβωτού (χωρίς κολόνα!) με εξωτερικό χώρο για τη Βροχή & το Ουράνιο Τόξο
      const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x3d2410, roughness: 0.72 });
      addBox(g, 0.55, 0.24, 4.1, winFrameMat, -8.0, 1.5, -30.5);
      addBox(g, 0.55, 0.24, 4.1, winFrameMat, -8.0, 4.5, -30.5);
      addBox(g, 0.55, 3.2, 0.24, winFrameMat, -8.0, 3.0, -28.6);
      addBox(g, 0.55, 3.2, 0.24, winFrameMat, -8.0, 3.0, -32.4);

      // Εξωτερικός ουρανός & θάλασσα κατακλυσμού ΕΞΩ από το παράθυρο (x = -8.5 έως -14.2)
      const outsideSkyMat = new THREE.MeshBasicMaterial({ color: 0x1e3a5f, side: THREE.DoubleSide });
      const windowSky = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.5), outsideSkyMat);
      windowSky.position.set(-14.0, 3.3, -30.5);
      windowSky.rotation.y = Math.PI / 2;
      g.add(windowSky);
      // Πλαϊνά, οροφή και βάση του εξωτερικού διοράματος ώστε να φαίνεται αληθινός ουρανός από κάθε γωνία
      const outsideCeiling = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 11), outsideSkyMat);
      outsideCeiling.position.set(-11.1, 6.8, -30.5);
      outsideCeiling.rotation.x = Math.PI / 2;
      g.add(outsideCeiling);
      const outsideLeft = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 7.5), outsideSkyMat);
      outsideLeft.position.set(-11.1, 3.3, -25.2);
      g.add(outsideLeft);
      const outsideRight = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 7.5), outsideSkyMat);
      outsideRight.position.set(-11.1, 3.3, -35.8);
      outsideRight.rotation.y = Math.PI;
      g.add(outsideRight);
      const outsideWater = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 11),
        new THREE.MeshBasicMaterial({ color: 0x1e40af })
      );
      outsideWater.position.set(-11.1, 0.1, -30.5);
      outsideWater.rotation.x = -Math.PI / 2;
      g.add(outsideWater);
      animatables.noahWindowSky = windowSky;

      // Πραγματικές γραμμές βροχής ΕΞΩ από το παράθυρο (x: -9.0 έως -12.6)!
      const rainCount = 120;
      const rainPositions = new Float32Array(rainCount * 6); // 2 vertices ανά σταγόνα (LineSegments)
      for (let i = 0; i < rainCount; i++) {
        const rx = -9.0 - Math.random() * 3.6;
        const ry = 0.5 + Math.random() * 5.8;
        const rz = -26.5 - Math.random() * 8.0;
        rainPositions[i * 6] = rx;
        rainPositions[i * 6 + 1] = ry;
        rainPositions[i * 6 + 2] = rz;
        rainPositions[i * 6 + 3] = rx;
        rainPositions[i * 6 + 4] = ry - 0.42;
        rainPositions[i * 6 + 5] = rz - 0.08;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainLines = new THREE.LineSegments(
        rainGeo,
        new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
      );
      g.add(rainLines);
      animatables.rainSystem = rainLines;

      // Μεγάλο, φωτεινό 3D Ουράνιο Τόξο ΕΞΩ στον ουρανό (x = -12.8 — εμφανίζεται μόλις λυθεί το δωμάτιο!)
      const rainbowGroup = new THREE.Group();
      rainbowGroup.position.set(-12.8, 1.35, -30.5);
      rainbowGroup.rotation.y = Math.PI / 2;
      const rbColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0x8b5cf6];
      rbColors.forEach((col, i) => {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(3.2 - i * 0.22, 0.1, 10, 36, Math.PI),
          new THREE.MeshBasicMaterial({ color: col })
        );
        rainbowGroup.add(arc);
      });
      rainbowGroup.visible = false;
      g.add(rainbowGroup);
      animatables.rainbowGroup = rainbowGroup;

      // Φωτεινό Σεντούκι-Γρίφος του Νώε στο κέντρο
      const noahChest = new THREE.Group();
      noahChest.position.set(0, 0, -34.5);
      addBox(noahChest, 1.7, 1.0, 1.1, new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }), 0, 0.5, 0);
      addBox(noahChest, 1.75, 0.16, 1.15, new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.3 }), 0, 1.02, 0);
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.9, 12),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0x664400 })
      );
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(0, 1.32, 0);
      noahChest.add(scroll);
      g.add(noahChest);

      registerInteractive(noahChest, {
        type: 'puzzle',
        roomId: 1,
        label: '🔒 Γρίφος Κιβωτού του Νώε (Κλικ για να λύσετε το λουκέτο!)',
        pulse: true
      });

      // Ελληνική Πινακίδα Ιστορίας (ελεύθερη ξύλινη βάση, πλήρως ορατή στην είσοδο!)
      addStoryPlaque(
        g, 1,
        'Η Κιβωτός του Νώε',
        'Παλαιά Διαθήκη · Γένεση, κεφ. 6–9',
        'Δωμάτιο 1 · 1η Σφραγίδα',
        4.35, 2.2, -26.8, -0.32, '#3b210e', '#38bdf8', true
      );

      const arkLight = new THREE.PointLight(0xffd08a, 0.95, 24);
      arkLight.position.set(0, 4.5, -31);
      g.add(arkLight);
      animatables.noahLight = arkLight;

      scene.add(g);
    }

    // Κλειδωμένη Πόρτα Εξόδου Κιβωτού -> Διάδρομος 2
    addDoor('door1', -40, 4.4, 3.25, '#663c1a', '🔒 Πύλη προς την Κοιλάδα του Δαβίδ (Λύστε πρώτα τον γρίφο της Κιβωτού!)', 1, false, darkWoodMat, 5.6);

    // ΔΙΑΔΡΟΜΟΣ 2 (z: -40 έως -50) -> Κοιλάδα του Δαβίδ
    addCorridor(
      -40, -50, 5.5, 5.0,
      sandstoneMat, sandstoneMat, sandstoneMat,
      'ΠΑΛΑΙΑ ΔΙΑΘΗΚΗ',
      'Προς την Κοιλάδα του Δαβίδ (Α’ Βασιλειών 17)',
      '#78350f', '#fde047'
    );

    // =========================================================================
    // ΔΩΜΑΤΙΟ 2: Η ΚΟΙΛΑΔΑ ΤΟΥ ΔΑΒΙΔ (z: -50 έως -68, Α’ Βασιλειών 17)
    // =========================================================================
    {
      const g = new THREE.Group();
      // Ανοιχτός ηλιόλουστος ουρανός + βραχώδεις πλαγιές (ισορροπημένη αντίθεση εδάφους χωρίς κάψιμο)
      const sandFloor = new THREE.MeshStandardMaterial({ map: createStoneTexture('#b58b55', '#7c5a30', 5, 5), roughness: 0.96 });
      addBox(g, 18, 0.3, 18, sandFloor, 0, -0.15, -59);

      // Ηλιόλουστος γαλάζιος θόλος ουρανού πάνω από την κοιλάδα (χωρίς επικάλυψη με τους τοίχους!)
      const skyMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
      addBox(g, 19.6, 0.3, 19, skyMat, 0, 7.76, -59);

      // Βραχώδεις πλαγιές κοιλάδας αριστερά & δεξιά (καθαρές γωνίες χωρίς επικάλυψη!)
      addBox(g, 0.8, 7.6, 17.36, sandstoneMat, -9.2, 3.8, -59);
      addBox(g, 0.8, 7.6, 17.36, sandstoneMat, 9.2, 3.8, -59);
      addBox(g, 6.84, 7.6, 0.6, sandstoneMat, -6.18, 3.8, -50);
      addBox(g, 6.84, 7.6, 0.6, sandstoneMat, 6.18, 3.8, -50);
      addBox(g, 5.50, 2.64, 0.6, sandstoneMat, 0, 6.28, -50);

      addBox(g, 6.64, 7.6, 0.6, sandstoneMat, -6.28, 3.8, -68);
      addBox(g, 6.64, 7.6, 0.6, sandstoneMat, 6.28, 3.8, -68);
      addBox(g, 5.90, 2.64, 0.6, sandstoneMat, 0, 6.28, -68);

      // Διακοσμητικοί βράχοι
      const rockMat = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.95 });
      [[-7.2, -54], [-7.5, -63], [7.2, -55], [7.4, -64]].forEach(([rx, rz]) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), rockMat);
        rock.position.set(rx, 0.85, rz);
        rock.scale.set(1.2, 0.8, 1.0);
        g.add(rock);
      });

      // Σκηνές του στρατοπέδου στα δεξιά
      const tentMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
      const tentStripe = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
      [[-6.2, -58.5], [6.4, -59.5]].forEach(([tx, tz]) => {
        const tent = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.8, 4), tentMat);
        tent.position.set(tx, 1.4, tz);
        tent.rotation.y = Math.PI / 4;
        g.add(tent);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.9, 4), tentStripe);
        cap.position.set(tx, 2.4, tz);
        cap.rotation.y = Math.PI / 4;
        g.add(cap);
      });

      // Λαμπερό 3D Ρυάκι που διασχίζει την κοιλάδα!
      const streamGeo = new THREE.PlaneGeometry(16, 2.6, 20, 6);
      const streamMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0c4a6e,
        roughness: 0.2,
        metalness: 0.35
      });
      const stream = new THREE.Mesh(streamGeo, streamMat);
      stream.rotation.x = -Math.PI / 2;
      stream.position.set(0, 0.04, -58.5);
      g.add(stream);
      animatables.streamMesh = stream;

      // 5 Φωτεινοί Λείοι Λίθοι μέσα στο ρυάκι (μπορούν να τους κάνουν κλικ για να τους μαζέψουν!)
      const stoneCoords = [
        [-4.2, -58.2],
        [-2.0, -59.0],
        [0.1, -58.0],
        [2.2, -58.9],
        [4.1, -58.1]
      ];
      stoneCoords.forEach(([sx, sz], idx) => {
        const st = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 10),
          new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xb45309,
            roughness: 0.25,
            metalness: 0.3
          })
        );
        st.scale.set(1.3, 0.65, 1.0);
        st.position.set(sx, 0.22, sz);
        g.add(st);
        animatables.davidStones.push({ mesh: st, collected: false, idx });
        registerInteractive(st, {
          type: 'david_stone',
          stoneIdx: idx,
          roomId: 2,
          label: `🪨 Λείος Λίθος #${idx + 1} από το ρυάκι του Δαβίδ (Κλικ για συλλογή!)`
        });
      });

      // Χάλκινη Ασπίδα & Σφεντόνα (Γρίφος Δωματίου 2)
      const shieldStand = new THREE.Group();
      shieldStand.position.set(0, 0, -64.2);
      addBox(shieldStand, 0.5, 1.8, 0.5, darkWoodMat, 0, 0.9, 0);
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.28, emissive: 0x451a03 })
      );
      shield.rotation.x = Math.PI / 2;
      shield.position.set(0, 1.9, 0.22);
      shieldStand.add(shield);

      const starBadge = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      starBadge.position.set(0, 1.9, 0.38);
      shieldStand.add(starBadge);
      g.add(shieldStand);

      registerInteractive(shieldStand, {
        type: 'puzzle',
        roomId: 2,
        label: '🛡️ Χάλκινη Ασπίδα του Δαβίδ (Κλικ για τις 3 ερωτήσεις & τον κωδικό!)',
        pulse: true
      });

      // Πινακίδα Ιστορίας (ελεύθερη πέτρινη βάση, πλήρως ορατή στην είσοδο της κοιλάδας!)
      addStoryPlaque(
        g, 2,
        'Η Κοιλάδα του Δαβίδ',
        'Παλαιά Διαθήκη · Α’ Βασιλειών, κεφ. 17',
        'Δωμάτιο 2 · 2η Σφραγίδα',
        -4.5, 2.2, -53.8, 0.34, '#5c2d0c', '#fbbf24', true
      );

      const valleySun = new THREE.PointLight(0xfff4d6, 0.58, 28);
      valleySun.position.set(0, 6.2, -59);
      g.add(valleySun);

      scene.add(g);
    }

    addDoor('door2', -68, 4.4, 3.25, '#92400e', '🔒 Χάλκινη Πύλη προς την Καινή Διαθήκη (Λύστε τον γρίφο του Δαβίδ!)', 2, false, sandstoneMat, 5.9);

    // ΔΙΑΔΡΟΜΟΣ 3 (z: -68 έως -78) — Η ΑΨΙΔΑ ΜΕΤΑΒΑΣΗΣ ΣΤΗΝ ΚΑΙΝΗ ΔΙΑΘΗΚΗ
    addCorridor(
      -68, -78, 6.0, 5.0,
      new THREE.MeshStandardMaterial({ map: createStoneTexture('#475569', '#334155', 3, 2), roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: createStoneTexture('#64748b', '#475569', 3, 3), roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 }),
      '✦ ΚΑΙΝΗ ΔΙΑΘΗΚΗ ✦',
      'Αψίδα Μετάβασης · Η Ζωή και τα Θαύματα του Ιησού',
      '#1e3a8a', '#fde047'
    );

    // =========================================================================
    // ΔΩΜΑΤΙΟ 3: ΤΟ ΠΛΟΙΟ ΣΤΗ ΛΙΜΝΗ ΤΗΣ ΓΑΛΙΛΑΙΑΣ (z: -78 έως -96, Μάρκος 4)
    // =========================================================================
    {
      const g = new THREE.Group();
      // Κατάστρωμα ψαροκάικου (πλάτος 11, μήκος 18) + θάλασσα γύρω γύρω!
      addBox(g, 10.6, 0.35, 18, warmWoodMat, 0, -0.17, -87);
      // Ξύλινα κάγκελα αριστερά & δεξιά του πλοίου
      addBox(g, 0.3, 1.15, 18, darkWoodMat, -5.2, 0.58, -87);
      addBox(g, 0.3, 1.15, 18, darkWoodMat, 5.2, 0.58, -87);
      for (let z = -80; z >= -94; z -= 3.5) {
        addBox(g, 0.25, 1.45, 0.25, darkWoodMat, -5.2, 0.72, z);
        addBox(g, 0.25, 1.45, 0.25, darkWoodMat, 5.2, 0.72, z);
      }

      // Είσοδος & Έξοδος πλοίου (μη επικαλυπτόμενες γωνίες — μηδέν Z-fighting!)
      addBox(g, 2.58, 4.96, 0.45, darkWoodMat, -4.29, 2.48, -78);
      addBox(g, 2.58, 4.96, 0.45, darkWoodMat, 4.29, 2.48, -78);
      addBox(g, 11.16, 0.52, 0.45, darkWoodMat, 0, 5.22, -78);

      addBox(g, 2.86, 4.96, 0.45, darkWoodMat, -4.15, 2.48, -96);
      addBox(g, 2.86, 4.96, 0.45, darkWoodMat, 4.15, 2.48, -96);
      addBox(g, 11.16, 0.52, 0.45, darkWoodMat, 0, 5.22, -96);

      // 1. Ταραγμένη Θάλασσα ΑΠΟΚΛΕΙΣΤΙΚΑ ΕΞΩ από την αριστερή & δεξιά πλευρά της βάρκας (ΠΟΤΕ δεν τρυπάει το ξύλινο δάπεδο!)
      const seaTex = createWaterTexture(2, 4);
      const seaMat = new THREE.MeshStandardMaterial({
        map: seaTex,
        color: 0x1d4ed8,
        emissive: 0x0b1f44,
        roughness: 0.22,
        metalness: 0.32
      });
      const leftSea = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 18.2, 10, 18), seaMat);
      leftSea.rotation.x = -Math.PI / 2;
      leftSea.position.set(-9.6, -0.35, -87);
      g.add(leftSea);

      const rightSea = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 18.2, 10, 18), seaMat);
      rightSea.rotation.x = -Math.PI / 2;
      rightSea.position.set(9.6, -0.35, -87);
      g.add(rightSea);
      animatables.galileeWaves = [leftSea, rightSea];
      animatables.galileeSeaMat = seaMat;
      animatables.galileeSeaTex = seaTex;

      // 2. Δυναμικό Νερό Καταστρώματος που γέρνει & κυλάει ρεαλιστικά από τη μία πλευρά της βάρκας στην άλλη!
      const deckWaterTex = createWaterTexture(3, 5);
      const deckWaterMat = new THREE.MeshStandardMaterial({
        map: deckWaterTex,
        color: 0x38bdf8,
        emissive: 0x0c4a6e,
        transparent: true,
        opacity: 0.46,
        roughness: 0.14,
        metalness: 0.25,
        depthWrite: false
      });
      const deckWaterGeo = new THREE.PlaneGeometry(10.0, 17.2, 16, 12);
      const deckWater = new THREE.Mesh(deckWaterGeo, deckWaterMat);
      deckWater.rotation.x = -Math.PI / 2;
      deckWater.position.set(0, 0.04, -87);
      g.add(deckWater);
      animatables.galileeDeckWater = deckWater;
      animatables.galileeDeckWaterTex = deckWaterTex;

      // 3. Απαλή Βροχή στην Τρικυμία (σταματά αμέσως μόλις γαληνέψει η θάλασσα!)
      const gRainCount = 190;
      const gRainPos = new Float32Array(gRainCount * 6);
      for (let i = 0; i < gRainCount; i++) {
        const rx = (Math.random() - 0.5) * 22;
        const ry = 0.6 + Math.random() * 9.5;
        const rz = -79 - Math.random() * 16;
        gRainPos[i * 6] = rx;
        gRainPos[i * 6 + 1] = ry;
        gRainPos[i * 6 + 2] = rz;
        gRainPos[i * 6 + 3] = rx + 0.14;
        gRainPos[i * 6 + 4] = ry - 0.52;
        gRainPos[i * 6 + 5] = rz;
      }
      const gRainGeo = new THREE.BufferGeometry();
      gRainGeo.setAttribute('position', new THREE.BufferAttribute(gRainPos, 3));
      const galileeRain = new THREE.LineSegments(
        gRainGeo,
        new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45 })
      );
      g.add(galileeRain);
      animatables.galileeRain = galileeRain;

      // 4. Μαλακές, φιλικές για παιδιά μακρινές αστραπές στον ορίζοντα (όχι τρομακτικές!)
      function makeSoftBolt(x, z) {
        const pts = [
          new THREE.Vector3(x, 10.2, z),
          new THREE.Vector3(x + (x < 0 ? 0.6 : -0.6), 8.5, z + 0.5),
          new THREE.Vector3(x + (x < 0 ? 0.1 : -0.1), 7.2, z - 0.3),
          new THREE.Vector3(x + (x < 0 ? 0.85 : -0.85), 5.4, z + 0.4),
          new THREE.Vector3(x + (x < 0 ? 0.3 : -0.3), 3.6, z)
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0 });
        const line = new THREE.Line(geo, mat);
        g.add(line);
        return { line, mat };
      }
      animatables.galileeBolts = [
        makeSoftBolt(-11.8, -85.5),
        makeSoftBolt(11.8, -89.5)
      ];
      animatables.nextLightningAt = 3.5;
      animatables.lightningFade = 0;
      animatables.activeBoltIdx = 0;

      // Ανοιχτός Ουρανός Γαλιλαίας (ΧΩΡΙΣ να καλύπτει τις δύο πόρτες εισόδου/εξόδου!)
      const galSkyMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
      // Οροφή ουρανού
      addBox(g, 28, 0.2, 18.4, galSkyMat, 0, 10.6, -87);
      // Πλαϊνοί ορίζοντες αριστερά & δεξιά πάνω από τη θάλασσα
      addBox(g, 0.2, 11.4, 18.4, galSkyMat, -13.8, 5.0, -87);
      addBox(g, 0.2, 11.4, 18.4, galSkyMat, 13.8, 5.0, -87);
      // Μπροστινά & πίσω τμήματα ουρανού ΜΟΝΟ έξω από τις πύλες (|x| >= 5.6) & ψηλά πάνω από τις πόρτες (y >= 5.5)!
      [-78, -96].forEach(zWall => {
        addBox(g, 8.2, 11.4, 0.2, galSkyMat, -9.75, 5.0, zWall);
        addBox(g, 8.2, 11.4, 0.2, galSkyMat, 9.75, 5.0, zWall);
        addBox(g, 11.3, 5.1, 0.2, galSkyMat, 0, 8.05, zWall);
      });
      animatables.galileeSkyMat = galSkyMat;

      // Ψηλό Κατάρτι & Ρεαλιστικό Υφασμάτινο Πανί με Σχοινιά και Κυματισμό στον Άνεμο
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 7.2, 10), darkWoodMat);
      mast.position.set(-2.8, 3.6, -86.5);
      g.add(mast);

      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.6, 8), darkWoodMat);
      yard.rotation.x = Math.PI / 2;
      yard.position.set(-2.5, 5.8, -86.5);
      g.add(yard);

      // Σχοινιά πρόσδεσης πανιού
      const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.9 });
      [-2.35, 2.35].forEach(rz => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.9, 6), ropeMat);
        rope.position.set(-3.4, 3.4, -86.5 + rz);
        rope.rotation.z = -0.34;
        g.add(rope);
      });

      const sailGeo = new THREE.PlaneGeometry(4.8, 3.85, 14, 12);
      const sail = new THREE.Mesh(
        sailGeo,
        new THREE.MeshStandardMaterial({
          map: createSailTexture(),
          side: THREE.DoubleSide,
          roughness: 0.82
        })
      );
      sail.rotation.y = Math.PI / 2;
      sail.position.set(-2.42, 3.9, -86.5);
      g.add(sail);
      animatables.galileeSail = sail;

      // Καλάθι με 5 Άρτους & 2 Ψάρια (όμορφη λεπτομέρεια της Γαλιλαίας!)
      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.48, 0.6, 12),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 })
      );
      basket.position.set(3.8, 0.3, -84.5);
      g.add(basket);
      for (let i = 0; i < 5; i++) {
        const loaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 })
        );
        loaf.scale.set(1.3, 0.7, 0.9);
        loaf.position.set(3.6 + (i % 3) * 0.22, 0.68 + Math.floor(i / 3) * 0.14, -84.6 + (i % 2) * 0.22);
        g.add(loaf);
      }

      // Τιμόνι / Φανάρι Πλοίου (Διαδραστικός Γρίφος Δωματίου 3)
      const helmGroup = new THREE.Group();
      helmGroup.position.set(0, 0, -91.8);
      addBox(helmGroup, 0.55, 1.45, 0.55, darkWoodMat, 0, 0.72, 0);
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.08, 10, 20),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, emissive: 0x3b1f00 })
      );
      wheel.position.set(0, 1.65, 0.35);
      helmGroup.add(wheel);
      for (let k = 0; k < 4; k++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75, 6), warmWoodMat);
        spoke.position.set(0, 1.65, 0.35);
        spoke.rotation.z = (k * Math.PI) / 4;
        helmGroup.add(spoke);
      }
      g.add(helmGroup);

      registerInteractive(helmGroup, {
        type: 'puzzle',
        roomId: 3,
        label: '⚓ Τιμόνι του Πλοίου (Κλικ για να βάλετε στη σειρά το Θαύμα της Τρικυμίας!)',
        pulse: true
      });

      // Πινακίδα Ιστορίας (πάνω στο κατάστρωμα, πλήρως ορατή στην επιβίβαση!)
      addStoryPlaque(
        g, 3,
        'Η Τρικυμία στη Γαλιλαία',
        'Καινή Διαθήκη · Κατά Μάρκον 4:35–41',
        'Δωμάτιο 3 · 3η Σφραγίδα',
        3.05, 2.15, -81.8, -0.34, '#0f172a', '#60a5fa', true
      );

      const stormLight = new THREE.PointLight(0x93c5fd, 1.25, 28);
      stormLight.position.set(0, 5.5, -87);
      g.add(stormLight);
      animatables.galileeStormLight = stormLight;

      scene.add(g);
    }

    addDoor('door3', -96, 4.4, 3.25, '#1e3a8a', '🔒 Αποβάθρα προς την Ιεριχώ (Γαληνέψτε πρώτα την τρικυμία!)', 3, false, darkWoodMat, 5.4);

    // ΔΙΑΔΡΟΜΟΣ 4 (z: -96 έως -106) -> Ο Δρόμος προς την Ιεριχώ
    addCorridor(
      -96, -106, 5.5, 5.0,
      sandstoneMat, stoneFloorMat, sandstoneMat,
      'ΚΑΙΝΗ ΔΙΑΘΗΚΗ',
      'Προς τον Δρόμο της Ιεριχούς (Ο Καλός Σαμαρείτης)',
      '#7c2d12', '#fde047'
    );

    // =========================================================================
    // ΔΩΜΑΤΙΟ 4: Ο ΔΡΟΜΟΣ ΠΡΟΣ ΤΗΝ ΙΕΡΙΧΩ — ΚΑΛΟΣ ΣΑΜΑΡΕΙΤΗΣ (z: -106 έως -124)
    // =========================================================================
    {
      const g = new THREE.Group();
      const roadFloor = new THREE.MeshStandardMaterial({ map: createStoneTexture('#b08757', '#785732', 5, 5), roughness: 0.96 });
      addBox(g, 18, 0.3, 18, roadFloor, 0, -0.15, -115);

      // Ζεστός ανοιχτός μεσογειακός ουρανός (οροφή + 4 ενιαίες πλευρές ουρανού από y=6.2 έως y=7.65 — μηδέν κενό!)
      const jerichoSkyMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });
      addBox(g, 19.6, 0.3, 19.0, jerichoSkyMat, 0, 7.78, -115);
      addBox(g, 0.25, 1.46, 17.7, jerichoSkyMat, -9.2, 6.93, -115);
      addBox(g, 0.25, 1.46, 17.7, jerichoSkyMat, 9.2, 6.93, -115);
      addBox(g, 18.8, 1.46, 0.25, jerichoSkyMat, 0, 6.93, -106);
      addBox(g, 18.8, 1.46, 0.25, jerichoSkyMat, 0, 6.93, -124);

      // Πέτρινοι μαντρότοιχοι (καθαρές γωνίες χωρίς καμία επικάλυψη!)
      addBox(g, 0.7, 6.2, 17.36, sandstoneMat, -9.2, 3.1, -115);
      addBox(g, 0.7, 6.2, 17.36, sandstoneMat, 9.2, 3.1, -115);
      addBox(g, 6.80, 6.2, 0.6, sandstoneMat, -6.16, 3.1, -106);
      addBox(g, 6.80, 6.2, 0.6, sandstoneMat, 6.16, 3.1, -106);
      addBox(g, 5.50, 1.24, 0.6, sandstoneMat, 0, 5.58, -106);

      addBox(g, 6.60, 6.2, 0.6, sandstoneMat, -6.26, 3.1, -124);
      addBox(g, 6.60, 6.2, 0.6, sandstoneMat, 6.26, 3.1, -124);
      addBox(g, 5.90, 1.24, 0.6, sandstoneMat, 0, 5.58, -124);

      // 3D Ελαιόδεντρα κατά μήκος του δρόμου (με φυσικά κλαδιά & καθαρή απόσταση από την ταμπέλα!)
      function makeOliveTree(x, z) {
        const t = new THREE.Group();
        t.position.set(x, 0, z);
        const bark = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.4, 8), bark);
        trunk.position.y = 1.2;
        t.add(trunk);
        const leaf1 = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
        const leaf2 = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 });
        [[0, 2.85, 0, 1.25, leaf1], [-0.75, 2.5, 0.35, 0.9, leaf2], [0.7, 2.55, -0.25, 0.92, leaf2], [0.1, 3.35, 0.15, 0.85, leaf2]].forEach(([lx, ly, lz, r, lm]) => {
          const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), lm);
          foliage.scale.set(1.1, 0.85, 1.05);
          foliage.position.set(lx, ly, lz);
          t.add(foliage);
        });
        g.add(t);
      }
      makeOliveTree(-7.4, -114.2);
      makeOliveTree(-6.8, -120.2);
      makeOliveTree(6.8, -110.2);

      // Πήλινοι Αμφορείς
      const clayMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 });
      [[-4.4, -113], [-4.8, -113.8], [4.5, -118.5]].forEach(([ax, az]) => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.95, 10), clayMat);
        jar.position.set(ax, 0.48, az);
        g.add(jar);
      });

      // Το Πανδοχείο του Καλού Σαμαρείτη (Δεξιά) με ελληνική επιγραφή «ΠΑΝΔΟΧΕΙΟ»
      const inn = new THREE.Group();
      inn.position.set(6.2, 0, -116.5);
      addBox(inn, 4.2, 3.8, 6.2, new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }), 0, 1.9, 0);
      addBox(inn, 4.6, 0.45, 6.6, new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 }), 0, 4.0, 0);
      // Φωτεινά παράθυρα πανδοχείου
      [-1.5, 1.5].forEach(wz => {
        addBox(inn, 0.12, 0.95, 0.95, new THREE.MeshBasicMaterial({ color: 0xfde047 }), -2.12, 2.2, wz);
      });
      const innDoor = addBox(inn, 0.14, 2.2, 1.3, darkWoodMat, -2.12, 1.1, 0);

      // Ξύλινη πινακίδα «ΠΑΝΔΟΧΕΙΟ» πάνω από την πόρτα του πανδοχείου
      const innSignTex = createBannerTexture('🏠 ΠΑΝΔΟΧΕΙΟ', 'Φιλοξενία & Φροντίδα Ταξιδιωτών', '#451a03', '#fde047');
      const innSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.72),
        new THREE.MeshBasicMaterial({ map: innSignTex })
      );
      innSign.position.set(-2.16, 3.15, 0);
      innSign.rotation.y = -Math.PI / 2;
      inn.add(innSign);
      g.add(inn);

      // 1. Ξύλινη Οδοδείκτης «ΙΕΡΟΥΣΑΛΗΜ ← / → ΙΕΡΙΧΩ» στην είσοδο του δρόμου!
      const signpost = new THREE.Group();
      signpost.position.set(4.1, 0, -109.2);
      addBox(signpost, 0.18, 2.8, 0.18, darkWoodMat, 0, 1.4, 0);
      const spTex1 = createBannerTexture('← ΙΕΡΟΥΣΑΛΗΜ', 'Αφετηρία ταξιδιού', '#5c3415', '#fde68a');
      const spBoard1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.52, 0.09), darkWoodMat);
      spBoard1.position.set(-0.25, 2.45, 0);
      spBoard1.rotation.y = -0.25;
      const spFace1 = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.46), new THREE.MeshBasicMaterial({ map: spTex1 }));
      spFace1.position.z = 0.052;
      spBoard1.add(spFace1);
      signpost.add(spBoard1);

      const spTex2 = createBannerTexture('ΙΕΡΙΧΩ →', 'Δρόμος της Παραβολής', '#7c2d12', '#fde047');
      const spBoard2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.52, 0.09), darkWoodMat);
      spBoard2.position.set(0.25, 1.85, 0);
      spBoard2.rotation.y = -0.25;
      const spFace2 = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.46), new THREE.MeshBasicMaterial({ map: spTex2 }));
      spFace2.position.z = 0.052;
      spBoard2.add(spFace2);
      signpost.add(spBoard2);
      g.add(signpost);
      registerInteractive(signpost, {
        type: 'info',
        roomId: 4,
        label: '🪧 Ο δρόμος από την Ιερουσαλήμ προς την Ιεριχώ (Κλικ)',
        infoText: '🪧 Εδώ ξεκινά η παραβολή: ένας ταξιδιώτης κατέβαινε από την Ιερουσαλήμ προς την Ιεριχώ!'
      });

      // 2. Το Γαϊδουράκι του Καλού Σαμαρείτη (με μακριά αυτιά, σαμάρι & δισάκια!)
      const donkey = new THREE.Group();
      donkey.position.set(2.85, 0, -114.2);
      donkey.rotation.y = -2.35;
      const dCoat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
      const dBelly = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 });
      const dHoof = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });
      const dBlanket = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 });
      const dBag = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });

      // 4 πόδια με οπλές
      [-0.42, 0.42].forEach(lx => {
        [-0.2, 0.2].forEach(lz => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.85, 8), dCoat);
          leg.position.set(lx, 0.45, lz);
          donkey.add(leg);
          const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8), dHoof);
          hf.position.set(lx, 0.05, lz);
          donkey.add(hf);
        });
      });
      // Κορμός + σαμάρι & δισάκια
      const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), dCoat);
      dBody.scale.set(1.65, 0.92, 0.88);
      dBody.position.set(0, 1.05, 0);
      donkey.add(dBody);
      addBox(donkey, 0.75, 0.16, 0.82, dBlanket, 0, 1.38, 0);
      addBox(donkey, 0.45, 0.42, 0.18, dBag, -0.05, 1.15, 0.46);
      addBox(donkey, 0.45, 0.42, 0.18, dBag, -0.05, 1.15, -0.46);

      // Λαιμός, χαίτη, κεφάλι & χαρακτηριστικά μακριά αυτιά
      const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.68, 8), dCoat);
      dNeck.position.set(0.62, 1.36, 0);
      dNeck.rotation.z = -0.48;
      donkey.add(dNeck);
      const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.28), dCoat);
      dHead.position.set(0.95, 1.56, 0);
      dHead.rotation.z = -0.25;
      donkey.add(dHead);
      const dMuzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), dBelly);
      dMuzzle.position.set(1.18, 1.48, 0);
      donkey.add(dMuzzle);
      [-0.1, 0.1].forEach(ez => {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.42, 6), dCoat);
        ear.position.set(0.78, 1.88, ez);
        ear.rotation.set(ez * 2.2, 0, 0.2);
        donkey.add(ear);
      });
      const dTail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.55, 6), dHoof);
      dTail.position.set(-0.74, 0.88, 0);
      dTail.rotation.z = 0.35;
      donkey.add(dTail);
      g.add(donkey);
      registerInteractive(donkey, {
        type: 'info',
        roomId: 4,
        label: '🐴 Το Γαϊδουράκι του Καλού Σαμαρείτη (Κλικ)',
        infoText: '🐴 Ο Καλός Σαμαρείτης ανέβασε τον τραυματισμένο ταξιδιώτη στο δικό του ζώο και τον έφερε με ασφάλεια στο πανδοχείο!'
      });

      // 3. Σταθμός Φροντίδας: Λάδι, Κρασί, Λευκοί Επίδεσμοι & Ραβδί Ταξιδιώτη (Αριστερά στον δρόμο)
      const careSpot = new THREE.Group();
      careSpot.position.set(-3.7, 0, -115.6);
      const flatRock = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.55, 10), sandstoneMat);
      flatRock.position.y = 0.275;
      careSpot.add(flatRock);
      // Λαήνι ελαιολάδου (χρυσό-κεχριμπαρί)
      const oilFlask = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.4, roughness: 0.25, emissive: 0x3f2a00 })
      );
      oilFlask.scale.set(0.9, 1.2, 0.9);
      oilFlask.position.set(-0.32, 0.78, 0.15);
      careSpot.add(oilFlask);
      const oilNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.22, 8), oilFlask.material);
      oilNeck.position.set(-0.32, 1.05, 0.15);
      careSpot.add(oilNeck);
      // Κανάτι κρασιού (βαθύ κεραμιδί)
      const wineJug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.2, 0.48, 10),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 })
      );
      wineJug.position.set(0.25, 0.79, -0.15);
      careSpot.add(wineJug);
      // Ρολά λευκών επιδέσμων!
      const bandageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0x1e293b });
      [[0.18, 0.65, 0.34, 0], [-0.08, 0.65, 0.42, 0.5], [0.05, 0.8, 0.36, 1.1]].forEach(([bx, by, bz, br]) => {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), bandageMat);
        roll.position.set(bx, by, bz);
        roll.rotation.set(Math.PI / 2, 0, br);
        careSpot.add(roll);
      });
      // Ξύλινο ραβδί ταξιδιώτη ακουμπισμένο στον βράχο
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.0, 8), darkWoodMat);
      staff.position.set(-0.85, 0.9, -0.35);
      staff.rotation.z = -0.32;
      careSpot.add(staff);
      g.add(careSpot);
      registerInteractive(careSpot, {
        type: 'info',
        roomId: 4,
        label: '🩹 Λάδι, Κρασί & Λευκοί Επίδεσμοι Φροντίδας (Κλικ)',
        infoText: '🩹 Ο Καλός Σαμαρείτης έπλυνε τις πληγές του τραυματία με κρασί, τις άλειψε με λάδι και τις έδεσε με καθαρούς επιδέσμους!'
      });

      // 4. Τραπεζάκι έξω από το Πανδοχείο με τα 2 Ασημένια Δηνάρια!
      const coinTable = new THREE.Group();
      coinTable.position.set(3.45, 0, -118.4);
      addBox(coinTable, 0.95, 0.85, 0.75, darkWoodMat, 0, 0.425, 0);
      const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18, emissive: 0x475569 });
      [-0.18, 0.18].forEach(cx => {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), silverMat);
        coin.position.set(cx, 0.88, 0);
        coinTable.add(coin);
      });
      g.add(coinTable);
      registerInteractive(coinTable, {
        type: 'info',
        roomId: 4,
        label: '🪙 Τα 2 Ασημένια Δηνάρια στον Πανδοχέα (Κλικ)',
        infoText: '🪙 Ο Καλός Σαμαρείτης έδωσε 2 δηνάρια στον πανδοχέα και είπε: «Φρόντισέ τον, κι ό,τι ξοδέψεις παραπάνω θα στο πληρώσω όταν γυρίσω!»'
      });

      // Πάπυρος Κώδικα Συμβόλων μπροστά στο Πανδοχείο (Γρίφος Δωματίου 4)
      const cipherStand = new THREE.Group();
      cipherStand.position.set(0, 0, -119.5);
      addBox(cipherStand, 1.3, 1.1, 1.1, sandstoneMat, 0, 0.55, 0);
      const tablet = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.95, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0x6b2c00, roughness: 0.45 })
      );
      tablet.position.set(0, 1.55, 0);
      tablet.rotation.x = -0.25;
      cipherStand.add(tablet);
      const heartGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      heartGem.position.set(0, 2.25, 0);
      cipherStand.add(heartGem);
      g.add(cipherStand);

      registerInteractive(cipherStand, {
        type: 'puzzle',
        roomId: 4,
        label: '💛 Κώδικας του Καλού Σαμαρείτη (Κλικ για να αποκρυπτογραφήσετε τη λέξη-κλειδί!)',
        pulse: true
      });
      registerInteractive(innDoor, {
        type: 'puzzle',
        roomId: 4,
        label: '🏠 Το Πανδοχείο του Καλού Σαμαρείτη (Κλικ για τον γρίφο!)'
      });

      // Πινακίδα Ιστορίας (ελεύθερη βάση στην είσοδο του δρόμου, τελείως καθαρή από τα ελαιόδεντρα!)
      addStoryPlaque(
        g, 4,
        'Ο Καλός Σαμαρείτης',
        'Καινή Διαθήκη · Κατά Λουκάν 10:25–37',
        'Δωμάτιο 4 · 4η Σφραγίδα',
        -4.35, 2.2, -109.2, 0.30, '#5c1f0e', '#fbbf24', true
      );

      const sunLight = new THREE.PointLight(0xfff1cc, 0.58, 26);
      sunLight.position.set(0, 6.2, -115);
      g.add(sunLight);

      scene.add(g);
    }

    addDoor('door4', -124, 4.4, 3.25, '#b45309', '🔒 Πύλη προς τον Φωτεινό Κήπο της Ανάστασης (Λύστε πρώτα τον κώδικα της Ιεριχούς!)', 4, false, sandstoneMat, 5.9);

    // ΔΙΑΔΡΟΜΟΣ 5 (z: -124 έως -132) -> Φωτεινό Μονοπάτι Κήπου Ανάστασης
    addCorridor(
      -124, -132, 6.0, 5.0,
      new THREE.MeshStandardMaterial({ map: createStoneTexture('#e7e5e4', '#d6d3d1', 3, 2), roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ map: createStoneTexture('#f5f5f4', '#d6d3d1', 3, 3), roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 }),
      '☀ ΤΕΛΙΚΟΣ ΣΤΑΘΜΟΣ ☀',
      'Ο Φωτεινός Κήπος της Ανάστασης (Κατά Ιωάννην 20)',
      '#713f12', '#fef08a'
    );

    // =========================================================================
    // ΔΩΜΑΤΙΟ 5: Ο ΦΩΤΕΙΝΟΣ ΚΗΠΟΣ ΤΗΣ ΑΝΑΣΤΑΣΗΣ (z: -132 έως -152)
    // =========================================================================
    {
      const g = new THREE.Group();
      const grassMat = new THREE.MeshStandardMaterial({ map: createGrassTexture(5, 5), roughness: 0.9 });
      addBox(g, 20, 0.3, 20, grassMat, 0, -0.15, -142);

      // Πέτρινο λευκό μονοπάτι μέχρι τον Κεντρικό Βωμό
      addBox(g, 3.4, 0.08, 13, new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.7 }), 0, 0.02, -138.5);

      // Φωτεινός ανοιχτός πρωινός ουρανός (οροφή + 4 ενιαίες πλευρές ουρανού από y=5.2 έως y=8.25 — μηδέν κενό!)
      const morningSky = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
      addBox(g, 21.2, 0.3, 21.2, morningSky, 0, 8.38, -142);
      addBox(g, 0.25, 3.06, 19.7, morningSky, -10, 6.73, -142);
      addBox(g, 0.25, 3.06, 19.7, morningSky, 10, 6.73, -142);
      addBox(g, 20.4, 3.06, 0.25, morningSky, 0, 6.73, -132);
      addBox(g, 20.4, 3.06, 0.25, morningSky, 0, 6.73, -152);

      // Ζεστοί πέτρινοι τοίχοι κήπου με καθαρή υφή πέτρας (χωρίς κάψιμο από το φως!)
      const marbleMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#cfc7b8', '#968c7c', 4, 2), roughness: 0.86 });
      addBox(g, 0.6, 5.2, 19.36, marbleMat, -10, 2.6, -142);
      addBox(g, 0.6, 5.2, 19.36, marbleMat, 10, 2.6, -142);
      addBox(g, 20.6, 5.2, 0.6, marbleMat, 0, 2.6, -152);
      addBox(g, 7.28, 5.2, 0.6, marbleMat, -6.66, 2.6, -132);
      addBox(g, 7.28, 5.2, 0.6, marbleMat, 6.66, 2.6, -132);
      addBox(g, 6.02, 0.24, 0.6, marbleMat, 0, 5.08, -132);

      // Ρεαλιστικά 3D Λουλούδια με πέταλα, φύλλα & στήμονες + Ανθισμένα Δέντρα & Θάμνοι
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
      const centerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x553300, roughness: 0.5 });
      const petalPalette = [
        { color: 0xffffff, emissive: 0x222222 }, // Λευκά Κρίνα Ανάστασης
        { color: 0xfef08a, emissive: 0x332200 }, // Χρυσές Μαργαρίτες
        { color: 0xf9a8d4, emissive: 0x33081a }, // Ροζ Τριαντάφυλλα
        { color: 0xc4b5fd, emissive: 0x1e1038 }  // Λεβάντα
      ].map(c => new THREE.MeshStandardMaterial({ color: c.color, emissive: c.emissive, roughness: 0.45 }));

      function makeRealisticFlower(x, z, styleIdx, scale = 1.0) {
        const fl = new THREE.Group();
        fl.position.set(x, 0, z);
        fl.scale.setScalar(scale);

        // Ελαφρώς λυγισμένος μίσχος
        const stemH = 0.58 + (styleIdx % 3) * 0.1;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, stemH, 6), stemMat);
        stem.position.y = stemH / 2;
        stem.rotation.z = 0.06;
        fl.add(stem);

        // 2 πράσινα φύλλα
        [-1, 1].forEach(side => {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), leafMat);
          leaf.scale.set(1.6, 0.25, 0.7);
          leaf.position.set(side * 0.14, stemH * 0.42, 0);
          leaf.rotation.z = side * 0.45;
          fl.add(leaf);
        });

        // Κεφάλι λουλουδιού (κίτρινο κέντρο + 7 σμιλεμένα πέταλα σε κύκλο)
        const head = new THREE.Group();
        head.position.set(0.03, stemH + 0.02, 0);
        head.rotation.x = 0.22;

        const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), centerMat);
        core.scale.set(1, 0.65, 1);
        head.add(core);

        const pMat = petalPalette[styleIdx % petalPalette.length];
        const petalCount = 7;
        for (let p = 0; p < petalCount; p++) {
          const ang = (p / petalCount) * Math.PI * 2;
          const petalPivot = new THREE.Group();
          petalPivot.rotation.y = ang;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), pMat);
          petal.scale.set(0.7, 0.22, 1.55);
          petal.position.set(0, 0.015, 0.15);
          petal.rotation.x = -0.22;
          petalPivot.add(petal);
          head.add(petalPivot);
        }

        fl.add(head);
        g.add(fl);
      }

      // Οργανωμένα παρτέρια με 56 ρεαλιστικά λουλούδια κατά μήκος του κήπου & γύρω από τον Βωμό
      for (let i = 0; i < 56; i++) {
        const fx = (Math.random() - 0.5) * 17.2;
        const fz = -133.5 - Math.random() * 16.2;
        if (Math.abs(fx) < 2.15 && fz > -145.5) continue;
        if (Math.hypot(fx, fz + 142.5) < 3.4) continue;
        makeRealisticFlower(fx, fz, i, 0.85 + Math.random() * 0.45);
      }

      // Φυσικά καταπράσινα δέντρα με κορμό, κλαδιά & πλούσιο πράσινο φύλλωμα στις γωνίες του κήπου
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
      const greenDeep = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.86 });
      const greenMid = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.84 });
      const greenBright = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
      [[-7.8, -136], [7.8, -136], [-7.8, -148], [7.8, -148]].forEach(([tx, tz]) => {
        const tree = new THREE.Group();
        tree.position.set(tx, 0, tz);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.8, 8), trunkMat);
        tr.position.y = 1.4;
        tree.add(tr);
        // 3 ξύλινα κλαδιά που ανοίγουν προς τα πάνω
        [[0.42, 0.38], [-0.45, -0.3], [0.25, -0.45]].forEach(([rz, rx]) => {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 1.35, 6), trunkMat);
          br.position.set(-rz * 0.7, 2.45, rx * 0.7);
          br.rotation.set(rx, 0, rz);
          tree.add(br);
        });
        // Πολυεπίπεδο, ομοιόμορφα πράσινο φύλλωμα σε φυσικές αποχρώσεις του πράσινου
        [
          [0, 3.25, 0, 1.35, 0.92, greenDeep],
          [-0.85, 2.9, 0.45, 0.98, 0.88, greenMid],
          [0.85, 2.95, -0.4, 1.02, 0.88, greenMid],
          [0.3, 3.0, 0.75, 0.9, 0.86, greenBright],
          [-0.35, 3.1, -0.75, 0.92, 0.86, greenDeep],
          [0.05, 3.95, 0.05, 0.98, 0.82, greenBright]
        ].forEach(([bx, by, bz, br, sy, bm]) => {
          const b = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bm);
          b.scale.set(1.08, sy, 1.05);
          b.position.set(bx, by, bz);
          tree.add(b);
        });
        g.add(tree);
      });

      // Ειρηνική Πέτρινη Αψίδα Κήπου με την Κυλισμένη Στρογγυλή Πέτρα (βάθος κήπου z=-150)
      const archStone = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.75 });
      const tombArch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.55, 12, 24, Math.PI), archStone);
      tombArch.position.set(0, 1.5, -150.2);
      g.add(tombArch);
      addBox(g, 1.1, 1.6, 1.1, archStone, -2.3, 0.8, -150.2);
      addBox(g, 1.1, 1.6, 1.1, archStone, 2.3, 0.8, -150.2);

      // Λαμπερό φως μέσα από την αψίδα
      const innerGlow = new THREE.Mesh(
        new THREE.CircleGeometry(2.05, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      innerGlow.position.set(0, 1.85, -150.5);
      g.add(innerGlow);

      // Η Κυλισμένη Πέτρα στο πλάι!
      const rolledStone = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.55, 0.55, 20),
        new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
      );
      rolledStone.rotation.x = Math.PI / 2;
      rolledStone.rotation.z = 0.25;
      rolledStone.position.set(3.8, 1.55, -149.4);
      g.add(rolledStone);

      // ΚΕΝΤΡΙΚΟΣ ΦΩΤΕΙΝΟΣ ΒΩΜΟΣ ΤΩΝ 4 ΣΦΡΑΓΙΔΩΝ (Τελικός Γρίφος!)
      const altar = new THREE.Group();
      altar.position.set(0, 0, -142.5);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.8, 0.7, 24),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4, metalness: 0.2 })
      );
      base.position.y = 0.35;
      altar.add(base);

      const centerPed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.1, 1.25, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.25, emissive: 0x452b00 })
      );
      centerPed.position.y = 1.2;
      altar.add(centerPed);

      const crownOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 1),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      crownOrb.position.y = 2.35;
      altar.add(crownOrb);

      // 4 Μικροί Στύλοι Σφραγίδων γύρω από τον Βωμό (ανάβουν μόλις κερδίσουν!)
      const sealCols = [0x38bdf8, 0xf59e0b, 0x6366f1, 0xef4444];
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const px = Math.cos(ang) * 1.9;
        const pz = Math.sin(ang) * 1.9;
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 1.45, 10),
          marbleMat
        );
        col.position.set(px, 1.1, pz);
        altar.add(col);

        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 12, 12),
          new THREE.MeshStandardMaterial({ color: sealCols[i], emissive: 0x111111, roughness: 0.25 })
        );
        gem.position.set(px, 2.0, pz);
        altar.add(gem);
        animatables.gardenPillars.push({ gem, color: sealCols[i] });
      }

      const altarLight = new THREE.PointLight(0xfef08a, 0.85, 11);
      altarLight.position.set(0, 3.2, 0);
      altar.add(altarLight);
      g.add(altar);

      registerInteractive(altar, {
        type: 'puzzle',
        roomId: 5,
        label: '✨ Βωμός των 4 Σφραγίδων (Κλικ για να ενώσετε την Παλαιά & Καινή Διαθήκη!)',
        pulse: false
      });

      // Στρογγυλές απαλές υφές για φωτεινά σωματίδια (όχι τετράγωνα!)
      const roundGoldTex = createGlowTexture('rgba(255,252,210,1)', 'rgba(253,224,71,0.75)', 'rgba(253,224,71,0)');
      const roundVictoryTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(250,204,21,0.85)', 'rgba(250,204,21,0)');

      // Αιωρούμενες Στρογγυλές Χρυσές Σπίθες Φωτός στον Κήπο
      const spGeo = new THREE.BufferGeometry();
      const spCount = 120;
      const spPos = new Float32Array(spCount * 3);
      for (let i = 0; i < spCount; i++) {
        spPos[i * 3] = (Math.random() - 0.5) * 16;
        spPos[i * 3 + 1] = 0.5 + Math.random() * 6;
        spPos[i * 3 + 2] = -134 - Math.random() * 16;
      }
      spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
      const sparkles = new THREE.Points(
        spGeo,
        new THREE.PointsMaterial({
          map: roundGoldTex,
          color: 0xfef08a,
          size: 0.32,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      g.add(sparkles);
      animatables.floatingSparkles = sparkles;

      // Στρογγυλά Χρυσά Πέταλα Νίκης (κρυμμένα μέχρι τη νίκη)
      const petGeo = new THREE.BufferGeometry();
      const petCount = 180;
      const petPos = new Float32Array(petCount * 3);
      for (let i = 0; i < petCount; i++) {
        petPos[i * 3] = (Math.random() - 0.5) * 15;
        petPos[i * 3 + 1] = 2 + Math.random() * 6;
        petPos[i * 3 + 2] = -136 - Math.random() * 12;
      }
      petGeo.setAttribute('position', new THREE.BufferAttribute(petPos, 3));
      const petals = new THREE.Points(
        petGeo,
        new THREE.PointsMaterial({
          map: roundVictoryTex,
          color: 0xfacc15,
          size: 0.42,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      petals.visible = false;
      g.add(petals);
      animatables.victoryPetals = petals;

      // Πινακίδα Ιστορίας (ελεύθερη μαρμάρινη βάση στην είσοδο του Κήπου, πλήρως ορατή!)
      addStoryPlaque(
        g, 5,
        'Ο Κήπος της Ανάστασης',
        'Καινή Διαθήκη · Κατά Ματθαίον 28 & Ιωάννην 20',
        'Δωμάτιο 5 · Τελικός Σταθμός',
        -4.55, 2.2, -135.8, 0.34, '#422006', '#fef08a', true
      );

      const gardenSun = new THREE.PointLight(0xfffbeb, 0.6, 30);
      gardenSun.position.set(0, 6.8, -142);
      g.add(gardenSun);

      scene.add(g);
    }

    // ---- Συναρτήσεις αλλαγής κατάστασης δωματίων (όταν λύνονται) ----
    function unlockDoor(doorKey) {
      const d = doors[doorKey];
      if (!d || d.open) return;
      d.open = true;
      d.lockBody.visible = false;
    }

    function solveRoomVisuals(roomId) {
      if (roomId === 1) {
        // Νώε: σταματά η βροχή, εμφανίζεται το ουράνιο τόξο, ζεστό φως!
        if (animatables.rainSystem) animatables.rainSystem.visible = false;
        if (animatables.rainbowGroup) animatables.rainbowGroup.visible = true;
        if (animatables.noahWindowSky) animatables.noahWindowSky.material.color.setHex(0x38bdf8);
        if (animatables.noahLight) animatables.noahLight.intensity = 1.65;
        unlockDoor('door1');
      } else if (roomId === 2) {
        unlockDoor('door2');
      } else if (roomId === 3) {
        // Γαλιλαία: η τρικυμία γαληνεύει, το νερό φεύγει από το κατάστρωμα και βγαίνει φως!
        animatables.galileeSolved = true;
        if (animatables.galileeSkyMat) animatables.galileeSkyMat.color.setHex(0x38bdf8);
        if (animatables.galileeSeaMat) {
          animatables.galileeSeaMat.color.setHex(0x0ea5e9);
          animatables.galileeSeaMat.emissive.setHex(0x0369a1);
        }
        if (animatables.galileeDeckWater) {
          animatables.galileeDeckWater.visible = false;
        }
        if (animatables.galileeRain) {
          animatables.galileeRain.visible = false;
        }
        if (animatables.galileeBolts) {
          animatables.galileeBolts.forEach(b => { b.mat.opacity = 0; b.line.visible = false; });
        }
        if (animatables.galileeStormLight) {
          animatables.galileeStormLight.color.setHex(0xfff4cc);
          animatables.galileeStormLight.intensity = 1.75;
        }
        unlockDoor('door3');
      } else if (roomId === 4) {
        unlockDoor('door4');
      } else if (roomId === 5) {
        animatables.victoryActive = true;
        animatables.gardenPillars.forEach(p => {
          p.gem.material.emissive.setHex(p.color);
          p.gem.scale.set(1.35, 1.35, 1.35);
        });
        if (animatables.victoryPetals) animatables.victoryPetals.visible = true;
      }
    }

    // ---- Περιορισμοί ορίων κίνησης (όρια διαδρόμων, δωματίων & κλειστών πορτών) ----
    function clampPlayerPosition(pos) {
      // Όρια σε Z
      let minZ = -150.2;
      const maxZ = 6.5;

      // Κλειστές πόρτες μπλοκάρουν την πρόοδο
      const doorOrder = ['door1', 'door2', 'door3', 'door4'];
      for (const dk of doorOrder) {
        const d = doors[dk];
        if (d && !d.open) {
          minZ = Math.max(minZ, d.z + 1.15);
        }
      }
      pos.z = Math.max(minZ, Math.min(maxZ, pos.z));

      // Πλάτος X ανάλογα με το Z (δωμάτιο ή διάδρομος)
      let halfW = 2.0;
      const z = pos.z;
      if (z > -11.4) halfW = 5.4;                // Είσοδος
      else if (z > -22.6) halfW = 2.05;          // Διάδρομος 1
      else if (z > -39.4) halfW = 6.2;           // Κιβωτός
      else if (z > -50.6) halfW = 2.05;          // Διάδρομος 2
      else if (z > -67.4) halfW = 7.2;           // Δαβίδ
      else if (z > -78.6) halfW = 2.25;          // Αψίδα Καινής
      else if (z > -95.4) halfW = 4.3;           // Πλοίο Γαλιλαίας
      else if (z > -106.6) halfW = 2.05;         // Διάδρομος 4
      else if (z > -123.4) halfW = 6.8;          // Ιεριχώ
      else if (z > -132.6) halfW = 2.25;         // Μονοπάτι Κήπου
      else halfW = 8.4;                          // Κήπος Ανάστασης

      pos.x = Math.max(-halfW, Math.min(halfW, pos.x));
    }

    // ---- Per-frame Animation Loop ----
    function update(dt, elapsed) {
      // Πόρτες που ανοίγουν απαλά
      Object.values(doors).forEach(d => {
        if (d.open && d.progress < 1) {
          d.progress = Math.min(1, d.progress + dt * 0.9);
          const ease = 1 - Math.pow(1 - d.progress, 3);
          d.leftPivot.rotation.y = -Math.PI * 0.48 * ease;
          d.rightPivot.rotation.y = Math.PI * 0.48 * ease;
        }
      });

      // Ρεαλιστικές πολυεπίπεδες φλόγες δάδων + ανοδικές σπίθες
      animatables.torches.forEach(t => {
        const f1 = Math.sin(elapsed * 11 + t.phase) * 0.14 + Math.cos(elapsed * 17 + t.phase * 1.3) * 0.08;
        const swayX = Math.sin(elapsed * 7.5 + t.phase) * 0.035;
        const swayZ = Math.cos(elapsed * 6.2 + t.phase) * 0.03;

        t.outerFlame.scale.set(0.95 + f1 * 0.35, 2.2 + f1 * 1.15, 0.95 + f1 * 0.35);
        t.outerFlame.position.x = swayX;
        t.outerFlame.position.z = swayZ;

        t.midFlame.scale.set(0.85 - f1 * 0.25, 2.0 + f1 * 0.9, 0.85 - f1 * 0.25);
        t.midFlame.position.x = swayX * 0.7;

        t.coreFlame.scale.set(0.8, 1.65 + f1 * 0.55, 0.8);

        const haloSize = 1.22 + f1 * 0.45;
        t.halo.scale.set(haloSize, haloSize * 1.15, 1);

        t.sparks.forEach(sp => {
          const cycle = (elapsed * 0.9 + sp.offset) % 1;
          sp.mesh.position.y = 0.58 + cycle * 0.78;
          sp.mesh.position.x = Math.sin(elapsed * 6 + sp.offset * 10) * 0.12 * cycle;
          sp.mesh.position.z = Math.cos(elapsed * 5 + sp.offset * 8) * 0.1 * cycle;
          const sc = Math.max(0.01, 1 - cycle);
          sp.mesh.scale.setScalar(sc);
        });
      });

      // Φανάρια Κιβωτού που κουνιούνται απαλά
      animatables.lanterns.forEach(l => {
        l.group.rotation.z = Math.sin(elapsed * 1.4 + l.phase) * 0.08;
      });

      // Γραμμές βροχής ΕΞΩ από το παράθυρο της Κιβωτού
      if (animatables.rainSystem && animatables.rainSystem.visible) {
        const arr = animatables.rainSystem.geometry.attributes.position.array;
        const dropSpeed = dt * 8.5;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= dropSpeed;
          arr[i + 4] -= dropSpeed;
          if (arr[i + 1] < 0.4) {
            const topY = 6.2 + Math.random() * 0.6;
            arr[i + 1] = topY;
            arr[i + 4] = topY - 0.42;
          }
        }
        animatables.rainSystem.geometry.attributes.position.needsUpdate = true;
      }

      // 1. Κύματα ΕΞΩ από την αριστερή & δεξιά πλευρά του πλοίου
      if (animatables.galileeWaves && animatables.galileeWaves.length) {
        const amp = animatables.galileeSolved ? 0.07 : 0.62;
        const speed = animatables.galileeSolved ? 1.0 : 3.4;
        if (animatables.galileeSeaTex) {
          animatables.galileeSeaTex.offset.y = (elapsed * (animatables.galileeSolved ? 0.06 : 0.25)) % 1;
        }
        animatables.galileeWaves.forEach((seaMesh, sIdx) => {
          const pos = seaMesh.geometry.attributes.position;
          const phase = sIdx * 1.4;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            pos.setZ(i, Math.sin(x * 0.55 + elapsed * speed + phase) * amp + Math.cos(y * 0.45 + elapsed * speed * 0.85) * amp * 0.55);
          }
          pos.needsUpdate = true;
        });
      }

      // 2. Δυναμικό Νερό Καταστρώματος: κυλάει αριστερά-δεξιά από τη μία πλευρά της βάρκας στην άλλη!
      if (animatables.galileeDeckWater && animatables.galileeDeckWater.visible) {
        const slosh = Math.sin(elapsed * 1.35); // -1 (αριστερή πλευρά) έως +1 (δεξιά πλευρά)
        const pos = animatables.galileeDeckWater.geometry.attributes.position;
        if (animatables.galileeDeckWaterTex) {
          animatables.galileeDeckWaterTex.offset.x = slosh * 0.22;
          animatables.galileeDeckWaterTex.offset.y = (elapsed * 0.14) % 1;
        }
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i); // -5 .. +5
          const y = pos.getY(i);
          const normX = x / 5.0; // -1 αριστερά, +1 δεξιά
          // Γέρνει ομαλά ώστε το νερό να μαζεύεται πρώτα στη μία πλευρά και μετά να κυλάει στην άλλη
          const tiltHeight = normX * slosh * 0.14 + 0.05;
          const microRipple = Math.sin(y * 0.9 + elapsed * 3.8 + x * 0.7) * 0.018;
          pos.setZ(i, Math.max(-0.08, tiltHeight + microRipple));
        }
        pos.needsUpdate = true;
      }

      // 3. Απαλή βροχή & μαλακές μακρινές αστραπές στην Τρικυμία της Γαλιλαίας
      if (animatables.galileeRain && animatables.galileeRain.visible) {
        const arr = animatables.galileeRain.geometry.attributes.position.array;
        const speedY = dt * 9.5;
        const driftX = dt * 1.6;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i] += driftX;
          arr[i + 3] += driftX;
          arr[i + 1] -= speedY;
          arr[i + 4] -= speedY;
          if (arr[i + 1] < 0.25) {
            const rx = (Math.random() - 0.5) * 22;
            const topY = 9.4 + Math.random() * 1.1;
            arr[i] = rx;
            arr[i + 1] = topY;
            arr[i + 3] = rx + 0.14;
            arr[i + 4] = topY - 0.52;
          }
        }
        animatables.galileeRain.geometry.attributes.position.needsUpdate = true;
      }

      if (!animatables.galileeSolved && animatables.galileeBolts) {
        if (elapsed >= animatables.nextLightningAt) {
          animatables.lightningFade = 1.0;
          animatables.activeBoltIdx = (animatables.activeBoltIdx + 1) % animatables.galileeBolts.length;
          animatables.nextLightningAt = elapsed + 5.2 + Math.random() * 3.8;
        }
        if (animatables.lightningFade > 0) {
          animatables.lightningFade = Math.max(0, animatables.lightningFade - dt * 3.2);
          const glow = Math.sin(animatables.lightningFade * Math.PI); // απαλό fade-in & fade-out, χωρίς απότομο φλας
          animatables.galileeBolts.forEach((b, idx) => {
            b.mat.opacity = idx === animatables.activeBoltIdx ? glow * 0.85 : 0;
          });
          if (animatables.galileeStormLight) {
            animatables.galileeStormLight.intensity = 1.25 + glow * 0.75;
          }
          if (animatables.galileeSkyMat) {
            const c = new THREE.Color(0x1e293b).lerp(new THREE.Color(0x3b5984), glow * 0.55);
            animatables.galileeSkyMat.color.copy(c);
          }
        }
      }

      // Ρεαλιστικός κυματισμός & φούσκωμα υφασμάτινου πανιού στον άνεμο (vertex cloth animation!)
      if (animatables.galileeSail) {
        const pos = animatables.galileeSail.geometry.attributes.position;
        const storm = !animatables.galileeSolved;
        const billow = storm ? 0.85 : 0.25;
        const rippleAmp = storm ? 0.22 : 0.05;
        const windSpeed = storm ? 5.8 : 1.9;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i); // -2.4 .. +2.4
          const y = pos.getY(i); // -1.925 .. +1.925 (top pinned at +1.925)
          const vFromTop = Math.max(0, (1.925 - y) / 3.85); // 0 στην κορυφή, 1 στο κάτω άκρο
          const horizCurve = Math.cos((x / 2.4) * Math.PI * 0.5);
          const belly = Math.sin(vFromTop * Math.PI) * horizCurve * billow;
          const wave = Math.sin(x * 1.9 - elapsed * windSpeed + y * 1.1) * rippleAmp * vFromTop;
          const flutter = Math.cos(elapsed * (windSpeed * 1.6) + x * 3.0) * (storm ? 0.1 : 0.02) * vFromTop * vFromTop;
          pos.setZ(i, belly + wave + flutter);
        }
        pos.needsUpdate = true;
        animatables.galileeSail.geometry.computeVertexNormals();
      }

      // Αιωρούμενες σπίθες στον Κήπο Ανάστασης
      if (animatables.floatingSparkles) {
        const arr = animatables.floatingSparkles.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] += dt * 0.42;
          if (arr[i + 1] > 6.8) arr[i + 1] = 0.5;
        }
        animatables.floatingSparkles.geometry.attributes.position.needsUpdate = true;
      }

      // Πέταλα νίκης
      if (animatables.victoryActive && animatables.victoryPetals) {
        const arr = animatables.victoryPetals.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= dt * 1.25;
          arr[i] += Math.sin(elapsed * 2 + i) * dt * 0.35;
          if (arr[i + 1] < 0.2) arr[i + 1] = 7.5;
        }
        animatables.victoryPetals.geometry.attributes.position.needsUpdate = true;
      }

      // Απαλός παλμός στα βασικά διαδραστικά αντικείμενα
      animatables.glowingProps.forEach(gp => {
        gp.obj.position.y = gp.baseY + Math.sin(elapsed * 2.2 + gp.phase) * 0.05;
      });
    }

    return {
      interactables,
      doors,
      animatables,
      solveRoomVisuals,
      clampPlayerPosition,
      update
    };
  }

  return { build };
})();
