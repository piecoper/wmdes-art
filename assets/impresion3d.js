/* Piezas "impresas" por capas para la sección de impresión 3D: servilletero con NFC y placa con código.
   Uso: const kit = WM3D(THREE); scene.add(kit.holder().group); */
window.WM3D = T => {
  const rr = (w, d, r) => { // rectángulo redondeado centrado
    const s = new T.Shape(), x = w / 2, y = d / 2; r = Math.min(r, x - .001, y - .001);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
  };
  const move = (s, dx, dy) => new T.Shape(s.getPoints(6).map(p => new T.Vector2(p.x + dx, p.y + dy)));

  /* Apila capas con canto redondeado. layer(y, i) devuelve las formas de esa altura; crece hacia +Y. */
  function printed(layer, height, lh, material, curve = 6) {
    const n = Math.max(1, Math.round(height / lh)), pos = [], nor = [], ends = [0]; let last = null, geo = null;
    for (let i = 0; i < n; i++) {
      const shapes = layer((i + .5) * lh, i);
      if (shapes !== last) {
        if (geo) geo.dispose();
        const b = lh * .24, g = new T.ExtrudeGeometry(shapes, { depth: lh - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: curve });
        g.translate(0, 0, b); g.rotateX(-Math.PI / 2); geo = g.index ? g.toNonIndexed() : g; last = shapes;
      }
      const p = geo.attributes.position.array, q = geo.attributes.normal.array, y = i * lh;
      for (let k = 0; k < p.length; k += 3) { pos.push(p[k], p[k + 1] + y, p[k + 2]); nor.push(q[k], q[k + 1], q[k + 2]); }
      ends.push(pos.length / 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    const mesh = new T.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.userData = { height, setHeight(h) { const k = Math.max(0, Math.min(n, Math.floor(h / lh + 1e-6))); g.setDrawRange(0, ends[k]); mesh.visible = k > 0; } };
    return mesh;
  }

  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const plastic = (color, rough = .5) => new T.MeshStandardMaterial({ color: lin(color), roughness: rough, metalness: 0, envMapIntensity: .7 });
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  /* Logotipo de ejemplo "La Casona": arco de hacienda */
  function casona(x, cx, cy, s, col) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = .09; x.lineJoin = x.lineCap = 'round';
    x.beginPath(); x.moveTo(-.5, .42); x.lineTo(-.5, -.08); x.lineTo(0, -.48); x.lineTo(.5, -.08); x.lineTo(.5, .42); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(-.17, .42); x.lineTo(-.17, .12); x.arc(0, .12, .17, Math.PI, 0); x.lineTo(.17, .42); x.closePath(); x.fill(); x.restore();
  }
  function waves(x, cx, cy, s, col) {
    x.save(); x.strokeStyle = col; x.lineWidth = s * .13; x.lineCap = 'round';
    for (let i = 1; i <= 3; i++) { x.beginPath(); x.arc(cx, cy, s * .3 * i, -.75, .75); x.stroke(); } x.restore();
  }
  const F = '"Geist","Helvetica Neue",Arial,sans-serif';
  const COL = { clay: 0xd2542a, cream: 0xefe6d6, ink: 0x15171b };

  function holder() {
    const group = new T.Group(), W = 3.3, D = 1.5, H = 2.5, wall = .2, base = .22, lh = .05, r = .62, cache = {};
    const body = printed(y => {
      if (y < base) return cache.b || (cache.b = [rr(W, D, .16)]);
      const over = y - (H - r), w = over > 0 ? W - 2 * (r - Math.sqrt(Math.max(0, r * r - over * over))) : W, key = w.toFixed(3);
      return cache[key] || (cache[key] = [-1, 1].map(s => move(rr(w, wall, .09), 0, s * (D - wall) / 2)));
    }, H, lh, plastic(COL.clay));
    group.add(body);
    const napkins = new T.Group(), nm = new T.MeshStandardMaterial({ color: lin(0xf4f2ec), roughness: .95 });
    for (let i = 0; i < 15; i++) { const m = new T.Mesh(new T.BoxGeometry(2.75, 2.55, .045), nm); m.position.set(Math.sin(i * 7.3) * .03, base + 1.3 + Math.sin(i * 3.1) * .03, -.47 + i * .067); m.rotation.z = Math.sin(i * 5.7) * .008; m.castShadow = m.receiveShadow = true; napkins.add(m); }
    group.add(napkins);
    const tag = new T.Group(), tg = new T.ExtrudeGeometry(rr(2.3, 1.35, .16), { depth: .05, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 });
    const plate = new T.Mesh(tg, plastic(COL.cream, .6)); plate.castShadow = plate.receiveShadow = true; tag.add(plate);
    const face = new T.Mesh(new T.PlaneGeometry(2.2, 1.25), new T.MeshStandardMaterial({ transparent: true, roughness: .6, map: canvasTex(1100, 625, (x, w, h) => {
      casona(x, 130, 150, 150, '#b8431f'); x.fillStyle = '#15171b'; x.textBaseline = 'middle'; x.font = `600 104px ${F}`; x.fillText('La Casona', 245, 155);
      x.font = `500 60px ${F}`; x.fillStyle = '#4b4740'; x.fillText('Acerca tu celular', 62, 400); x.fillText('y pide desde tu mesa', 62, 482); waves(x, 860, 425, 130, '#b8431f'); }) }));
    face.position.z = .068; tag.add(face); tag.position.set(0, 1.2, D / 2); group.add(tag);
    return { group, body, napkins, tag, height: H, layer: y => y < base ? [rr(W, D, .16)] : [-1, 1].map(s => move(rr(W, wall, .09), 0, s * (D - wall) / 2)) };
  }

  /* Placa de mesa con código y logotipo al centro. El código abre https://wmdes.art/#restaurantes */
  const QR = ['111111100101001111110110101111111','100000100001111101111000101000001','101110101010010101010101101011101','101110101100001110001101101011101','101110100110011001100111001011101','100000100100110101000010101000001','111111101010101010101010101111111','000000000011101101101011000000000','000110110011011010011001100001100','101101001010100010100001010111000','100010101011001010011101111100011','011110011111111101100001010111111','101100111110001101000111101101001','001100010011101110100111000100110','100101110010101000111000100111100','000100011000110011010001011111110','110110111000101101001000011111010','110000010111111101011010111111001','010000100110110100110011001101101','101010011111111001000001101001110','011001111010000101101000100101010','111011010000001101000000110111000','101100111110110101110111001100101','101100000100101111011000100110100','110011101010111101001001111111001','000000001111110111001111100010100','111111101111111101011001101011000','100000100010110010011111100011110','101110101011110100110111111110010','101110101110111001010110010100010','101110100000010110111111100011011','100000100000100001111110011001111','111111100001111111001010101011000'];
  function plaque() {
    const group = new T.Group(), foot = printed((() => { const s = [rr(3, 1.35, .3)]; return () => s; })(), .3, .05, plastic(COL.clay)); group.add(foot);
    const tilt = new T.Group(); tilt.position.set(0, .26, .05); tilt.rotation.x = -.2; group.add(tilt);
    const slab = printed((() => { const s = [rr(2.7, 3.5, .24)]; return () => s; })(), .2, .05, plastic(COL.cream, .6), 10); slab.rotation.x = Math.PI / 2; slab.position.set(0, 1.75, -.1); tilt.add(slab);
    const n = QR.length, S = 2.2, c = S / n, cells = []; const R = 4.3;
    QR.forEach((row, y) => [...row].forEach((v, x) => { if (v === '1' && Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) > R) cells.push([x, y]); }));
    const im = new T.InstancedMesh(new T.BoxGeometry(c * 1.005, c * 1.005, .05), plastic(COL.ink, .7), cells.length), m = new T.Matrix4();
    cells.forEach(([x, y], i) => im.setMatrixAt(i, m.makeTranslation((x - (n - 1) / 2) * c, -(y - (n - 1) / 2) * c, 0))); im.position.set(0, 2.12, .115); im.frustumCulled = false; tilt.add(im);
    const med = new T.Mesh(new T.CylinderGeometry(c * 3.7, c * 3.7, .07, 40), plastic(COL.clay)); med.rotation.x = Math.PI / 2; med.position.set(0, 2.12, .125); tilt.add(med);
    const logo = new T.Mesh(new T.PlaneGeometry(c * 6, c * 6), new T.MeshStandardMaterial({ transparent: true, roughness: .6, map: canvasTex(256, 256, x => casona(x, 128, 132, 190, '#efe6d6')) })); logo.position.set(0, 2.12, .165); tilt.add(logo);
    const txt = new T.Mesh(new T.PlaneGeometry(2.3, .72), new T.MeshStandardMaterial({ transparent: true, roughness: .6, map: canvasTex(1150, 360, (x, w) => {
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#15171b'; x.font = `600 120px ${F}`; x.fillText('La Casona', w / 2, 105); x.font = `500 74px ${F}`; x.fillStyle = '#4b4740'; x.fillText('Escanea y pide', w / 2, 250); }) })); txt.position.set(0, .56, .108); tilt.add(txt);
    return { group, height: 3.7 };
  }

  /* Reflejos suaves de estudio, sin imágenes externas */
  function studio(renderer) {
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: 0x14171c, side: T.BackSide })));
    [[0, 10, 2, 12, 8, 2.2], [-11, 3, 5, 6, 10, .9], [11, 4, 3, 5, 10, .7]].forEach(([x, y, z, w, h, k]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k * 1.03), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); });
    const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  return { lin, rr, move, printed, plastic, canvasTex, casona, waves, holder, plaque, studio, COL, F };
};
