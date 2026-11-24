// KomşuKapısı — 6 telefon frame + prototip geçişleri
// Figma: Plugins → Development → Import plugin from manifest…

const W = 390;
const H = 844;
const GAP = 80;

const C = {
  paper: { r: 0.968, g: 0.98, b: 0.965 },
  ink: { r: 0.11, g: 0.169, b: 0.141 },
  muted: { r: 0.361, g: 0.427, b: 0.392 },
  need: { r: 0.769, g: 0.361, b: 0.149 },
  offer: { r: 0.184, g: 0.435, b: 0.369 },
  line: { r: 0.788, g: 0.831, b: 0.8 },
  white: { r: 1, g: 1, b: 1 },
  soft: { r: 0.933, g: 0.953, b: 0.937 },
  brand: { r: 0.11, g: 0.169, b: 0.141 },
};

function solid(rgb, a = 1) {
  return [{ type: "SOLID", color: rgb, opacity: a }];
}

function text(parent, chars, opts = {}) {
  const t = figma.createText();
  t.characters = chars;
  t.fontSize = opts.size || 14;
  t.fills = solid(opts.color || C.ink);
  if (opts.bold) t.fontName = { family: "Inter", style: "Bold" };
  else t.fontName = { family: "Inter", style: "Regular" };
  if (opts.w) t.resize(opts.w, t.height);
  parent.appendChild(t);
  t.x = opts.x || 0;
  t.y = opts.y || 0;
  return t;
}

function rect(parent, x, y, w, h, fill, radius = 0) {
  const r = figma.createRectangle();
  r.resize(w, h);
  r.x = x;
  r.y = y;
  r.fills = solid(fill);
  if (radius) r.cornerRadius = radius;
  parent.appendChild(r);
  return r;
}

function phoneFrame(name, x) {
  const f = figma.createFrame();
  f.name = name;
  f.resize(W, H);
  f.x = x;
  f.y = 120;
  f.fills = solid(C.paper);
  f.clipsContent = true;
  f.cornerRadius = 28;
  // status bar
  rect(f, 0, 0, W, 44, C.paper);
  text(f, "9:41", { x: 24, y: 14, size: 12, color: C.muted, bold: true });
  return f;
}

function topBar(f, title, sub) {
  rect(f, 0, 44, W, 72, C.paper);
  text(f, title, { x: 20, y: 54, size: 22, bold: true });
  if (sub) text(f, sub, { x: 20, y: 84, size: 12, color: C.muted });
  rect(f, 0, 115, W, 1, C.line);
}

function tabBar(f, active) {
  rect(f, 0, H - 64, W, 64, C.white);
  rect(f, 0, H - 64, W, 1, C.line);
  const labels = ["Mahalle", "İlan ver", "İlanlarım"];
  labels.forEach((lab, i) => {
    const x = 20 + i * 120;
    text(f, lab, {
      x,
      y: H - 40,
      size: 13,
      bold: i === active,
      color: i === active ? C.ink : C.muted,
    });
    if (i === active) rect(f, x, H - 62, 70, 2, C.ink);
  });
}

function chip(f, label, color, x, y) {
  const bg = rect(f, x, y, 78, 22, C.white, 2);
  bg.strokes = solid(color);
  bg.strokeWeight = 1;
  text(f, label, { x: x + 8, y: y + 4, size: 10, bold: true, color });
}

function card(f, kind, title, meta, y) {
  rect(f, 16, y, W - 32, 88, C.white, 4);
  const outline = rect(f, 16, y, W - 32, 88, C.white, 4);
  outline.fills = [];
  outline.strokes = solid(C.line);
  outline.strokeWeight = 1;
  chip(f, kind === "need" ? "İHTİYAÇ" : "TEKLİF", kind === "need" ? C.need : C.offer, 28, y + 12);
  text(f, title, { x: 28, y: y + 40, size: 15, bold: true, w: 320 });
  text(f, meta, { x: 28, y: y + 64, size: 11, color: C.muted, w: 320 });
}

function button(f, label, y, fill = C.brand) {
  rect(f, 16, y, W - 32, 48, fill, 4);
  text(f, label, { x: 0, y: y + 14, size: 15, bold: true, color: C.white, w: W });
  // center-ish by padding left visually
  const t = f.findOne((n) => n.type === "TEXT" && n.characters === label && Math.abs(n.y - (y + 14)) < 1);
  if (t) t.x = (W - t.width) / 2;
}

async function build() {
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  await figma.loadFontAsync({ family: "Inter", style: "Bold" });

  const page = figma.currentPage;
  page.name = "KomşuKapısı — Akış";

  // title
  const heading = figma.createText();
  heading.fontName = { family: "Inter", style: "Bold" };
  heading.characters = "KomşuKapısı · Hafta 2 ekran akışı + prototip";
  heading.fontSize = 28;
  heading.fills = solid(C.ink);
  heading.x = 40;
  heading.y = 40;
  page.appendChild(heading);

  // 1 Splash
  const splash = phoneFrame("01 Açılış", 40);
  rect(splash, 0, 0, W, H, C.soft);
  rect(splash, (W - 72) / 2, 280, 72, 72, C.paper);
  const mark = splash.children[splash.children.length - 1];
  mark.strokes = solid(C.ink);
  mark.strokeWeight = 3;
  text(splash, "K", { x: (W - 20) / 2, y: 300, size: 28, bold: true });
  text(splash, "KomşuKapısı", { x: 0, y: 380, size: 28, bold: true, w: W });
  const t1 = splash.findOne((n) => n.type === "TEXT" && n.characters === "KomşuKapısı" && n.fontSize === 28);
  if (t1) t1.x = (W - t1.width) / 2;
  text(splash, "Mahallede ihtiyaç ve teklif,", { x: 0, y: 430, size: 14, color: C.muted, w: W });
  text(splash, "WhatsApp’ta kaybolmadan.", { x: 0, y: 452, size: 14, color: C.muted, w: W });
  splash.findAll((n) => n.type === "TEXT" && n.y >= 430 && n.y <= 460).forEach((n) => {
    n.x = (W - n.width) / 2;
  });
  button(splash, "Devam", 720);

  // 2 Feed
  const feed = phoneFrame("02 Mahalle akışı", 40 + (W + GAP));
  topBar(feed, "KomşuKapısı", "Yeşiltepe Mahallesi");
  ["Tümü", "İhtiyaç", "Teklif"].forEach((lab, i) => {
    const x = 16 + i * 90;
    const r = rect(feed, x, 128, 80, 32, C.white, 4);
    r.strokes = solid(i === 0 ? C.ink : C.line);
    r.strokeWeight = 1;
    text(feed, lab, { x: x + 14, y: 136, size: 12, bold: i === 0 });
  });
  card(feed, "need", "Matkap lazım (bugün)", "Ayşe · 12 dk · Açık", 176);
  card(feed, "offer", "Merdiven kullanabilirsiniz", "Mehmet · 1 sa · Açık", 276);
  card(feed, "need", "Kargo paketi alınır mı?", "Elif · dün · Yanıtlandı", 376);
  tabBar(feed, 0);

  // 3 Create
  const create = phoneFrame("03 İlan yaz", 40 + 2 * (W + GAP));
  topBar(create, "İlan ver", "Tür seçmeden metin yazılmaz");
  rect(create, 16, 136, 170, 48, C.need, 4);
  text(create, "İhtiyaç", { x: 70, y: 150, size: 15, bold: true, color: C.white });
  rect(create, 204, 136, 170, 48, C.offer, 4);
  text(create, "Teklif", { x: 260, y: 150, size: 15, bold: true, color: C.white });
  text(create, "Başlık", { x: 16, y: 204, size: 11, bold: true, color: C.muted });
  rect(create, 16, 224, W - 32, 44, C.white, 4);
  text(create, "Matkap lazım (bugün)", { x: 28, y: 236, size: 14 });
  text(create, "Telefon numarası bu formda yok.", { x: 16, y: 290, size: 12, color: C.muted, w: 340 });
  button(create, "Yayınla", 360);
  rect(create, 16, 424, W - 32, 44, C.brand, 4);
  text(create, "İlanın mahallene düştü.", { x: 40, y: 436, size: 13, color: C.white });
  tabBar(create, 1);

  // 4 Detail
  const detail = phoneFrame("04 İlan detay", 40 + 3 * (W + GAP));
  topBar(detail, "İlan", "Açık · 12 dk önce");
  chip(detail, "İHTİYAÇ", C.need, 20, 136);
  text(detail, "Matkap lazım (bugün)", { x: 20, y: 176, size: 24, bold: true, w: 340 });
  text(detail, "Ayşe · Yeşiltepe · Alet / tamirat", { x: 20, y: 220, size: 13, color: C.muted, w: 340 });
  text(detail, "2 saatliğine vidalı matkap. Akşam iade.", { x: 20, y: 256, size: 14, w: 340 });
  text(detail, "Tanımadığın komşuyla kalabalık yerde buluş.", { x: 20, y: 310, size: 12, color: C.muted, w: 340 });
  button(detail, "Yanıtla", 380);
  const ghost = rect(detail, 16, 444, W - 32, 48, C.paper, 4);
  ghost.strokes = solid(C.ink);
  ghost.strokeWeight = 1;
  text(detail, "⋯ Bildir / Engelle", { x: 120, y: 458, size: 14, bold: true });

  // 5 Message
  const msg = phoneFrame("05 Mesaj", 40 + 4 * (W + GAP));
  topBar(msg, "Ayşe ile", "Matkap lazım · numara gizli");
  rect(msg, 16, 136, 280, 64, C.soft, 8);
  text(msg, "Benim var, 16:00–18:00 site kapısı.", { x: 28, y: 152, size: 13, w: 250 });
  rect(msg, 70, 216, 300, 56, C.white, 8);
  const b1 = msg.children[msg.children.length - 1];
  b1.strokes = solid(C.line);
  b1.strokeWeight = 1;
  text(msg, "Harika, 17:00 olur mu?", { x: 82, y: 232, size: 13, w: 270 });
  rect(msg, 16, 720, W - 100, 44, C.white, 4);
  const inp = msg.children[msg.children.length - 1];
  inp.strokes = solid(C.line);
  inp.strokeWeight = 1;
  text(msg, "Kısa mesaj…", { x: 28, y: 732, size: 13, color: C.muted });
  rect(msg, W - 76, 720, 60, 44, C.brand, 4);
  text(msg, "→", { x: W - 54, y: 728, size: 18, bold: true, color: C.white });

  // 6 Mine
  const mine = phoneFrame("06 İlanlarım", 40 + 5 * (W + GAP));
  topBar(mine, "İlanlarım", "Düzenle · tamamla · gizlilik");
  card(mine, "need", "Matkap lazım (bugün)", "Yanıtlandı · 1 yanıt", 136);
  button(mine, "Tamamlandı işaretle", 240);
  card(mine, "offer", "Merdiven", "Tamamlandı · 3 gün önce", 320);
  text(mine, "Varsayılan: hassas konum kapalı.", { x: 20, y: 430, size: 12, color: C.muted, w: 340 });
  tabBar(mine, 2);

  // Flow labels + arrows (simple rectangles as connectors)
  const screens = [splash, feed, create, detail, msg, mine];
  screens.forEach((s, i) => {
    if (i === screens.length - 1) return;
    const arrow = figma.createText();
    arrow.fontName = { family: "Inter", style: "Bold" };
    arrow.characters = "→";
    arrow.fontSize = 32;
    arrow.fills = solid(C.ink);
    arrow.x = s.x + W + 24;
    arrow.y = s.y + H / 2 - 16;
    page.appendChild(arrow);
  });

  // Prototype connections
  splash.flowStartingPoints = [{ nodeId: splash.children.find((c) => c.type === "RECTANGLE" && c.y === 720)?.id || splash.id, name: "Başla" }];

  function link(fromFrame, toFrame, fromY) {
    // find a child near fromY to use as reaction source, else frame itself
    let source = fromFrame;
    for (const child of fromFrame.children) {
      if ("y" in child && Math.abs(child.y - fromY) < 30 && child.type === "RECTANGLE") {
        source = child;
        break;
      }
    }
    source.reactions = [
      {
        action: {
          type: "NODE",
          destinationId: toFrame.id,
          navigation: "NAVIGATE",
          transition: { type: "DISSOLVE", duration: 0.25, easing: { type: "EASE_OUT" } },
        },
        trigger: { type: "ON_CLICK" },
      },
    ];
  }

  try {
    link(splash, feed, 720);
    link(feed, detail, 176);
    link(feed, create, H - 40);
    link(create, feed, 360);
    link(detail, msg, 380);
    link(msg, mine, 720);
    link(mine, feed, H - 40);
  } catch (e) {
    figma.notify("Frame’ler oluştu; bazı prototip bağları atlandı: " + e);
  }

  figma.viewport.scrollAndZoomIntoView(screens);
  figma.notify("KomşuKapısı: 6 ekran + akış hazır. Prototype sekmesinden geçişleri oyna.");
  figma.closePlugin();
}

build();
