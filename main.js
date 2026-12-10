const obsidian = require("obsidian");
const { Plugin, ItemView, PluginSettingTab, Setting, getAllTags } = obsidian;

// Event Horizon: your notes as star streams orbiting a ray-traced black hole.
// (Kommentarerne i koden er på dansk. Teksterne i pluginet er på engelsk, og på
// dansk, når Obsidian kører på dansk.)
const VIEW_TYPE = "event-horizon-v6-view";
const RINGS = 5; // antal skaller af noter uden for centrum
const INTRO_MS = 21900; // hvor længe introen varer (stjernerne er fanget ved 21,4 s, så kameraet frigives lige efter)

// Fra så mange noter tegnes stjernerne af grafikkortet i ét kald (store vaults)
const STAR_GL_MIN = 1500;
const LINK_GLOW_MS = 6000; // så længe et nyt link lyser op
const SOLAR_MAX = 500; // højst så mange noter i et solsystem
const REC_MS = 10000; // så lang er en optagelse
const DAILY_RE = /^\d{4}-\d{2}-\d{2}$/; // dagbogsnoter hedder fx 2026-12-10

// Indstillinger (kan ændres under Indstillinger → Event Horizon)
const DEFAULTS = {
  introOnOpen: true, // vis introen, hver gang grafen åbnes
  sound: true,
  meteors: 1, // mængden af stjerneskud (0 = ingen, 3 = rigtig mange)
  autoOrbit: true, // kameraet glider selv langsomt rundt, når man ikke rører noget
  greeting: "", // tekst efter introen, én linje pr. linje (tom = ingen)
  jets: true, // jetstråler langs hullets akse
  layout: "streams", // "streams" = mapper som stjernestrømme, "sphere" = kugle som i v3
  info: true, // panel med info om noten under musen
  quality: "auto", // "auto", "low", "medium" eller "high": hvor skarpt hullet tegnes
  lang: "auto", // "auto" (følger Obsidian), "en" eller "da"
  hideDaily: false, // filter: skjul dagbogsnoter (fx 2026-12-10)
  onlyTag: "", // filter: kun noter med dette tag ("" = alle)
  onlyFolder: "", // filter: kun noter i denne mappe ("" = alle)
  groupBy: "folder", // strømmene efter "folder" (mappe) eller "tag" (notens første tag)
  spin: 0.5, // hullets rotation (Kerr): 0 = ingen, op til 0.9. 0,5 giver skivens inderkant 4,2 M som i v5
};

// ---------- Sprog ----------
// Engelsk er standard. Dansk bruges, når Obsidian kører på dansk, eller når det
// er valgt i indstillingerne
const STR = {
  en: {
    open: "Open Event Horizon v6",
    cmdOpen: "Open view",
    title: "Event Horizon v6",
    pause: "Pause",
    resume: "Resume",
    intro: "Intro",
    skip: "Skip",
    soundOn: "Sound: on",
    soundOff: "Sound: off",
    reset: "Reset view",
    search: "Search notes…",
    hint: "Drag: fly around · scroll: zoom · click: focus · double-click: open note",
    skipHint: "Click or press Esc to skip the intro",
    other: "Other",
    root: "Root",
    stats: (n, l, tg, s) => `${n} ${n === 1 ? "note" : "notes"} · ${l} ${l === 1 ? "link" : "links"} · ${tg} ${tg === 1 ? "tag" : "tags"} · ${s} ${s === 1 ? "stream" : "streams"}`,
    hole: (x) => `The black hole: ${x}`,
    holeNote: "The black hole (most connected note)",
    linksOut: "Outgoing links",
    linksIn: "Backlinks",
    words: "Words",
    heads: "Headings",
    created: "Created",
    modified: "Modified",
    connected: "Connected to",
    openNote: "Open note",
    back: "Back",
    sc_interstellar: "Interstellar",
    sc_interstellar_d: "Almost edge-on, like in the film",
    sc_above: "From above",
    sc_above_d: "The disk seen at an angle from above",
    sc_close: "Close-up",
    sc_close_d: "Right next to the photon ring",
    sc_jets: "Jets",
    sc_jets_d: "Far out, so the whole jets are visible",
    sc_galaxy: "Whole galaxy",
    sc_galaxy_d: "All streams (folders) and their names",
    sc_tour: "Tour",
    sc_tour_d: "The camera moves between the scenes by itself until you touch the graph",
    s_intro: "Intro on open",
    s_intro_d: "Play the cinematic intro every time the view opens. You can always watch it again with the Intro button.",
    s_sound: "Sound",
    s_sound_d: "Sound for the intro and the gravitational waves.",
    s_meteors: "Shooting stars",
    s_meteors_d: "How many shooting stars fly around the black hole. 0 turns them off.",
    s_orbit: "Camera orbits by itself",
    s_orbit_d: "The camera slowly glides around the black hole when you are not touching anything.",
    s_jets: "Jets",
    s_jets_d: "Two jets of plasma shot out along the black hole's axis at almost the speed of light.",
    s_layout: "Note layout",
    s_layout_d: "Star streams: each folder orbits as its own stream with a nebula around it. Sphere: every note in its own orbit.",
    s_layout_streams: "Star streams (folders)",
    s_layout_sphere: "Sphere",
    s_info: "Info panel",
    s_info_d: "Show a panel with links, words, tags and dates for the note under the mouse.",
    s_quality: "Quality",
    s_quality_d: "How sharply the black hole is drawn. Auto lowers the resolution by itself if your computer struggles.",
    q_auto: "Auto",
    q_low: "Low (fast)",
    q_medium: "Medium",
    q_high: "High (sharpest)",
    s_lang: "Language",
    s_lang_d: "Auto follows Obsidian's language. Takes effect the next time the view opens.",
    l_auto: "Auto",
    s_greeting: "Greeting",
    s_greeting_d: "Text typed out after the intro. One line per line. Empty = no greeting.",
    filter: "Filter",
    filterN: (n) => `Filter (${n})`,
    f_title: "Filters",
    f_daily: "Hide daily notes",
    f_tag: "Tag",
    f_allTags: "All tags",
    f_folder: "Folder",
    f_allFolders: "All folders",
    f_group: "Streams by",
    g_folder: "Folder",
    g_tag: "First tag",
    f_clear: "Clear filters",
    noTag: "No tag",
    shownOf: (n, m) => `Showing ${n} of ${m} notes`,
    solar: "Solar system",
    solarOf: (x) => `Solar system: ${x}`,
    whole: "Whole vault",
    cmdSolar: "Show current note as a solar system",
    noActive: "Open a note first.",
    time: "Time machine",
    play: "Play",
    tpause: "Pause",
    close: "Close",
    timeNotes: (d, n) => `${d} · ${n} ${n === 1 ? "note" : "notes"}`,
    noDates: "No dates found in your notes.",
    record: "Record",
    recording: (s) => `Recording ${s}`,
    saved: (p) => `Video saved: ${p}`,
    recFail: "Video recording is not supported on this device.",
    s_filters_h: "Filters",
    s_daily: "Hide daily notes",
    s_daily_d: "Hide notes named like a date, for example 2026-12-10.",
    s_group: "Streams by",
    s_group_d: "Star streams follow each note's folder, or its first tag.",
    s_spin: "Black hole spin",
    s_spin_d: "How fast the black hole spins (Kerr). 0 = no spin (Schwarzschild). With spin, the shadow flattens on the side where the gas comes towards you, and the disk reaches closer in. The shadow's edge and the disk's inner edge follow the exact Kerr formulas; the bending of light around them is an approximation. Needs WebGL.",
  },
  da: {
    open: "Åbn Event Horizon v6",
    cmdOpen: "Åbn visningen",
    title: "Event Horizon v6",
    pause: "Pause",
    resume: "Start",
    intro: "Intro",
    skip: "Spring over",
    soundOn: "Lyd: til",
    soundOff: "Lyd: fra",
    reset: "Nulstil visning",
    search: "Søg note …",
    hint: "Træk: flyv rundt · scroll: zoom · klik: fokus · dobbeltklik: åbn note",
    skipHint: "Klik eller tryk Esc for at springe introen over",
    other: "Andet",
    root: "Rod",
    stats: (n, l, tg, s) => `${n} ${n === 1 ? "note" : "noter"} · ${l} ${l === 1 ? "link" : "links"} · ${tg} ${tg === 1 ? "tag" : "tags"} · ${s} ${s === 1 ? "strøm" : "strømme"}`,
    hole: (x) => `Det sorte hul: ${x}`,
    holeNote: "Det sorte hul (mest forbundne note)",
    linksOut: "Links ud",
    linksIn: "Links ind",
    words: "Ord",
    heads: "Afsnit",
    created: "Oprettet",
    modified: "Ændret",
    connected: "Forbundet med",
    openNote: "Åbn note",
    back: "Tilbage",
    sc_interstellar: "Interstellar",
    sc_interstellar_d: "Næsten fra kanten, som i filmen",
    sc_above: "Oppefra",
    sc_above_d: "Skiven set skråt oppefra",
    sc_close: "Tæt på",
    sc_close_d: "Helt inde ved fotonringen",
    sc_jets: "Jetstråler",
    sc_jets_d: "Langt ude, så hele jetstrålerne ses",
    sc_galaxy: "Hele galaksen",
    sc_galaxy_d: "Alle strømme (mapper) og deres navne",
    sc_tour: "Tur",
    sc_tour_d: "Kameraet skifter selv mellem scenerne, til du rører grafen",
    s_intro: "Intro ved åbning",
    s_intro_d: "Vis den filmiske intro, hver gang grafen åbnes. Den kan altid ses igen med knappen Intro.",
    s_sound: "Lyd",
    s_sound_d: "Lyd til introen og tyngdebølgerne.",
    s_meteors: "Stjerneskud",
    s_meteors_d: "Hvor mange stjerneskud der flyver rundt om hullet. 0 slår dem fra.",
    s_orbit: "Kameraet drejer selv",
    s_orbit_d: "Kameraet glider langsomt rundt om hullet, når du ikke rører noget.",
    s_jets: "Jetstråler",
    s_jets_d: "To stråler af plasma, der skydes ud langs hullets akse med næsten lysets fart.",
    s_layout: "Ordning af noterne",
    s_layout_d: "Stjernestrømme: hver mappe kredser som sin egen strøm med en tåge om sig. Kugle: hver note i sin egen bane.",
    s_layout_streams: "Stjernestrømme (mapper)",
    s_layout_sphere: "Kugle",
    s_info: "Infopanel",
    s_info_d: "Vis et panel med links, ord, tags og datoer for noten under musen.",
    s_quality: "Kvalitet",
    s_quality_d: "Hvor skarpt hullet tegnes. Auto sænker selv opløsningen, hvis computeren har svært ved det.",
    q_auto: "Auto",
    q_low: "Lav (hurtig)",
    q_medium: "Mellem",
    q_high: "Høj (skarpest)",
    s_lang: "Sprog",
    s_lang_d: "Auto følger Obsidians sprog. Gælder, næste gang grafen åbnes.",
    l_auto: "Auto",
    s_greeting: "Hilsen",
    s_greeting_d: "Tekst, der skrives frem efter introen. Én linje pr. linje. Tom = ingen hilsen.",
    filter: "Filter",
    filterN: (n) => `Filter (${n})`,
    f_title: "Filtre",
    f_daily: "Skjul dagbogsnoter",
    f_tag: "Tag",
    f_allTags: "Alle tags",
    f_folder: "Mappe",
    f_allFolders: "Alle mapper",
    f_group: "Strømme efter",
    g_folder: "Mappe",
    g_tag: "Første tag",
    f_clear: "Nulstil filtre",
    noTag: "Uden tag",
    shownOf: (n, m) => `Viser ${n} af ${m} noter`,
    solar: "Solsystem",
    solarOf: (x) => `Solsystem: ${x}`,
    whole: "Hele vaulten",
    cmdSolar: "Vis den aktive note som solsystem",
    noActive: "Åbn en note først.",
    time: "Tidsmaskine",
    play: "Afspil",
    tpause: "Pause",
    close: "Luk",
    timeNotes: (d, n) => `${d} · ${n} ${n === 1 ? "note" : "noter"}`,
    noDates: "Fandt ingen datoer i noterne.",
    record: "Optag",
    recording: (s) => `Optager ${s}`,
    saved: (p) => `Video gemt: ${p}`,
    recFail: "Videooptagelse virker ikke på denne enhed.",
    s_filters_h: "Filtre",
    s_daily: "Skjul dagbogsnoter",
    s_daily_d: "Skjul noter, der hedder en dato, fx 2026-12-10.",
    s_group: "Strømme efter",
    s_group_d: "Stjernestrømmene følger notens mappe eller dens første tag.",
    s_spin: "Hullets rotation",
    s_spin_d: "Hvor hurtigt hullet drejer (Kerr). 0 = drejer ikke (Schwarzschild). Når det drejer, bliver skyggen flad i den side, hvor gassen kommer imod dig, og skiven når længere ind. Skyggens kant og skivens inderkant følger de præcise Kerr-formler; lysets bøjning omkring dem er en tilnærmelse. Kræver WebGL.",
  },
};
let LANG = "en";
function setLang(pref) {
  let l = pref;
  if (l !== "en" && l !== "da") {
    let app = "";
    try {
      // Obsidians eget sprogvalg (getLanguage findes fra Obsidian 1.8, ellers gemmes det i localStorage)
      app = String((typeof obsidian.getLanguage === "function" && obsidian.getLanguage()) || window.localStorage.getItem("language") || "");
    } catch (e) {
      app = "";
    }
    l = app.toLowerCase().startsWith("da") ? "da" : "en";
  }
  LANG = l;
}
function i18n(key, ...a) {
  const v = (STR[LANG] && STR[LANG][key]) || STR.en[key] || key;
  return typeof v === "function" ? v(...a) : v;
}
const locale = () => (LANG === "da" ? "da-DK" : "en-US");

module.exports = class EventHorizonPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    setLang(this.settings.lang);
    this.registerView(VIEW_TYPE, (leaf) => new GalaxyView(leaf, this));

    this.addRibbonIcon("sparkles", i18n("open"), () => this.activateView());

    this.addCommand({
      id: "open",
      name: i18n("cmdOpen"),
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: "solar",
      name: i18n("cmdSolar"),
      callback: () => this.openSolar(),
    });

    this.addSettingTab(new GalaxySettingTab(this.app, this));
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  // Byg galaksen igen i åbne vinduer (fx når ordningen ændres)
  refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      const v = leaf.view;
      if (v && v.buildData) {
        v.buildData();
        v.panelNote = undefined;
        if (v.updateFilterBtn) v.updateFilterBtn();
      }
    }
  }

  // Den aktive note som solsystem: noten i midten, dens naboer omkring
  async openSolar() {
    const f = this.app.workspace.getActiveFile();
    if (!f) {
      new obsidian.Notice(i18n("noActive"));
      return;
    }
    await this.activateView();
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (leaf && leaf.view && leaf.view.openSolar) leaf.view.openSolar(f.path);
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }
};

// Siden under Indstillinger
class GalaxySettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const el = this.containerEl;
    const st = this.plugin.settings;
    const save = () => this.plugin.saveSettings();
    el.empty();
    new Setting(el)
      .setName(i18n("s_intro"))
      .setDesc(i18n("s_intro_d"))
      .addToggle((x) => x.setValue(st.introOnOpen).onChange((v) => { st.introOnOpen = v; save(); }));
    new Setting(el)
      .setName(i18n("s_sound"))
      .setDesc(i18n("s_sound_d"))
      .addToggle((x) => x.setValue(st.sound).onChange((v) => { st.sound = v; save(); }));
    new Setting(el)
      .setName(i18n("s_meteors"))
      .setDesc(i18n("s_meteors_d"))
      .addSlider((x) => x.setLimits(0, 3, 0.25).setValue(st.meteors).setDynamicTooltip().onChange((v) => { st.meteors = v; save(); }));
    new Setting(el)
      .setName(i18n("s_orbit"))
      .setDesc(i18n("s_orbit_d"))
      .addToggle((x) => x.setValue(st.autoOrbit).onChange((v) => { st.autoOrbit = v; save(); }));
    new Setting(el)
      .setName(i18n("s_jets"))
      .setDesc(i18n("s_jets_d"))
      .addToggle((x) => x.setValue(st.jets !== false).onChange((v) => { st.jets = v; save(); }));
    new Setting(el)
      .setName(i18n("s_layout"))
      .setDesc(i18n("s_layout_d"))
      .addDropdown((d) => d.addOption("streams", i18n("s_layout_streams")).addOption("sphere", i18n("s_layout_sphere")).setValue(st.layout === "sphere" ? "sphere" : "streams").onChange((v) => { st.layout = v; save(); this.plugin.refreshViews(); }));
    new Setting(el)
      .setName(i18n("s_group"))
      .setDesc(i18n("s_group_d"))
      .addDropdown((d) => d.addOption("folder", i18n("g_folder")).addOption("tag", i18n("g_tag")).setValue(st.groupBy === "tag" ? "tag" : "folder").onChange((v) => { st.groupBy = v; save(); this.plugin.refreshViews(); }));
    new Setting(el)
      .setName(i18n("s_daily"))
      .setDesc(i18n("s_daily_d"))
      .addToggle((x) => x.setValue(!!st.hideDaily).onChange((v) => { st.hideDaily = v; save(); this.plugin.refreshViews(); }));
    new Setting(el)
      .setName(i18n("s_spin"))
      .setDesc(i18n("s_spin_d"))
      .addSlider((x) => x.setLimits(0, KERR_MAX, 0.05).setValue(Math.min(KERR_MAX, +st.spin || 0)).setDynamicTooltip().onChange((v) => { st.spin = v; save(); }));
    new Setting(el)
      .setName(i18n("s_info"))
      .setDesc(i18n("s_info_d"))
      .addToggle((x) => x.setValue(st.info !== false).onChange((v) => { st.info = v; save(); }));
    new Setting(el)
      .setName(i18n("s_quality"))
      .setDesc(i18n("s_quality_d"))
      .addDropdown((d) => d.addOption("auto", i18n("q_auto")).addOption("low", i18n("q_low")).addOption("medium", i18n("q_medium")).addOption("high", i18n("q_high")).setValue(["low", "medium", "high"].includes(st.quality) ? st.quality : "auto").onChange((v) => { st.quality = v; save(); }));
    new Setting(el)
      .setName(i18n("s_lang"))
      .setDesc(i18n("s_lang_d"))
      .addDropdown((d) => d.addOption("auto", i18n("l_auto")).addOption("en", "English").addOption("da", "Dansk").setValue(st.lang === "en" || st.lang === "da" ? st.lang : "auto").onChange((v) => { st.lang = v; save(); setLang(v); this.display(); }));
    new Setting(el)
      .setName(i18n("s_greeting"))
      .setDesc(i18n("s_greeting_d"))
      .addTextArea((x) => x.setValue(st.greeting).onChange((v) => { st.greeting = v; save(); }));
  }
}

// Ljud lavet med Web Audio, så der ikke skal bruges lydfiler
class GalaxySound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Opretter lydmotoren første gang. Browseren kræver et klik først.
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  // Lyden til introen, lagt på en tidslinje på én gang: en dyb, mørk drone,
  // et brus der stiger og falder under warp-flyvningen, uhyggelig stilhed med
  // hjerteslag, mens hullet kun ses som bøjet stjernelys, et dybt brag når
  // skiven antændes, og en mørk mol-akkord, mens noterne flyver ind.
  // startedAt = performance.now(), da introen startede
  formation(startedAt) {
    this.stopFormation();
    if (this.muted) return;
    const c = this.ensure();
    if (!c) return;
    if (c.state !== "running") {
      // Browseren venter på et klik, før der må komme lyd. Så startes lyden
      // det rigtige sted i forløbet, når den må spille
      c.onstatechange = () => {
        if (c.state !== "running") return;
        c.onstatechange = null;
        if (performance.now() - startedAt < INTRO_MS - 2000) this.formation(startedAt);
      };
      return;
    }
    try {
      this.scheduleFormation(c, c.currentTime - (performance.now() - startedAt) / 1000);
    } catch (e) {
      // Lyden må aldrig stoppe billedet
      console.warn("Event Horizon: intro sound is not available here", e);
      this.stopFormation();
    }
  }

  // Lægger hele lyden på tidslinjen. t0 = lydmotorens tid, da introen startede
  scheduleFormation(c, t0) {
    const now = c.currentTime;
    const at = (x) => Math.max(0, t0 + x); // lydmotoren tager ikke tider før 0
    const nodes = (this.formNodes = []);
    const out = c.createGain();
    out.connect(this.master);
    this.formOut = out;
    // Lydstyrke eller frekvens langs tidslinjen: [[sekund, værdi], ...]
    const curve = (param, pts, exp) => {
      param.setValueAtTime(pts[0][1], at(pts[0][0]));
      for (let i = 1; i < pts.length; i++) {
        if (exp) param.exponentialRampToValueAtTime(pts[i][1], at(pts[i][0]));
        else param.linearRampToValueAtTime(pts[i][1], at(pts[i][0]));
      }
    };
    const play = (node, a, b) => {
      if (t0 + b <= now) return false;
      node.start(Math.max(now, t0 + a));
      node.stop(t0 + b);
      nodes.push(node);
      return true;
    };
    const gainTo = (dest, pts) => {
      const g = c.createGain();
      g.gain.value = 0;
      curve(g.gain, pts);
      g.connect(dest);
      return g;
    };
    const noise = () => {
      const n = c.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      return n;
    };
    const filter = (type, freqPts, q) => {
      const f = c.createBiquadFilter();
      f.type = type;
      f.Q.value = q || 0.8;
      curve(f.frequency, freqPts, true);
      return f;
    };
    const I = INTRO;

    // 1. Dyb drone: to savtakker lidt ude af takt gennem et filter, der åbner
    //    sig under warp-flyvningen og lukker igen
    const lp = filter("lowpass", [[0, 110], [I.WARPPEAK, 420], [I.WARP1, 150], [I.IGNITE, 90]]);
    lp.connect(gainTo(out, [[0, 0], [1.5, 0.11], [I.WARP1, 0.13], [I.IGNITE - 0.3, 0.07], [I.IGNITE, 0]]));
    for (const f of [36.71, 36.95, 73.42]) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(lp);
      play(o, 0, I.IGNITE + 0.1);
    }

    // 2. Warp: brus der stiger i tone og falder igen, som når noget suser forbi
    const rush = noise();
    const bp = filter("bandpass", [[I.WARP0, 160], [I.WARPPEAK, 1900], [I.WARP1, 130]], 1.1);
    rush.connect(bp);
    bp.connect(gainTo(out, [[I.WARP0, 0], [I.WARPPEAK, 0.26], [I.WARPPEAK + 2.5, 0.15], [I.WARP1, 0]]));
    play(rush, I.WARP0, I.WARP1 + 0.1);
    const air = noise();
    const hp = filter("highpass", [[I.WARP0, 2600], [I.WARP1, 2600]], 0.7);
    air.connect(hp);
    hp.connect(gainTo(out, [[I.WARP0 + 0.4, 0], [I.WARPPEAK + 0.2, 0.06], [I.WARP1 - 0.3, 0]]));
    play(air, I.WARP0, I.WARP1);

    // 3. Uhyggelig stilhed: langsomme hjerteslag og en svag, kold klang
    [9.6, 11.0, 12.2].forEach((tb, i) => {
      const o = c.createOscillator();
      o.type = "sine";
      curve(o.frequency, [[tb, 52], [tb + 0.35, 30]], true);
      o.connect(gainTo(out, [[tb, 0], [tb + 0.02, 0.32 + i * 0.1], [tb + 0.45, 0]]));
      play(o, tb, tb + 0.5);
    });
    for (const [f, a] of [[1318.5, 0.012], [1975.5, 0.007]]) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      o.connect(gainTo(out, [[I.COLD0 - 1, 0], [I.COLD1, a], [I.IGNITE - 0.2, a], [I.IGNITE, 0]]));
      play(o, I.COLD0 - 1, I.IGNITE + 0.1);
    }

    // 3b. Einstein-ringen: en kold, glasagtig klang, der vokser, mens stjernen
    //     glider bag hullet, og klinger ud igen
    for (const [f, a] of [[1174.66, 0.016], [1760, 0.011], [2793.8, 0.005]]) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      o.connect(gainTo(out, [[LENS_AT - 1.0, 0], [LENS_AT, a], [LENS_AT + 1.3, 0]]));
      play(o, LENS_AT - 1.0, LENS_AT + 1.4);
    }

    // 3c. Stjernen rives over: en tone, der strækkes op i højden og dirrer,
    //     og en flængende lyd, når den bliver til en strøm af gas
    const rip = c.createOscillator();
    rip.type = "triangle";
    curve(rip.frequency, [[TDE.S0 + 1.0, 70], [TDE.SP - 0.6, 110], [TDE.SP + 0.2, 460]], true);
    const trem = c.createOscillator();
    trem.frequency.value = 11;
    const tg = c.createGain();
    tg.gain.value = 0.5;
    trem.connect(tg);
    const ripG = gainTo(out, [[TDE.S0 + 1.0, 0], [TDE.SP - 0.6, 0.05], [TDE.SP + 0.1, 0.09], [I.IGNITE, 0]]);
    const am = c.createGain();
    am.gain.value = 0.5;
    tg.connect(am.gain);
    rip.connect(am);
    am.connect(ripG);
    play(rip, TDE.S0 + 1.0, I.IGNITE + 0.05);
    play(trem, TDE.S0 + 1.0, I.IGNITE + 0.05);
    const tear = noise();
    const tbp = filter("bandpass", [[TDE.SP - 0.6, 400], [TDE.SP + 0.2, 3200]], 3.5);
    tear.connect(tbp);
    tbp.connect(gainTo(out, [[TDE.SP - 0.6, 0], [TDE.SP, 0.12], [I.IGNITE, 0]]));
    play(tear, TDE.SP - 0.6, I.IGNITE + 0.05);

    // 4. Antændelsen: et sug op mod braget, og så et dybt, langt brag
    const suck = noise();
    const sbp = filter("bandpass", [[I.IGNITE - 1.4, 200], [I.IGNITE, 2200]], 1.4);
    suck.connect(sbp);
    sbp.connect(gainTo(out, [[I.IGNITE - 1.4, 0], [I.IGNITE - 0.05, 0.2], [I.IGNITE, 0]]));
    play(suck, I.IGNITE - 1.4, I.IGNITE + 0.05);
    for (const [type, f0, f1, amp] of [["sine", 58, 22, 0.9], ["triangle", 116, 44, 0.12]]) {
      const o = c.createOscillator();
      o.type = type;
      curve(o.frequency, [[I.IGNITE, f0], [I.IGNITE + 2.4, f1]], true);
      o.connect(gainTo(out, [[I.IGNITE, 0], [I.IGNITE + 0.04, amp], [I.IGNITE + 1.0, amp * 0.4], [I.IGNITE + 3.0, 0]]));
      play(o, I.IGNITE, I.IGNITE + 3.1);
    }
    const blast = noise();
    const blp = filter("lowpass", [[I.IGNITE, 500], [I.IGNITE + 1.6, 70]]);
    blast.connect(blp);
    blp.connect(gainTo(out, [[I.IGNITE, 0], [I.IGNITE + 0.03, 0.35], [I.IGNITE + 1.8, 0]]));
    play(blast, I.IGNITE, I.IGNITE + 1.9);

    // 4b. Jetstrålerne skydes ud: et dybt stød, så et brus, der stiger og
    //     forsvinder opad, og en kold, glitrende kvint ovenover
    const jroar = noise();
    const jbp = filter("bandpass", [[I.JET0, 260], [I.JET1, 1500]], 2.2);
    jroar.connect(jbp);
    jbp.connect(gainTo(out, [[I.JET0, 0], [I.JET0 + 0.15, 0.13], [I.JET1 - 0.8, 0.07], [I.JET1 + 1.2, 0]]));
    play(jroar, I.JET0, I.JET1 + 1.3);
    const jthump = c.createOscillator();
    jthump.type = "sine";
    curve(jthump.frequency, [[I.JET0, 74], [I.JET0 + 1.2, 36]], true);
    jthump.connect(gainTo(out, [[I.JET0, 0], [I.JET0 + 0.03, 0.4], [I.JET0 + 1.4, 0]]));
    play(jthump, I.JET0, I.JET0 + 1.5);
    for (const [f, a] of [[2349.3, 0.006], [3520, 0.004]]) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      o.connect(gainTo(out, [[I.JET0 + 0.2, 0], [I.JET0 + 1.2, a], [I.JET1 + 1.5, 0]]));
      play(o, I.JET0 + 0.2, I.JET1 + 1.6);
    }

    // 5. Mørk mol-akkord (d-mol med none), der åbner sig, mens skiven gløder op
    const pad = filter("lowpass", [[I.IGNITE, 140], [I.HOT1 + 1, 1700]]);
    pad.connect(gainTo(out, [[I.IGNITE, 0], [I.IGNITE + 3, 0.6], [INTRO_MS / 1000 - 1, 0.6], [INTRO_MS / 1000 + 4, 0]]));
    [36.71, 55, 73.42, 87.31, 110, 164.81].forEach((f, i) => {
      for (const [type, det] of [["sine", 1], ["triangle", 1.003]]) {
        const o = c.createOscillator();
        o.type = type;
        o.frequency.value = f * det;
        const g = c.createGain();
        g.gain.value = (type === "sine" ? 0.16 : 0.06) / (1 + i * 0.25);
        o.connect(g);
        g.connect(pad);
        play(o, I.IGNITE, INTRO_MS / 1000 + 4.1);
      }
    });

    // 6. Noterne flyver ind: små, kolde klokker i d-mol
    const scale = [587.33, 698.46, 783.99, 880, 1046.5, 1174.66];
    for (let i = 0; i < 14; i++) {
      const t = I.NODES + 0.3 + i * ((I.NODES1 - I.NODES - 0.6) / 13);
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = scale[(i * 5 + (i >> 2)) % scale.length];
      const g = c.createGain();
      g.gain.value = 0;
      curve(g.gain, [[t, 0], [t + 0.015, 0.035]]);
      g.gain.exponentialRampToValueAtTime(0.0001, at(t + 1.6));
      o.connect(g);
      g.connect(out);
      play(o, t, t + 1.7);
    }
  }

  // Stopper lyden fra dannelsen (ny dannelse, lyd slået fra eller vinduet lukket)
  stopFormation() {
    if (this.ctx) this.ctx.onstatechange = null;
    for (const n of this.formNodes || []) {
      try {
        n.stop();
      } catch (e) {
        // allerede stoppet
      }
    }
    this.formNodes = [];
    if (this.formOut) this.formOut.disconnect();
    this.formOut = null;
  }

  // Bølgen: luft der stiger i tone
  whoosh() {
    if (this.muted) return;
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.5;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 1.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 1.4);
  }

  // Lille klokke-tone, når en linje i hilsenen starter
  chime() {
    if (this.muted) return;
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = 1320;
    const g = c.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.55);
  }

  close() {
    if (this.ctx) this.ctx.close();
    this.ctx = null;
  }
}

// ---------- Fysisk sort hul (ray tracing) ----------
// Lyset fra gasskiven følger krumme baner om hullet (Schwarzschild-metrikken),
// ligesom i Interstellar. Banerne regnes én gang, og billedet af skiven bygges
// pixel for pixel ud fra dem. Afstande er i enheder af hullets masse M.
const BH_RIN = 4.2; // skivens inderkant (hullet snurrer, så skiven går tæt på)
const BH_ROUT = 30; // skivens yderkant (v3: 18). Skiven fylder nu hele billedet, som i Interstellar
const BH_BC = 3 * Math.sqrt(3); // skyggens radius på himlen
const BH_INC = (84 * Math.PI) / 180; // vi ser skiven næsten fra kanten
const BH_X0 = -34; // billedets kanter (y opad)
const BH_X1 = 34;
const BH_Y0 = -17;
const BH_Y1 = 18;
const BH_TPEAK = 3300; // skivens varmeste farve i kelvin (dybt gylden: mørkere og mere dyster end v2)
const BH_EXPO = 1.6; // eksponering, ligesom på et kamera
const BH_NPHI = 1024; // tekstur: punkter rundt om skiven
const BH_NR = 300; // tekstur: punkter ud gennem skiven (flere, fordi skiven er større)
const BH_MIPS = 5; // tekstur i 5 skarpheder, så fjerne striber ikke flimrer
const BH_ORBIT = 5.5; // sekunder for én omgang ved inderkanten (hurtigere end v2)
const BH_FLOW = 14; // sekunder før gas-mønsteret blødt skiftes ud

// Kamera og noter i 3D. Hullet er altid midten, og man flyver rundt om det.
const HOLE_K = 0.47; // skyggens radius i forhold til halvdelen af den korteste skærmside (zoom 1). v2: 0,26, v3.0: 0,34, v3.1: 0,38
const NODE_R0 = 12; // inderste skal af noter (i hullets enheder, M)
const NODE_R1 = 21; // yderste skal af noter
const NODE_INC = (56 * Math.PI) / 180; // noternes baner hælder op til så meget i forhold til gasskiven
const NODE_P0 = 16; // sekunder for én omgang i den inderste skal (de ydre er langsommere, som Kepler)
const MET_N = 34; // punkter i et stjerneskuds spor
const MET_DT = 0.016; // sekunder mellem punkterne i sporet
const MET_TS = 72; // stjerneskud: hvor mange M (hullets tidsenhed) der går pr. sekund
const CAM_INC0 = (83 * Math.PI) / 180; // kameraets startvinkel: næsten fra kanten, som i Interstellar
const CAM_INC_MIN = (5 * Math.PI) / 180; // næsten lige oppefra
const CAM_INC_MAX = (175 * Math.PI) / 180; // næsten lige nedefra
const CAM_D = 160; // kameraets afstand til hullet (M): giver noderne lidt perspektiv
const ZOOM_MIN = 0.18; // så langt ud kan man zoome (hele galaksen og jetstrålerne)
const DEG = Math.PI / 180;
// Scener: faste kameravinkler (inc = vinkel fra skivens akse, zoom). "Tur" skifter selv
const SCENES = [
  { key: "sc_interstellar", inc: CAM_INC0, zoom: 1 },
  { key: "sc_above", inc: 32 * DEG, zoom: 0.72 },
  { key: "sc_close", inc: 86 * DEG, zoom: 2.4 },
  { key: "sc_jets", inc: 74 * DEG, zoom: 0.3 },
  { key: "sc_galaxy", inc: 60 * DEG, zoom: 0.2 },
  { key: "sc_tour", tour: true },
];
const TOUR_MS = 16000; // så længe hver scene vises på turen

// ---------- Introen (opstart) ----------
// Et filmisk forløb på ca. 24 sekunder:
// 1. Rejsen: kameraet flyver mod hullet med op til 0,8 gange lysets hastighed.
//    Stjernerne samles forude og bliver blå, i kanten røde (aberration, Doppler).
// 2. Ankomsten: farten falder, og midt i billedet bøjes stjernelyset rundt om
//    noget usynligt. En lys stjerne glider bag hullet og bliver til en Einstein-ring.
// 3. En kold, mørk gasskive dukker op og skjuler stjernerne bag sig. En stjerne
//    kommer for tæt på, rives over og slynges rundt om hullet (se TDE nedenfor).
// 4. Antændelsen: gassen fra stjernen rammer skiven. Et lysglimt ved fotonringen,
//    og en varmefront løber udad gennem skiven, til den gløder. En tyngdebølge krusner rummet.
//    Lidt efter skydes to jetstråler ud langs hullets akse med et lysende hoved forrest.
// 5. Noterne flyver ind som kometer og fanges i kredsløb med et glimt, en
//    trykbølge og gnister. Linkene toner frem.
// Selve rejsen, tempoet, glimtene og jetstrålernes form er filmiske valg. Lysbøjningen, Einstein-ringen,
// farverne under rejsen og gassens baner om hullet følger rigtig fysik.
const INTRO = {
  WARP0: 0.6, // warp begynder
  WARPPEAK: 3.2, // højeste fart
  WARP1: 8.8, // kameraet står stille
  SKY0: 6.2, // rummet og hullet toner frem
  SKY1: 10.0,
  COLD0: 10.2, // den kolde, mørke skive dukker op
  COLD1: 12.4,
  IGNITE: 13.0, // antændelsen
  HOT1: 18.0, // skiven gløder helt
  NODES: 16.6, // noterne begynder at flyve ind
  NODES1: 21.4, // de sidste noter er fanget
  LINKS: 20.8, // linkene toner frem
  JET0: 14.4, // jetstrålerne skydes ud fra hullet
  JET1: 17.6, // jetstrålerne har nået deres fulde længde
};
const JET_L = 120; // jetstrålernes længde (M)
const GAL_LON = 0.55; // den fjerne spiralgalakse: retning på himlen (radianer)
const GAL_LAT = 0.03;
const GAL_R = 0.075; // galaksens radius (radianer på himlen)
const JET_GAIN = 4.0; // jetstrålernes lysstyrke

// Stjernen, der rives over (i introen). En stjerne på vej forbi hullet kommer
// for tæt på. Tidevandskræfterne trækker den ud til en lang strøm af gas
// (spaghettificering). Strømmen slynges rundt om hullet, noget bliver slugt,
// og resten spiraler udad. Gassen, der falder ind, rammer den kolde skive og
// tænder den. Banerne følger samme tyngdekraft som stjerneskuddene, med
// Einsteins ekstra led, der får gassen til at hvirvle rundt om hullet.
// Tempoet er sat MEGET op: i virkeligheden tager det dage til måneder, og
// stjernen og strømmens bredde er vist meget større, end de ville være.
const TDE = {
  S0: 10.4, // stjernen dukker op
  SP: 12.75, // stjernens nærmeste punkt
  END: 16.8, // gassen er blevet en del af skiven
  TS: 90, // hullets tidsenhed (M) pr. sekund
  RP: 4.7, // nærmeste afstand (M): tæt på grænsen, hvor gas bliver slugt
  E0: -0.004, // banens energi (lidt bundet)
  RT: 15, // tidevandsradius (M): her rives stjernen over
  NP: 420, // stykker gas i strømmen
  L0: 1.6, // strømmens længde, når den rives over (M)
  KV: 0.04, // spredning i fart langs strømmen (den inderste del er mest bundet)
  AL: (35 * Math.PI) / 180, // banens plan vippes så meget mod kameraet
};

// Hvordan introen ser ud s sekunder efter start. Bruges af både grafikkortet
// og 2D-udgaven. null = introen er slut (alt som normalt)
function introState(s) {
  if (!(s >= 0) || s >= INTRO_MS / 1000) return null;
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const warp = sm(INTRO.WARP0, INTRO.WARPPEAK, s) * (1 - sm(INTRO.WARPPEAK + 0.5, INTRO.WARP1, s));
  const cold = sm(INTRO.COLD0, INTRO.COLD1, s);
  return {
    s,
    warp, // warp-fart 0-1
    warpA: 1 - sm(INTRO.WARP1 - 1.2, INTRO.WARP1 + 0.8, s), // hvor meget warp-striberne ses
    expo: sm(INTRO.SKY0, INTRO.SKY1, s), // rummet toner frem
    amount: cold, // hvor meget gas der er
    heat: sm(INTRO.IGNITE, INTRO.HOT1, s), // varmefronten (0 = inderkanten, 1 = hele skiven)
    spiral: 0.6 * cold * (1 - sm(INTRO.IGNITE + 1.5, INTRO.HOT1 + 1.5, s)), // spiralarme i den kolde gas
    flash: s >= INTRO.IGNITE ? Math.exp(-(s - INTRO.IGNITE) / 0.8) * sm(INTRO.IGNITE, INTRO.IGNITE + 0.06, s) : 0,
    front: 0,
    gasT: Math.max(0, s - INTRO.COLD0), // sekunder siden gassen dukkede op
    links: sm(INTRO.LINKS, INTRO.LINKS + 2, s),
    jet: sm(INTRO.JET0, INTRO.JET1, s), // hvor langt jetstrålerne er nået
    jetHead: sm(INTRO.JET0, INTRO.JET0 + 0.3, s) * (1 - sm(INTRO.JET1 - 0.6, INTRO.JET1 + 1.6, s)), // lys i spidsen
    // ingen stjerne i v3-introen (2D-udgaven bruger felterne)
    starB: 0,
    starI: 0,
    starY: 1,
    starT: 0,
    R: 0,
  };
}

// Kameraets bane under introen (s sekunder efter start). Det kommer højt oppefra,
// drejer rundt om hullet og daler ned til den næsten vandrette vinkel
function introCamera(s) {
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  return {
    az: -0.8 * (1 - sm(2.5, 11.5, s)) - 1.7 * (1 - sm(11.5, 22.6, s)),
    inc: (50 * Math.PI) / 180 + (CAM_INC0 - (50 * Math.PI) / 180) * sm(8.5, 20.8, s),
    zoom: 0.1 + 0.4 * sm(4.0, 12.6, s) + 0.5 * sm(13.0, 21.8, s),
  };
}

// En lys, blåhvid stjerne langt bag hullet. Den står fast på himlen ligesom
// alle de andre, men kameraets bane under introen fører den lige bag hullet
// ca. 10,3 sekunder inde. Så bøjes dens lys til to buer og et kort øjeblik til en
// hel Einstein-ring (det samme sker, hvis man selv flyver den bag hullet).
const LENS_AT = 10.3;
const LENS_LON = -introCamera(LENS_AT).az; // radianer på himlen
const LENS_LAT = introCamera(LENS_AT).inc - CAM_INC0 + 0.0012;

let BH_GEO = null;
let BH_TEX = null;

// Tabel over lysbaner: for hver afstand fra midten (stødparameter b) hvor tæt
// lyset er på hullet (u = 1/r) efter at have drejet vinklen phi.
// ---------- Roterende sort hul (Kerr) ----------
// Med rotation (spin a, 0-0,9) bliver skyggen flad i den side, hvor gassen
// kommer imod os, og den rykker lidt til den anden side. Skivens inderkant
// rykker ind (stabilt kredsløb tættere på hullet, ISCO).
// Præcist (Kerr): skyggens kant (Bardeen 1973) og skivens inderkant (Bardeen,
// Press og Teukolsky 1972), og rødforskydningen af gas i kredsløb.
// Tilnærmelse: lyset bøjes ikke beregnet stråle for stråle i Kerr. I stedet
// bøjes billedet fra det ikke-roterende hul (Schwarzschild), så fotonringen
// ligger præcis på Kerr-skyggens kant; forskydningen aftager som 1/r^2 udad
// (samme fald som den ekstra afbøjning fra rotationen langt ude)
const KERR_N = 64; // skyggens radius i 64 retninger
const KERR_MAX = 0.9;

function kerrIsco(a) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  return 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
}

// Kerr-skyggen set fra vinklen th (fra hullets akse). Giver skyggens midte cx
// (i M, vandret) og dens radius R[k] fra midten i retningen -pi + 2 pi k / N
function kerrShadow(a, th) {
  const R = new Float32Array(KERR_N);
  if (a < 0.005) {
    R.fill(BH_BC);
    return { a, cx: 0, R, rin: kerrIsco(a) };
  }
  const st = Math.max(Math.abs(Math.sin(th)), 1e-3);
  const ct = Math.cos(th);
  // fotonbanerne: fra den medroterende (r1) til den modroterende (r2)
  const r1 = 2 * (1 + Math.cos((2 / 3) * Math.acos(-a)));
  const r2 = 2 * (1 + Math.cos((2 / 3) * Math.acos(a)));
  const at = (r) => {
    const xi = (r * r * (3 - r) - a * a * (r + 1)) / (a * (r - 1));
    const eta = (r * r * r * (4 * a * a - r * (r - 3) * (r - 3))) / (a * a * (r - 1) * (r - 1));
    return [eta + a * a * ct * ct - (xi * xi * ct * ct) / (st * st), -xi / st];
  };
  const M = 200;
  const rr = (i) => r1 + ((r2 - r1) * i) / M;
  let i0 = -1;
  let i1 = -1;
  for (let i = 0; i <= M; i++) {
    if (at(rr(i))[0] >= 0) {
      if (i0 < 0) i0 = i;
      i1 = i;
    }
  }
  if (i0 < 0) {
    R.fill(BH_BC);
    return { a, cx: 0, R, rin: kerrIsco(a) };
  }
  const edge = (lo, hi) => {
    for (let k = 0; k < 30; k++) {
      const m = 0.5 * (lo + hi);
      if (at(m)[0] >= 0) hi = m;
      else lo = m;
    }
    return hi;
  };
  const ra = i0 > 0 ? edge(rr(i0 - 1), rr(i0)) : r1;
  const rb = i1 < M ? edge(rr(i1 + 1), rr(i1)) : r2;
  const N = 160;
  const xs = new Float64Array(N + 1);
  const ys = new Float64Array(N + 1);
  let amin = Infinity;
  let amax = -Infinity;
  for (let i = 0; i <= N; i++) {
    const r = ra + (rb - ra) * 0.5 * (1 - Math.cos((Math.PI * i) / N)); // tæt ved enderne
    const v = at(r);
    xs[i] = v[1];
    ys[i] = Math.sqrt(Math.max(0, v[0]));
    amin = Math.min(amin, v[1]);
    amax = Math.max(amax, v[1]);
  }
  const cx = 0.5 * (amin + amax);
  // Polære punkter om midten (øvre halvdel og den spejlede nedre)
  const pol = [];
  for (let i = 0; i <= N; i++) {
    const d = Math.hypot(xs[i] - cx, ys[i]);
    pol.push([Math.atan2(ys[i], xs[i] - cx), d], [Math.atan2(-ys[i], xs[i] - cx), d]);
  }
  pol.sort((p, q) => p[0] - q[0]);
  let j = 0;
  for (let k = 0; k < KERR_N; k++) {
    const ps = -Math.PI + (2 * Math.PI * k) / KERR_N;
    while (j < pol.length && pol[j][0] < ps) j++;
    const A = pol[(j - 1 + pol.length) % pol.length];
    const B = pol[j % pol.length];
    let da = B[0] - A[0];
    if (da <= 0) da += 2 * Math.PI;
    let tt = ps - A[0];
    if (tt < 0) tt += 2 * Math.PI;
    R[k] = A[1] + (B[1] - A[1]) * Math.min(1, tt / da);
  }
  return { a, cx, R, rin: kerrIsco(a) };
}

function kerrRad(K, psi) {
  const x = ((psi + Math.PI) / (2 * Math.PI)) * KERR_N;
  const i0 = Math.floor(x);
  const f = x - i0;
  const R = K.R;
  return R[((i0 % KERR_N) + KERR_N) % KERR_N] * (1 - f) + R[(((i0 + 1) % KERR_N) + KERR_N) % KERR_N] * f;
}

// Fra billedet om det ikke-roterende hul (p, i M) til billedet om det roterende.
// Fotonringen |p| = BC lander præcis på Kerr-skyggens kant. Samme formel som i shaderen
function kerrMap(K, px, py, out) {
  const r = Math.hypot(px, py);
  const nx = r > 1e-6 ? px / r : 1;
  const ny = r > 1e-6 ? py / r : 0;
  const Rk = kerrRad(K, Math.atan2(ny, nx));
  if (r <= BH_BC) {
    out[0] = (K.cx * r) / BH_BC + (nx * r * Rk) / BH_BC;
    out[1] = (ny * r * Rk) / BH_BC;
  } else {
    const h = (BH_BC / r) * (BH_BC / r);
    out[0] = px + (K.cx + nx * (Rk - BH_BC)) * h;
    out[1] = py + ny * (Rk - BH_BC) * h;
  }
  return out;
}

function bhGeodesics() {
  if (BH_GEO) return BH_GEO;
  const W = 0.05; // tættere baner nær fotonringen
  const BMAX = 46; // stråler helt ud til skivens yderkant
  const X0 = Math.asinh(-BH_BC / W);
  const X1 = Math.asinh((BMAX - BH_BC) / W);
  const NB = 2800; // flere rækker: skarp gas helt ud til yderkanten
  const DPHI = 0.012;
  const NPH = Math.ceil((3 * Math.PI + 0.4) / DPHI) + 2;
  const table = new Float32Array(NB * NPH);
  const kEnd = new Int32Array(NB);
  const defl = new Float32Array(NB).fill(-1); // afbøjning for stråler der slipper væk (-1 = fanget)
  const SUB = 4;
  const h = DPHI / SUB;
  for (let i = 0; i < NB; i++) {
    const b = BH_BC + W * Math.sinh(X0 + ((X1 - X0) * i) / (NB - 1));
    let u = 0;
    let v = b > 1e-6 ? 1 / b : 1e6;
    const base = i * NPH;
    let k = 1;
    for (; k < NPH; k++) {
      for (let s = 0; s < SUB; s++) {
        // Runge-Kutta på lysets baneligning: u'' = -u + 3u^2
        const a1 = -u + 3 * u * u;
        const u2 = u + 0.5 * h * v, v2 = v + 0.5 * h * a1;
        const a2 = -u2 + 3 * u2 * u2;
        const u3 = u + 0.5 * h * v2, v3 = v + 0.5 * h * a2;
        const a3 = -u3 + 3 * u3 * u3;
        const u4 = u + h * v3, v4 = v + h * a3;
        const a4 = -u4 + 3 * u4 * u4;
        u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
        v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      }
      if (u <= 0) {
        // slap væk: find vinklen hvor u blev 0, og træk den lige vej (pi) fra
        const prev = table[base + k - 1];
        defl[i] = (k - 1 + prev / (prev - u)) * DPHI - Math.PI;
        break;
      }
      if (u >= 0.5) break; // faldt i hullet
      table[base + k] = u;
    }
    kEnd[i] = k - 1;
  }
  BH_GEO = { W, X0, invDX: (NB - 1) / (X1 - X0), NB, DPHI, NPH, table, kEnd, defl, BMAX };
  return BH_GEO;
}

// u = 1/r for en lysstråle med stødparameter b efter vinklen phi (-1 = findes ikke)
function bhU(geo, b, phi) {
  const xf = (Math.asinh((b - BH_BC) / geo.W) - geo.X0) * geo.invDX;
  let i0 = Math.floor(xf);
  if (i0 < 0) i0 = 0;
  else if (i0 > geo.NB - 2) i0 = geo.NB - 2;
  const fr = xf - i0;
  const kf = phi / geo.DPHI;
  const k0 = Math.floor(kf);
  const fk = kf - k0;
  const t = geo.table;
  let ua = -1;
  let ub = -1;
  if (k0 + 1 <= geo.kEnd[i0]) {
    const p = i0 * geo.NPH + k0;
    ua = t[p] + (t[p + 1] - t[p]) * fk;
  }
  if (k0 + 1 <= geo.kEnd[i0 + 1]) {
    const p = (i0 + 1) * geo.NPH + k0;
    ub = t[p] + (t[p + 1] - t[p]) * fk;
  }
  if (ua < 0) return ub;
  if (ub < 0) return ua;
  return ua + (ub - ua) * fr;
}

// Følg strålen bag punktet (X, Y) på himlen. Den kan krydse skiven op til tre
// gange: forfra, bagfra (buen over og under hullet) og rundt om fotonringen.
// Krydsningerne gemmes i hits, og antallet returneres.
function bhTrace(geo, X, Y, hits) {
  const b = Math.hypot(X, Y);
  const ca = b > 0 ? X / b : 1;
  const sa = b > 0 ? Y / b : 0;
  const s = Math.sin(BH_INC);
  const c = Math.cos(BH_INC);
  const phi0 = Math.atan2(c, -s * sa); // hvor strålen krydser skivens plan første gang
  let n = 0;
  for (let k = 0; k < 3; k++) {
    const phi = phi0 + k * Math.PI;
    const u = bhU(geo, b, phi);
    if (u < 0) break; // strålen er faldet i hullet eller fløjet væk
    if (u === 0) continue;
    const r = 1 / u;
    if (r < BH_RIN || r > BH_ROUT) continue;
    const h = hits[n++];
    h.r = r;
    h.psi = Math.atan2(-s * Math.cos(phi) + c * Math.sin(phi) * sa, Math.sin(phi) * ca);
    h.b = b;
    h.ca = ca;
  }
  return n;
}

// Hvor meget skiven skjuler det bag den: helt inde tæt på hullet, næsten
// gennemsigtig ved den svage yderkant (så der ikke kommer mørke hak)
function bhOpacity(r) {
  const e = (BH_ROUT - r) / (BH_ROUT * 0.4);
  return e >= 1 ? 1 : e * e * (3 - 2 * e);
}

// Sortlegeme-farver: rød-orange ved 1500 K, gylden ved 3500 K, hvid ved 6500 K
const BH_BB = (() => {
  const lut = new Float32Array(3 * 256);
  for (let i = 0; i < 256; i++) {
    const t = (1000 + (i / 255) * 6000) / 100;
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    lut[i * 3] = Math.max(0, Math.min(255, r)) / 255;
    lut[i * 3 + 1] = Math.max(0, Math.min(255, g)) / 255;
    lut[i * 3 + 2] = Math.max(0, Math.min(255, b)) / 255;
  }
  return lut;
})();

const BH_TAUMAX = Math.pow(36 / 49, 0.75) * Math.pow(1 / 7, 0.25);

// Lys fra skiven: varmere tæt på hullet, lysere på siden der kommer imod os
// (Doppler) og svagere/rødere pga. tyngdekraften. Giver lineær RGB.
function bhEmit(hit, out) {
  const r = hit.r;
  const x = BH_RIN / r;
  const tau = (Math.pow(x, 0.75) * Math.pow(1 - Math.sqrt(x), 0.25)) / BH_TAUMAX;
  const g = Math.sqrt(1 - 3 / r) / (1 + Math.pow(r, -1.5) * hit.b * Math.sin(BH_INC) * hit.ca);
  const T = BH_TPEAK * g * (0.3 + 0.7 * tau);
  let I = Math.pow(g, 2.2) * Math.pow(tau, 1.4);
  const e = (BH_ROUT - r) / (BH_ROUT * 0.4); // blød yderkant
  if (e < 1) I *= e * e * (3 - 2 * e);
  let ti = ((T - 1000) / 6000) * 255;
  ti = ti < 0 ? 0 : ti > 255 ? 255 : ti | 0;
  out[0] = I * BH_BB[ti * 3];
  out[1] = I * BH_BB[ti * 3 + 1];
  out[2] = I * BH_BB[ti * 3 + 2];
}

// Gassens struktur: lange lyse og mørke striber rundt om skiven, i flere
// skarpheder (mipmaps), så striber langt væk bliver bløde i stedet for at flimre
function bhTexture() {
  if (BH_TEX) return BH_TEX;
  const NP = BH_NPHI;
  const NR = BH_NR;
  const N = NR * NP;
  let seed = 20141107; // Interstellars premieredato
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const base = bhFbm([[4, 7, 1], [8, 15, 0.65], [16, 30, 0.42], [32, 60, 0.27], [64, 110, 0.17]], rand);
  let mean = 0;
  for (let i = 0; i < N; i++) {
    base[i] = Math.exp((base[i] - 0.5) * 5);
    mean += base[i];
  }
  mean /= N;
  const tex = new Float32Array(N * BH_MIPS);
  for (let i = 0; i < N; i++) tex[i] = base[i] / mean;
  // Blødere udgaver: kassefilter rundt om (med wrap) og udad
  const tmp = new Float32Array(N);
  for (let L = 1; L < BH_MIPS; L++) {
    const src = tex.subarray((L - 1) * N, L * N);
    const dst = tex.subarray(L * N, (L + 1) * N);
    const hw = 1 << (L - 1); // halv bredde
    for (let ri = 0; ri < NR; ri++) {
      const row = ri * NP;
      for (let pi = 0; pi < NP; pi++) {
        let s = 0;
        for (let d = -hw; d <= hw; d++) s += src[row + ((pi + d + NP) % NP)];
        tmp[row + pi] = s / (2 * hw + 1);
      }
    }
    for (let ri = 0; ri < NR; ri++) {
      for (let pi = 0; pi < NP; pi++) {
        let s = 0;
        for (let d = -hw; d <= hw; d++) {
          const rr = Math.min(NR - 1, Math.max(0, ri + d));
          s += tmp[rr * NP + pi];
        }
        dst[ri * NP + pi] = s / (2 * hw + 1);
      }
    }
  }
  let max = 0;
  for (let i = 0; i < tex.length; i++) if (tex[i] > max) max = tex[i];
  BH_TEX = { tex, N, max };
  return BH_TEX;
}

// Ét billede af hullet: et udsnit af himlen (i M) med p pixels pr. M.
// Bygges lidt ad gangen (build), og gassen animeres bagefter (frame).
class BHImage {
  constructor(p, x0, x1, y0, y1) {
    this.p = p;
    this.x0 = x0;
    this.x1 = x1;
    this.y0 = y0;
    this.y1 = y1;
    this.W = Math.max(1, Math.ceil((x1 - x0) * p));
    this.H = Math.max(1, Math.ceil((y1 - y0) * p));
    const n = this.W * this.H;
    this.img = new Uint8ClampedArray(n * 4);
    this.mask = new Uint8ClampedArray(n * 4); // sort, alfa = hvor meget der dækkes
    this.idx = new Int32Array(n); // pixel nr.
    this.ri = new Uint16Array(n); // tekstur-række + mipmap-niveau
    this.psi = new Float32Array(n); // vinkel rundt om skiven (i tekstur-punkter)
    this.lin = new Float32Array(n * 3); // lys før tone mapping
    this.count = 0;
    this.row = 0;
    this.done = false;
    this.prevR = new Float32Array(this.W).fill(NaN);
    this.prevP = new Float32Array(this.W);
    this.curR = new Float32Array(this.W).fill(NaN);
    this.curP = new Float32Array(this.W);
  }

  // Byg rækker indtil tidsbudgettet (ms) er brugt. Returnerer true når færdig.
  build(budgetMs) {
    if (this.done) return true;
    const geo = bhGeodesics();
    bhTexture();
    const end = performance.now() + budgetMs;
    while (this.row < this.H) {
      this.buildRow(geo, this.row++);
      if (performance.now() > end) break;
    }
    if (this.row >= this.H) this.finish();
    return this.done;
  }

  buildRow(geo, py) {
    const p = this.p;
    const W = this.W;
    const hitList = [{}, {}, {}];
    const c = [0, 0, 0];
    const kR = BH_NR / (BH_ROUT - BH_RIN);
    const kP = BH_NPHI / (2 * Math.PI);
    const Y = this.y1 - (py + 0.5) / p;
    for (let px = 0; px < W; px++) {
      const X = this.x0 + (px + 0.5) / p;
      const o = (py * W + px) * 4;
      this.img[o + 3] = 255;
      const bb = Math.abs(Math.hypot(X, Y) - BH_BC);
      const ss = bb < 0.2 ? 4 : bb < 0.6 ? 3 : bb < 1.6 ? 2 : 1; // ekstra prøver ved fotonringen
      let R = 0, G = 0, B = 0, hits = 0, rr = NaN, pp = 0, best = -1, cover = 0;
      for (let i = 0; i < ss; i++) {
        for (let j = 0; j < ss; j++) {
          const x = X + ((i + 0.5) / ss - 0.5) / p;
          const y = Y + ((j + 0.5) / ss - 0.5) / p;
          const nh = bhTrace(geo, x, y, hitList);
          let tr = 1; // hvor meget lys bagfra der stadig slipper igennem
          for (let q = 0; q < nh && tr > 0.01; q++) {
            const hq = hitList[q];
            bhEmit(hq, c);
            R += tr * c[0]; G += tr * c[1]; B += tr * c[2];
            const wq = tr * (c[0] + c[1] + c[2]);
            if (wq > best) { best = wq; rr = hq.r; pp = hq.psi; } // gassen der ses mest
            tr *= 1 - bhOpacity(hq.r);
          }
          // Stråler inden for skyggen ender i hullet: intet bagfra slipper igennem
          cover += Math.hypot(x, y) < BH_BC ? 1 : 1 - tr;
          if (nh) hits++;
        }
      }
      this.mask[o + 3] = (255 * cover) / (ss * ss);
      this.curR[px] = rr;
      this.curP[px] = pp;
      if (!hits) continue;
      // Hvor mange tekstur-punkter dækker én pixel? Vælg mipmap derefter
      let foot = 0;
      let nb = 0;
      for (const [r2, p2] of [[this.curR[px - 1], this.curP[px - 1]], [this.prevR[px], this.prevP[px]]]) {
        if (!(r2 === r2)) continue; // NaN = ingen nabo
        let dp = Math.abs(pp - p2);
        if (dp > Math.PI) dp = 2 * Math.PI - dp;
        foot = Math.max(foot, Math.abs(rr - r2) * kR, dp * kP * 0.5);
        nb++;
      }
      let lvl = nb ? Math.ceil(Math.log2(Math.max(1, foot))) : 2;
      if (ss > 1 && hits < ss * ss) lvl = Math.max(lvl, 2);
      if (lvl > BH_MIPS - 1) lvl = BH_MIPS - 1;
      const n = this.count++;
      this.idx[n] = o;
      let tr = ((rr - BH_RIN) * kR) | 0;
      if (tr > BH_NR - 1) tr = BH_NR - 1;
      this.ri[n] = lvl * BH_NR + tr;
      let ps = pp * kP;
      if (ps < 0) ps += BH_NPHI;
      this.psi[n] = ps;
      const k = BH_EXPO / (ss * ss);
      this.lin[n * 3] = R * k;
      this.lin[n * 3 + 1] = G * k;
      this.lin[n * 3 + 2] = B * k;
    }
    const t = this.prevR; this.prevR = this.curR; this.curR = t;
    const t2 = this.prevP; this.prevP = this.curP; this.curP = t2;
  }

  finish() {
    const n = this.count;
    this.idx = this.idx.slice(0, n);
    this.ri = this.ri.slice(0, n);
    this.psi = this.psi.slice(0, n);
    this.lin = this.lin.slice(0, n * 3);
    // Tone mapping-tabel: lyst bliver hvidt i stedet for at klippe
    const LS = 256;
    let maxLin = 0;
    for (let i = 0; i < this.lin.length; i++) {
      this.lin[i] *= LS;
      if (this.lin[i] > maxLin) maxLin = this.lin[i];
    }
    const size = Math.ceil(maxLin * BH_TEX.max) + 2;
    this.lut = new Uint8ClampedArray(size);
    for (let i = 0; i < size; i++) this.lut[i] = 255 * (1 - Math.exp(-i / LS));
    // Hastighed rundt for hver tekstur-række (Kepler: hurtigere tæt på hullet)
    this.speed = new Float32Array(BH_NR);
    for (let i = 0; i < BH_NR; i++) {
      const r = BH_RIN + ((i + 0.5) / BH_NR) * (BH_ROUT - BH_RIN);
      this.speed[i] = (BH_NPHI / BH_ORBIT) * Math.pow(BH_RIN / r, 1.5);
    }
    this.offA = new Float32Array(BH_NR * BH_MIPS);
    this.offB = new Float32Array(BH_NR * BH_MIPS);
    this.prevR = this.prevP = this.curR = this.curP = null;
    this.done = true;
  }

  // Gassen flyder rundt. To mønstre blandes og skiftes skiftevis ud, så
  // striberne aldrig bliver vredet til støj. t i sekunder.
  frame(t) {
    if (!this.done) return;
    const NP = BH_NPHI;
    const { tex, N } = BH_TEX;
    const ph = t / BH_FLOW;
    const cA = Math.floor(ph);
    const cB = Math.floor(ph + 0.5);
    const ta = ph - cA;
    const tb = ph + 0.5 - cB;
    const wA = 1 - Math.abs(1 - 2 * ta);
    const wB = 1 - wA;
    const jA = ((cA * 7919) % 1000) / 1000 * NP; // nyt udgangspunkt hver gang
    const jB = ((cB * 6271 + 500) % 1000) / 1000 * NP;
    for (let i = 0; i < BH_NR; i++) {
      const sA = (this.speed[i] * ta * BH_FLOW + jA) % NP;
      const sB = (this.speed[i] * tb * BH_FLOW + jB) % NP;
      for (let L = 0; L < BH_MIPS; L++) {
        // forskydning + startpunkt for rækken i den samlede tekstur
        this.offA[L * BH_NR + i] = NP - sA;
        this.offB[L * BH_NR + i] = NP - sB;
      }
    }
    const img = this.img;
    const lut = this.lut;
    const idx = this.idx;
    const riA = this.ri;
    const psi = this.psi;
    const lin = this.lin;
    const offA = this.offA;
    const offB = this.offB;
    for (let j = 0, n = this.count; j < n; j++) {
      const ri = riA[j];
      const rowBase = (ri / BH_NR | 0) * N + (ri % BH_NR) * NP;
      let ka = (psi[j] + offA[ri]) | 0;
      if (ka >= NP) ka -= NP;
      let kb = (psi[j] + offB[ri]) | 0;
      if (kb >= NP) kb -= NP;
      const m = wA * tex[rowBase + ka] + wB * tex[rowBase + kb];
      const o = idx[j];
      const l = j * 3;
      img[o] = lut[(lin[l] * m) | 0];
      img[o + 1] = lut[(lin[l + 1] * m) | 0];
      img[o + 2] = lut[(lin[l + 2] * m) | 0];
    }
  }
}

// Gas-mønster: summen af flere lag glat støj (fbm), der går rundt om skiven
// uden synlig samling. octs = [[celler rundt, celler udad, styrke], ...].
// Giver tal fra 0 til 1.
function bhFbm(octs, rand) {
  const NP = BH_NPHI;
  const NR = BH_NR;
  const out = new Float32Array(NR * NP);
  let ampSum = 0;
  for (const [np, nr, amp] of octs) {
    ampSum += amp;
    const grid = new Float32Array((nr + 2) * np);
    for (let i = 0; i < grid.length; i++) grid[i] = rand();
    for (let ri = 0; ri < NR; ri++) {
      const v = (ri / NR) * nr;
      const v0 = Math.floor(v);
      let fv = v - v0;
      fv = fv * fv * (3 - 2 * fv);
      for (let pi = 0; pi < NP; pi++) {
        const u = (pi / NP) * np;
        const u0 = Math.floor(u);
        let fu = u - u0;
        fu = fu * fu * (3 - 2 * fu);
        const u1 = (u0 + 1) % np;
        const a = grid[v0 * np + u0] + (grid[v0 * np + u1] - grid[v0 * np + u0]) * fu;
        const b = grid[(v0 + 1) * np + u0] + (grid[(v0 + 1) * np + u1] - grid[(v0 + 1) * np + u0]) * fu;
        out[ri * NP + pi] += amp * (a + (b - a) * fv);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= ampSum;
  return out;
}

// Tre gas-mønstre til grafikkortet, pakket i én tekstur:
// R = lange striber, G = klumper, B = fine tråde
function bhNoiseRGBA() {
  let seed = 19790101;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = [
    // Antal bølger ud gennem skiven er skaleret med skivens bredde (v3: 18 M, nu 30 M)
    bhFbm([[4, 13, 1], [8, 28, 0.65], [16, 56, 0.42], [32, 112, 0.27], [64, 206, 0.17]], rand),
    bhFbm([[16, 6, 1], [32, 13, 0.6], [64, 26, 0.4], [128, 52, 0.25]], rand),
    bhFbm([[24, 75, 1], [48, 150, 0.6], [96, 280, 0.4]], rand),
  ];
  const N = BH_NR * BH_NPHI;
  const data = new Uint8Array(N * 4);
  layers.forEach((L, c) => {
    // Samme kontrast i alle tre: middel 0,5 og spredning ca. 0,17
    let mean = 0;
    for (let i = 0; i < N; i++) mean += L[i];
    mean /= N;
    let v = 0;
    for (let i = 0; i < N; i++) v += (L[i] - mean) * (L[i] - mean);
    const sd = Math.sqrt(v / N) || 1;
    for (let i = 0; i < N; i++) {
      data[i * 4 + c] = Math.max(0, Math.min(255, Math.round(255 * (0.5 + ((L[i] - mean) / sd) * 0.17))));
    }
  });
  for (let i = 0; i < N; i++) data[i * 4 + 3] = 255;
  return data;
}

// Tilfældige tal i et 32 x 32 x 32 gitter (3D-tekstur), som går i ét i alle
// retninger. Giver stjernens kogende overflade under dannelsen uden sømme.
// R og G er to uafhængige mønstre
function bhCells3D() {
  let seed = 20261209;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = new Uint8Array(32 * 32 * 32 * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(rand() * 256);
  return data;
}

// ---------- GPU-renderer (WebGL2) ----------
// Tegner rummet og det sorte hul direkte på grafikkortet. Hver pixel følger
// sin egen lysstråle gennem en tyk, lysende gasskive, stjernehimlen bag hullet
// bøjes af tyngdekraften, og billedet får HDR-lys, filmisk glød og tone mapping.
// Virker WebGL2 ikke, bruges den gamle 2D-tegning i stedet.

const GL_VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const GL_HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 fragColor;
const float PI = 3.14159265359;
const float TAU = 6.28318530718;
uvec4 pcg4(uvec4 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return v;
}
vec4 hash4(vec2 p, float s) {
  return vec4(pcg4(uvec4(ivec4(ivec2(floor(p)), int(s), 1013)))) * (1.0 / 4294967295.0);
}
`;

function glSceneFS(geo) {
  const f = (x) => Number(x).toFixed(8);
  return GL_HEAD + `
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uScale;
uniform float uZoom;
uniform float uInc;
uniform float uTime;
uniform float uPx;
uniform vec3 uFlowA;
uniform vec3 uFlowB;
uniform vec4 uFlare[5];
uniform float uFlash;   // introen: lysglimt ved fotonringen, når skiven antændes
uniform vec4 uLens;     // lys stjerne bag hullet: position på himlen (M, i forhold til hullet), lysstyrke, størrelse (M)
uniform vec4 uGal;      // fjern spiralgalakse: position på himlen (M, i forhold til hullet), radius (M), lysstyrke
uniform vec4 uJet;      // jetstrålerne: længde (M, 0 = ingen), styrke, tid (s), lys i spidsen (mens de vokser)
uniform vec3 uWave;
uniform float uGlow;
uniform float uAz;     // kameraets vinkel rundt om hullet
uniform float uFlip;   // -1: kameraet er under skiven (billedet af skiven spejles lodret)
uniform vec2 uSkyOff;  // hvor meget himlen er drejet med kameraet (pixels)
uniform float uF;      // pixels pr. radian på himlen
uniform vec4 uStar;    // dannelsen: stjernens radius på himlen (0 = ingen stjerne), 1-2M/R, farvetemperatur (K), lysstyrke
uniform float uSpin;   // dannelsen: hvor langt stjernen har drejet (radianer)
uniform float uKerr;   // 1: hullet roterer (Kerr), 0: det roterer ikke
uniform vec2 uKC;      // Kerr-skyggens midte (M)
uniform vec4 uKR[16];  // Kerr-skyggens radius fra midten i 64 retninger (M)
uniform float uRin;    // skivens inderkant: det inderste stabile kredsløb (ISCO), M
uniform float uKa;     // hullets spin a (0-0,9)
uniform vec4 uForm;    // dannelsen af skiven: gassens forkant (M), varme 0-1, spiralarme 0-1, mængde 0-1
uniform float uFormT;  // sekunder siden gassen begyndte at falde ind
uniform highp sampler3D uCells; // 3D-mønster til stjernens overflade
uniform sampler2D uGeo;
uniform sampler2D uDefl;
uniform sampler2D uNoise;

const float BC = ${f(BH_BC)};
const float RIN = ${f(BH_RIN)};
const float ROUT = ${f(BH_ROUT)};
const float GW = ${f(geo.W)};
const float GX0 = ${f(geo.X0)};
const float GINV = ${f(geo.invDX)};
const float DPHI = ${f(geo.DPHI)};
const int NB = ${geo.NB};
const int NPH = ${geo.NPH};
const float TAUMAX = ${f(BH_TAUMAX)};
const float TPEAK = ${f(BH_TPEAK * 1.15)}; // lidt varmere end 2D-udgaven: ACES gør farverne mættede
const float ORBIT = ${f(BH_ORBIT)};
const float H0 = 0.02;   // skivens tykkelse i forhold til afstanden fra hullet
const float KLENS = 32.7; // hvor kraftigt stjernehimlen bøjes (Einstein-ring ca. 2,2 x skyggen)

struct Row { int i0; float fr; };

// Hvilke rækker i lysbane-tabellen hører til afstanden b fra midten
Row rowOf(float b) {
  float xf = clamp((asinh((b - BC) / GW) - GX0) * GINV, 0.0, float(NB) - 1.001);
  int i0 = int(xf);
  return Row(i0, xf - float(i0));
}
float rowU(int i, float kf) {
  int k0 = int(kf);
  if (k0 + 1 >= NPH) return -1.0;
  float a = texelFetch(uGeo, ivec2(k0, i), 0).r;
  float c = texelFetch(uGeo, ivec2(k0 + 1, i), 0).r;
  if (a < 0.0 || c < 0.0) return -1.0;
  return mix(a, c, kf - float(k0));
}
// 1/r for strålen efter at have drejet vinklen phi (-1 = strålen findes ikke længere)
float geoU(Row R, float phi) {
  float kf = phi / DPHI;
  float ua = rowU(R.i0, kf);
  float ub = rowU(R.i0 + 1, kf);
  if (ua < 0.0) return ub;
  if (ub < 0.0) return ua;
  return mix(ua, ub, R.fr);
}
// Hvor meget en stråle, der slipper væk, er blevet bøjet
float defl(float b) {
  if (b > ${f(geo.BMAX - 1)}) return 4.0 / b + 11.781 / (b * b);
  Row R = rowOf(b);
  float a = texelFetch(uDefl, ivec2(R.i0, 0), 0).r;
  float c = texelFetch(uDefl, ivec2(R.i0 + 1, 0), 0).r;
  if (a < 0.0) return c;
  if (c < 0.0) return a;
  return mix(a, c, R.fr);
}

// ---- Roterende hul (Kerr) ----
// Hvor meget pixlen er rykket vandret af Kerr-bøjningen. Lysets drejeimpuls om
// aksen læses af pixlens rigtige plads på skærmen (præcist i Kerr: xi = -alfa sin(i))
float kerrDX = 0.0;
// Skyggens radius i retningen psi fra skyggens midte
float kerrRad(float psi) {
  float x = (psi / TAU + 0.5) * 64.0;
  int i0 = int(floor(x));
  float f = x - float(i0);
  i0 = (i0 % 64 + 64) % 64;
  int i1 = (i0 + 1) % 64;
  return mix(uKR[i0 >> 2][i0 & 3], uKR[i1 >> 2][i1 & 3], f);
}
// Fra billedet om det ikke-roterende hul til billedet om det roterende: fotonringen
// |p| = BC lander på Kerr-skyggens kant, og forskydningen aftager som 1/r^2 udad
vec2 kerrMap(vec2 p) {
  float r = length(p);
  vec2 nn = r > 1e-5 ? p / r : vec2(1.0, 0.0);
  float Rk = kerrRad(atan(nn.y, nn.x));
  if (r <= BC) return uKC * (r / BC) + nn * (r * Rk / BC);
  float h = (BC / r) * (BC / r);
  return p + (uKC + nn * (Rk - BC)) * h;
}
// Den omvendte vej (hvilket punkt i det ikke-roterende billede ses i pixlen q):
// Newtons metode, 4 skridt (fejl under 1e-6 M)
vec2 kerrInv(vec2 q) {
  vec2 p = 2.0 * q - kerrMap(q);
  for (int i = 0; i < 4; i++) {
    vec2 g = kerrMap(p) - q;
    float e = 1e-3 * max(1.0, length(p));
    vec2 gx = (kerrMap(p + vec2(e, 0.0)) - q - g) / e;
    vec2 gy = (kerrMap(p + vec2(0.0, e)) - q - g) / e;
    float det = gx.x * gy.y - gy.x * gx.y;
    if (abs(det) < 1e-6) break;
    p -= vec2(gy.y * g.x - gy.x * g.y, gx.x * g.y - gx.y * g.x) / det;
  }
  return p;
}

// Sortlegeme-farve (lineær): rød-orange ved 1500 K, gylden ved 3500 K, hvid ved 6500 K
vec3 blackbody(float T) {
  float t = max(T, 800.0) / 100.0;
  vec3 c;
  c.r = t <= 66.0 ? 255.0 : 329.698727446 * pow(t - 60.0, -0.1332047592);
  c.g = t <= 66.0 ? 99.4708025861 * log(t) - 161.1195681661 : 288.1221695283 * pow(t - 60.0, -0.0755148492);
  c.b = t >= 66.0 ? 255.0 : (t <= 19.0 ? 0.0 : 138.5177312231 * log(t - 10.0) - 305.0447927307);
  return pow(clamp(c / 255.0, 0.0, 1.0), vec3(2.2));
}

// ---- Stjernehimmel ----
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = hash4(i, 5.0).x;
  float b = hash4(i + vec2(1.0, 0.0), 5.0).x;
  float c = hash4(i + vec2(0.0, 1.0), 5.0).x;
  float d = hash4(i + vec2(1.0, 1.0), 5.0).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
vec3 starTint(float h) {
  if (h < 0.08) return vec3(0.55, 0.66, 1.0);
  if (h < 0.25) return vec3(0.78, 0.85, 1.0);
  if (h < 0.62) return vec3(1.0, 0.96, 0.9);
  if (h < 0.86) return vec3(1.0, 0.84, 0.64);
  return vec3(1.0, 0.66, 0.42);
}
// Ét lag stjerner: én mulig stjerne pr. celle, med tilfældig plads, styrke og farve.
// foot = hvor mange himmel-pixels én skærmpixel dækker (linsning kan presse himlen sammen)
vec3 starLayer(vec2 p, float cell, float seed, float prob, float gain, float foot) {
  // Et helt antal celler hele vejen rundt, så himlen passer sammen efter 360°
  float NC = max(floor(TAU * uF / cell + 0.5), 1.0);
  vec2 cs = vec2(TAU * uF / NC, cell);
  vec2 g = p / cs;
  vec2 id = floor(g);
  vec2 f = g - id;
  vec2 dir = vec2(f.x < 0.5 ? -1.0 : 1.0, f.y < 0.5 ? -1.0 : 1.0);
  vec3 acc = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 cid = id + vec2(float(k & 1), float(k >> 1)) * dir;
    vec4 h = hash4(vec2(mod(cid.x, NC), cid.y), seed);
    if (h.w > prob) continue;
    vec2 sp = (cid + 0.1 + 0.8 * h.xy) * cs;
    float mag = pow(h.z, 9.0); // mange svage, få lysstærke
    float sig = (0.5 + 0.8 * mag) * uPx;
    float s2 = sig * sig + 0.22 * foot * foot;
    vec2 d = p - sp;
    float d2 = dot(d, d);
    float tw = 1.0 + 0.16 * sin(uTime * (0.6 + 2.0 * h.y) + h.x * 50.0) * step(0.75, h.y);
    vec3 c = starTint(fract(h.z * 7.31 + h.y * 3.7));
    acc += c * gain * (0.05 + 2.4 * mag) * tw * (sig * sig / s2) * exp(-0.5 * d2 / s2);
    acc += c * gain * mag * 0.035 * exp(-sqrt(d2) / (6.0 * uPx * sqrt(foot)));
  }
  return acc;
}
// Mælkevej-agtigt bånd med mørke støvbånd. Giver farve, og i .a hvor tæt båndet er
vec4 milkyWay(vec2 p) {
  // Båndet går hele vejen rundt om himlen og passer sammen efter 360°
  float sh = uRes.y / uF; // radianer pr. skærmhøjde
  float lon = (p.x - 0.5 * uRes.x) / uF;
  float lat = (p.y - 0.5 * uRes.y) / uF;
  float d = (lat - atan(0.42 * sin(lon))) / sh - 0.12; // afstand fra båndets midte (skærmhøjder)
  float band = exp(-d * d / (2.0 * 0.12 * 0.12));
  if (band < 0.01) return vec4(0.0);
  vec2 cl = vec2(cos(lon), sin(lon));
  float f1 = fbm(cl * (4.0 / sh + d * 8.0) + 3.1);
  float f2 = fbm(cl * (9.0 / sh + d * 18.0) + 11.7);
  float dust = smoothstep(0.45, 0.7, f2) * exp(-d * d / (2.0 * 0.05 * 0.05));
  float glow = band * (0.3 + 0.7 * f1) * (1.0 - 0.85 * dust);
  vec3 col = mix(vec3(0.42, 0.4, 0.62), vec3(0.95, 0.76, 0.58), f1);
  return vec4(col * glow * 0.03, band * (1.0 - 0.6 * dust));
}
// Himlen bag hullet, set gennem tyngdelinsen
vec3 sky(vec2 n, float b) {
  float dl = defl(b);
  float beta = b - KLENS * dl;
  float h = 0.75 / uScale;
  float b0 = max(b - h, BC + 0.002);
  float dd = (defl(b + h) - defl(b0)) / (b + h - b0);
  float foot = max(max(abs(1.0 - KLENS * dd), abs(beta) / max(b, 1e-4)), 1.0);
  vec2 src = n * beta * uScale; // i forhold til hullets midte
  // Gravitationsbølge: en krusning i rummet, der løber udad
  float rp = b * uScale - uWave.x;
  src += n * uWave.y * exp(-rp * rp / (uWave.z * uWave.z)) * sin(rp / (uWave.z * 0.3));
  vec2 off = uCenter - 0.5 * uRes;
  vec2 base = 0.5 * uRes + off + uSkyOff; // himlen drejer med kameraet
  vec3 c = vec3(0.005, 0.0035, 0.009); // svag violet tåge: rummet er aldrig helt dødt
  if (uLens.z > 0.0) {
    // Den lyse stjerne: står den lige bag hullet, når lyset frem ad mange veje
    // og danner en Einstein-ring. Pixlens fodaftryk på himlen glatter tynde buer
    vec2 sp = src / uScale - uLens.xy;
    float fp = 0.55 * foot / uScale;
    float sg2 = uLens.w * uLens.w + fp * fp;
    c += uLens.z * (uLens.w * uLens.w / sg2) * exp(-dot(sp, sp) / sg2) * vec3(0.84, 0.91, 1.0);
  }
  if (uGal.w > 0.0) {
    // En fjern spiralgalakse langt bag hullet. Tyngdelinsen bøjer dens lys til
    // lange buer, og står den lige bag hullet, bliver den til en Einstein-ring.
    // Linsen bevarer overfladens lysstyrke: buerne bliver længere, ikke lysere
    vec2 gp = src / uScale - uGal.xy;
    gp = vec2(0.80 * gp.x + 0.60 * gp.y, -0.60 * gp.x + 0.80 * gp.y); // drejet på himlen
    gp.y /= 0.45; // set skråt (hælder ca. 63 grader)
    float rg = length(gp) / uGal.z; // afstand fra midten i galaksens radier
    if (rg < 3.2) {
      float th = atan(gp.y, gp.x);
      float fpg = 0.55 * foot / uScale / uGal.z; // pixlens fodaftryk i galaksens radier
      float det = 1.0 / (1.0 + 5.0 * fpg); // fine detaljer toner ud, hvor billedet presses sammen
      float lr = log(rg + 0.03);
      float arm = pow(0.5 + 0.5 * cos(2.0 * th - 4.6 * lr), 4.0);
      float dust = pow(0.5 + 0.5 * cos(2.0 * th - 4.6 * lr + 0.8), 12.0);
      float knots = pow(0.5 + 0.5 * cos(23.0 * th + 9.0 * lr), 6.0) * arm;
      float dsk = exp(-rg / 0.32) * (0.3 + 1.1 * arm * det) * (1.0 - 0.7 * dust * det);
      float blg = exp(-rg / 0.055);
      c += uGal.w * (blg * vec3(1.0, 0.82, 0.58) * 2.4 + dsk * vec3(0.55, 0.66, 1.0) + knots * det * exp(-rg / 0.5) * vec3(1.0, 0.42, 0.5) * 0.35);
    }
  }
  vec4 mw = milkyWay(base + src * pow(uZoom, -0.01) - off * 0.01 + vec2(uTime * 0.15, 0.0));
  c += mw.rgb;
  float dens = 1.0 + 2.0 * mw.a;
  // lag: fjern -> nær. Fjerne stjerner står næsten stille, når man flytter
  // kameraet; nære flytter sig lidt mere (parallakse) og glider langsomt
  vec2 p0 = base + src * pow(uZoom, -0.00) - off * 0.015 + vec2(uTime * 0.25, 0.0);
  vec2 p1 = base + src * pow(uZoom, -0.03) - off * 0.04 + vec2(uTime * 0.6, 0.0);
  vec2 p2 = base + src * pow(uZoom, -0.07) - off * 0.08 + vec2(uTime * 1.3, 0.0);
  vec2 p3 = base + src * pow(uZoom, -0.14) - off * 0.14 + vec2(uTime * 2.6, 0.0);
  c += starLayer(p0, 9.0 * uPx, 11.0, 0.09 * dens, 0.1, foot);
  c += starLayer(p1, 22.0 * uPx, 23.0, 0.16 * dens, 0.3, foot);
  c += starLayer(p2, 60.0 * uPx, 37.0, 0.3, 0.8, foot);
  c += starLayer(p3, 170.0 * uPx, 53.0, 0.28, 2.4, foot);
  return c;
}

// Gassen et bestemt sted: lys (.rgb) og hvor tæt den er (.a = optisk dybde lodret igennem)
vec4 gasAt(float u, float phi, float hz, vec2 n, float s, float c, float bsx, float wnA, float wnB, float wn, float lod) {
  if (u < 1.0 / (ROUT * 1.25) || u > 1.0 / (uRin * 0.8)) return vec4(0.0);
  float r = 1.0 / u;
  float cp = cos(phi);
  float sp = sin(phi);
  float psi = atan(-s * cp + c * sp * n.y, sp * n.x) + uAz; // vinkel rundt om skiven
  float tv = (r - RIN) / (ROUT - RIN);
  float om = pow(RIN / r, 1.5) / ORBIT; // omgange pr. sekund (Kepler)
  float x0 = psi / TAU;
  vec2 uvA = vec2(x0 - om * uFlowA.x + uFlowA.y, tv + hz * 0.03);
  vec2 uvB = vec2(x0 - om * uFlowB.x + uFlowB.y, tv + hz * 0.03);
  // To mønstre blandes, og kontrasten holdes konstant (ingen "vejrtrækning")
  vec3 m = (wnA * (textureLod(uNoise, uvA, lod).rgb - 0.5) + wnB * (textureLod(uNoise, uvB, lod).rgb - 0.5)) * wn;
  float fl = 0.0; // varme pletter, der kredser med gassen og blusser op og dør ud
  for (int i = 0; i < 5; i++) {
    vec4 F = uFlare[i];
    float dp = mod(psi - F.y + PI, TAU) - PI;
    float dr = r - F.x;
    fl += F.z * exp(-dp * dp * 9.0 - dr * dr * 1.2);
  }
  float xr = uRin / r;
  float tau = pow(xr, 0.75) * pow(max(1.0 - sqrt(xr), 0.0), 0.25) / TAUMAX;
  // Doppler + tyngde-rødforskydning for gas i cirkelbane om et roterende hul
  // (Kerr; med a = 0 er det præcis Schwarzschild: sqrt(1 - 3/r) / (1 + r^-1.5 bsx))
  float r15 = r * sqrt(r);
  float g = sqrt(max(1.0 - 3.0 / r + 2.0 * uKa / r15, 0.02)) * r15 / (r15 + uKa) / max(1.0 + bsx / (r15 + uKa), 0.08);
  float edge = smoothstep(uRin * 0.8, uRin * 1.15, r) * (1.0 - smoothstep(ROUT * 0.45, ROUT * 1.2, r));
  float dens = edge * exp(2.2 * m.r + 1.4 * m.g + 0.8 * m.b);
  float temp = TPEAK * pow(g, 0.85) * (0.3 + 0.7 * tau) * (1.0 + 0.12 * m.g + 0.2 * fl);
  float lit = 1.0;
  if (uForm.w < 1.0 || uForm.y < 1.0 || uForm.z > 0.0) {
    // Introen: først er gassen kold og mørk og skjuler stjernerne bag sig.
    // Den drejer hurtigst inderst (Kepler), så den vikles op i spiralarme.
    // Så antændes den: en varmefront med en lysende kant løber udad fra inderkanten
    float fm = smoothstep(uForm.x - 1.5, uForm.x + 2.5, r) * uForm.w;
    float arm = 0.5 + 0.5 * cos(2.0 * (psi - TAU * om * uFormT) + 4.0 * log(r));
    float sp = fm * mix(1.0, 2.2 * arm * arm, uForm.z);
    float fr = uForm.y * 1.6; // frontens plads (0 = inderkanten, 1 = yderkanten)
    float heat = clamp((fr - tv) * 3.0, 0.0, 1.0);
    float rim = uForm.y > 0.0 ? exp(-(tv - fr) * (tv - fr) * 30.0) * (1.0 - uForm.y) : 0.0;
    dens *= sp;
    temp *= mix(0.42, 1.0, heat) * (1.0 + 0.3 * rim);
    lit = sp * (mix(0.015, 1.0, heat * heat) + 1.4 * rim);
  }
  vec3 em = blackbody(temp) * pow(g, 1.7) * pow(tau, 1.4) * exp(1.75 * m.r + 1.05 * m.g + 0.75 * m.b) * (1.0 + 1.5 * fl) * lit;
  // Yderkanten toner ud i lys, ikke kun i tæthed. Set fra kanten er gassen så tyk,
  // at selv den tynde gas yderst lyser fuldt, og så fik skiven en skarp kant.
  // Den bløde yderkant er et filmisk valg (en rigtig skive har ingen fast kant)
  em *= 1.0 - smoothstep(ROUT * 0.55, ROUT * 1.2, r);
  return vec4(em, mix(0.6, 3.0, tau) * dens); // tæt gas inderst, tyndere yderst
}

// ---- Gasskiven ----
// Følger strålen gennem den tykke skive op til tre gange (forfra, bagfra
// bøjet over/under hullet, og rundt om fotonringen). Lyset lægges sammen
// forfra og bagud, og gassen skjuler det, der ligger bag den.
// Giver lys i .rgb og hvor meget baggrund, der stadig kan ses, i .a
float erfA(float x) {
  float x2 = x * x;
  float e = sqrt(1.0 - exp(-x2 * (1.27324 + 0.147 * x2) / (1.0 + 0.147 * x2)));
  return x < 0.0 ? -e : e;
}

vec4 disk(vec2 q, float lod0, float lod1, float rc) {
  float b = length(q);
  vec2 n = q / max(b, 1e-5);
  float s = sin(uInc);
  float c = cos(uInc);
  Row R = rowOf(b);
  float phi0 = atan(c, -s * n.y);
  float Q = max(sqrt(c * c + s * s * n.y * n.y), 0.02);
  float w = min(3.0 * H0 / Q, 0.85);
  float bsx = (q.x + kerrDX) * s; // = b sin(i) n.x uden rotation
  float wnA = uFlowA.z;
  float wnB = uFlowB.z;
  float wn = inversesqrt(wnA * wnA + wnB * wnB);
  vec3 L = vec3(0.0);
  float T = 1.0;
  for (int k = 0; k < 3; k++) {
    float wk = k == 2 ? w * 0.5 : w;
    float lod = (k == 0 ? lod0 : lod1 + float(k - 1) * 1.5) + 0.8 + 2.0 * smoothstep(0.15, 0.85, wk);
    float phc = phi0 + float(k) * PI;
    // Gå skridtvis gennem gaslaget. Hvor stor en del af lagets tykkelse hvert
    // skridt dækker, regnes præcist (fejlfunktionen erf), så der hverken kommer
    // korn, striber eller sømme. Lige igennem: få skridt; langs kanten: mange
    float sig = 1.41421356 * H0 / Q;
    // Langt ude er gassen svag og blød, så der skal færre skridt til (sparer tid)
    float nsMax = mix(18.0, 10.0, smoothstep(9.0, 22.0, rc));
    int ns = int(clamp(wk / 0.045, 4.0, nsMax));
    float dphi = 2.0 * wk / float(ns);
    float ea = erfA(-wk / sig);
    bool ended = false;
    float rPrev = -1.0;
    for (int j = 0; j < 22; j++) {
      if (j >= ns) break;
      float pb = phc - wk + dphi * float(j + 1);
      float eb = erfA((pb - phc) / sig);
      float wv = 0.5 * (eb - ea); // dette skridts andel af gaslaget
      ea = eb;
      float phi = pb - 0.5 * dphi;
      if (phi <= 0.0 || wv < 1e-4) continue;
      float u = geoU(R, phi);
      if (u < 0.0) { ended = true; break; }
      float hz = Q * sin(phi - phc) / H0; // højde over skiven i skalahøjder
      // Ligger skridtene langt fra hinanden i gassen (skrå stråler langt ude i den
      // store skive), bruges en blødere udgave af mønstret, så der ikke kommer takker
      float rr = 1.0 / u;
      float lodS = rPrev > 0.0 ? log2(max(1.0, max(abs(rr - rPrev) * ${f(BH_NR / (BH_ROUT - BH_RIN))}, dphi * ${f(BH_NPHI / (2 * Math.PI) * 0.5)}))) : 0.0;
      rPrev = rr;
      vec4 g = gasAt(u, phi, hz, n, s, c, bsx, wnA, wnB, wn, max(lod, lodS));
      float a = 1.0 - exp(-g.a * wv / Q);
      L += T * a * g.rgb;
      T *= 1.0 - a;
      if (T < 0.004) break;
    }
    if (ended) break;
    if (T < 0.004) break;
  }
  return vec4(L, T);
}

// ---- Stjernen, der falder sammen (kun under dannelsen) ----
// Overfladen med kæmpe konvektionsceller (røde kæmpestjerner har kun få, enorme
// celler), mørkere ud mod kanten og med en farve, der følger temperaturen.
vec3 starSurface(vec2 n, float b) {
  float x = min(b / uStar.x, 1.0);
  float mu = sqrt(max(1.0 - x * x, 0.0)); // cos(vinklen ud fra overfladen)
  // Tyngdekraften bøjer lyset, så man ser mere end halvdelen af stjernen
  // (Beloborodovs tilnærmelse: 1 - cos(psi) = (1 - cos(alfa)) / (1 - 2M/R))
  float cpsi = clamp(1.0 - (1.0 - mu) / max(uStar.y, 0.02), -1.0, 1.0);
  vec3 P = vec3(n * sqrt(1.0 - cpsi * cpsi), cpsi);
  // Stjernen drejer om samme akse som skiven senere får
  float si = sin(uInc);
  float ci = cos(uInc);
  float lat = asin(clamp(P.y * si + P.z * ci, -1.0, 1.0));
  // Punktet på stjernen i stjernens egne koordinater, så mønstret drejer med den
  float lon = atan(P.y * ci - P.z * si, P.x) + uAz + uSpin;
  float rl = cos(lat);
  vec3 Q = vec3(rl * cos(lon), rl * sin(lon), sin(lat));
  // Cellerne koger: to mønstre blandes og skiftes skiftevis ud
  float ph = uTime / 4.0;
  float ta = fract(ph);
  float tb = fract(ph + 0.5);
  float wA = 1.0 - abs(1.0 - 2.0 * ta);
  float wB = 1.0 - wA;
  vec3 oA = fract(floor(ph) * vec3(0.618034, 0.414214, 0.732051)) * 32.0 + ta * vec3(0.3, 0.0, 0.2);
  vec3 oB = fract(floor(ph + 0.5) * vec3(0.618034, 0.414214, 0.732051) + 0.5) * 32.0 + tb * vec3(0.3, 0.0, 0.2);
  float cA = 0.0;
  float cB = 0.0;
  float amp = 0.62;
  float k = 2.3; // få, kæmpestore celler (som på Betelgeuse) og mindre ovenpå
  for (int i = 0; i < 3; i++) {
    vec3 pa = Q * k + oA;
    vec3 pb = Q * k + oB;
    vec3 fa = fract(pa);
    vec3 fb = fract(pb);
    // blød interpolation med grafikkortets egen filtrering
    cA += amp * (textureLod(uCells, (floor(pa) + fa * fa * (3.0 - 2.0 * fa) + 0.5) / 32.0, 0.0).r - 0.5);
    cB += amp * (textureLod(uCells, (floor(pb) + fb * fb * (3.0 - 2.0 * fb) + 0.5) / 32.0, 0.0).g - 0.5);
    k *= 2.2;
    amp *= 0.5;
  }
  // Jo mere sammenpresset stjernen er, jo mere udviskes mønstret (lyset bøjes rundt om den)
  float m = (wA * cA + wB * cB) * inversesqrt(wA * wA + wB * wB) * smoothstep(0.12, 0.45, uStar.y);
  float limb = 0.22 + 0.78 * pow(mu, 0.65); // kanten er køligere og mørkere
  // Til sidst kommer det sidste lys fra fotoner, der kredser tæt om fotonsfæren:
  // det ses som en svag ring i kanten af skyggen, der slukker
  float ring = 0.12 + 1.6 * pow(x, 8.0);
  limb = mix(ring, limb, smoothstep(0.04, 0.3, uStar.y));
  float T = uStar.z * (1.0 + 0.45 * m) * (0.82 + 0.18 * mu);
  return blackbody(T) * uStar.w * limb * exp(3.6 * m);
}

// Røde kæmpestjerner har en tynd, udstrakt atmosfære uden om selve overfladen.
// Den gløder svagt og forsvinder, når stjernen falder sammen
vec3 starAtmos(float b) {
  float h = (b - uStar.x) / (0.16 * uStar.x);
  return blackbody(uStar.z * 0.8) * uStar.w * 0.22 * exp(-h) * smoothstep(0.55, 0.8, uStar.y);
}

// ---- Jetstrålerne ----
// To smalle stråler af plasma skydes ud langs hullets akse med 78 % af lysets
// fart (Lorentz-faktor 1,6), som fra hullet i galaksen M87. Strålen, der peger mod
// kameraet, lyser op (Doppler: lysstyrken går som D^(2+alfa), alfa = 0,7), og den
// modsatte dæmpes. Strålen udvider sig parabolsk (bredde ~ roden af afstanden),
// lyser mest i kanten, har snoede tråde og knuder, der flyver udad.
// Tilnærmelse: lysstrålerne regnes som rette linjer, og delen bag hullet bøjes med
// tynd-linse-formlen (samme afbøjning som stjernehimlen). Tæt på hullet passer det
// ikke, så strålen toner frem fra ca. 2 M og opad. Former og mønstre er filmiske.
const float JG = 1.6;
const float JSAT = 1.0; // loft for jetstrålens lys (før tone-mapping)
const float JB = 0.7806247;
vec3 jetAt(vec3 P, float s, float c) {
  float h = P.y * s + P.z * c; // højde langs aksen (+ = strålen på kameraets side)
  float ah = abs(h);
  if (ah > uJet.x + 6.0 || ah < 1.2) return vec3(0.0);
  vec3 R = P - h * vec3(0.0, s, c);
  float rj = 0.6 + 0.42 * sqrt(ah); // strålens radius (M)
  float head = uJet.w * exp(-pow((ah - uJet.x) / (1.0 + 0.03 * uJet.x), 2.0));
  float rh = rj * (1.0 + 0.5 * head);
  float x = length(R) / rh;
  if (x > 1.7) return vec3(0.0);
  float ph = atan(dot(R, vec3(0.0, c, -s)), R.x) + uAz * sign(h);
  float lh = log(ah);
  // kappe (lyser mest i kanten) + svag kerne
  float prof = (exp(-pow((x - 0.7) / 0.3, 2.0)) + 0.4 * exp(-x * x / 0.1)) * smoothstep(1.7, 1.05, x);
  // snoede tråde, viklet tættere længere ude
  float hel = 0.62 + 0.38 * cos(2.0 * ph - 7.0 * lh + 0.9 * uJet.z * sign(h));
  // knuder, der flyver udad
  float kp = 0.5 + 0.5 * cos(TAU * (2.4 * lh - 0.22 * uJet.z));
  float kn = 0.45 + 0.9 * kp * kp * kp;
  float fall = pow(ah / 6.0, -1.15) * smoothstep(5.0, 13.0, ah) * smoothstep(uJet.x + 4.0, uJet.x - 2.0, ah);
  float D = 1.0 / (JG * (1.0 - JB * sign(h) * c));
  float boost = pow(D, 2.7);
  boost = boost / (1.0 + boost / 4.0); // blødt loft, når strålen peger lige mod kameraet
  vec3 tint = mix(vec3(0.2, 0.3, 1.0), vec3(0.66, 0.82, 1.0), clamp(0.45 * D, 0.0, 1.0));
  tint = mix(tint, vec3(0.9, 0.92, 1.0), exp(-ah / 9.0)); // hvidest ved roden
  return tint * (prof * hel * kn * fall + 0.8 * head * exp(-x * x) * smoothstep(5.0, 13.0, ah)) * boost;
}
// Lægger lyset sammen langs ét stykke [seg.x, seg.y] af sigtelinjen.
// Skridtene er så korte, at strålen er godt dækket, hvor den er smallest
// (stykket ligger på én side af hullet, så det smalleste sted er et endepunkt)
vec3 jetRun(vec3 O, vec3 Dv, vec2 seg, float s, float c, float T, float far, float share) {
  if (seg.y <= seg.x) return vec3(0.0);
  vec3 A = vec3(0.0, s, c);
  float hsa = dot(O + seg.x * Dv, A);
  float hsb = dot(O + seg.y * Dv, A);
  // Ligger hele stykket bag gasskiven, og er skiven her næsten uigennemsigtig,
  // kan intet af lyset ses: spring det over (sparer meget set oppefra)
  if ((far > 0.5 || max(hsa, hsb) < 0.0) && T < 0.02) return vec3(0.0);
  float ha = abs(hsa);
  float hb = abs(hsb);
  // stram ind: strålen er ikke bredere end dens radius ved stykkets højeste punkt
  float rbl = (0.6 + 0.42 * sqrt(max(ha, hb))) * (1.0 + 0.5 * uJet.w) * 1.7;
  float da = dot(Dv, A);
  float oa = dot(O, A);
  float qa = dot(Dv, Dv) - da * da;
  float qb = 2.0 * (dot(O, Dv) - oa * da);
  float qc = dot(O, O) - oa * oa - rbl * rbl;
  float disc = qb * qb - 4.0 * qa * qc;
  if (qa > 1e-6) {
    if (disc <= 0.0) return vec3(0.0);
    float sq = sqrt(disc);
    seg = vec2(max(seg.x, (-qb - sq) / (2.0 * qa)), min(seg.y, (-qb + sq) / (2.0 * qa)));
  }
  float len = seg.y - seg.x;
  if (len <= 0.0) return vec3(0.0);
  float hmin = min(abs(dot(O + seg.x * Dv, A)), abs(dot(O + seg.y * Dv, A)));
  float rmin = (0.6 + 0.42 * sqrt(max(hmin, 5.0))) * length(Dv);
  int ns = int(clamp(len / (0.2 * rmin), 6.0, max(6.0, 56.0 * share)));
  float dt = len / float(ns);
  // midtpunkter: skridtene er korte nok til, at der hverken kommer striber eller korn
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 56; i++) {
    if (i >= ns) break;
    vec3 P = O + (seg.x + (float(i) + 0.5) * dt) * Dv;
    float h = dot(P, A);
    float wv = (far > 0.5 || h < 0.0) ? T : 1.0;
    acc += wv * jetAt(P, s, c);
  }
  return acc * dt;
}
// Følger én ret stråle P(t) = O + t * Dv gennem jetten, for t mellem ta og tb.
// Delen bag gasskiven eller bag hullet dæmpes med skivens gennemsigtighed T
vec3 jetSeg(vec3 O, vec3 Dv, float ta, float tb, float s, float c, float T, float far) {
  vec3 A = vec3(0.0, s, c);
  float rb = (0.6 + 0.42 * sqrt(uJet.x + 6.0)) * (1.0 + 0.5 * uJet.w) * 1.7;
  float da = dot(Dv, A);
  float oa = dot(O, A);
  float qa = dot(Dv, Dv) - da * da;
  float qb = 2.0 * (dot(O, Dv) - oa * da);
  float qc = dot(O, O) - oa * oa - rb * rb;
  float disc = qb * qb - 4.0 * qa * qc;
  if (disc <= 0.0 || qa < 1e-6) return vec3(0.0);
  float sq = sqrt(disc);
  ta = max(ta, (-qb - sq) / (2.0 * qa));
  tb = min(tb, (-qb + sq) / (2.0 * qa));
  // og kun så langt ud ad aksen, som strålen er nået
  float hm = uJet.x + 6.0;
  if (abs(da) > 1e-4) {
    float t1 = (-hm - oa) / da;
    float t2 = (hm - oa) / da;
    ta = max(ta, min(t1, t2));
    tb = min(tb, max(t1, t2));
  }
  if (tb <= ta) return vec3(0.0);
  // Under 5 M fra hullet lyser strålen ikke (den toner frem fra 5 M), så det
  // stykke springes over, og skridtene bruges, hvor der er lys
  float tm0 = tb, tm1 = tb;
  if (abs(da) > 1e-4) {
    float u1 = (5.0 - oa) / da;
    float u2 = (-5.0 - oa) / da;
    tm0 = min(u1, u2);
    tm1 = max(u1, u2);
  } else if (abs(oa) < 5.0) {
    return vec3(0.0);
  }
  vec2 seg0 = vec2(ta, min(tb, tm0));
  vec2 seg1 = vec2(max(ta, tm1), tb);
  float l0 = max(seg0.y - seg0.x, 0.0);
  float l1 = max(seg1.y - seg1.x, 0.0);
  return jetRun(O, Dv, seg0, s, c, T, far, l0 / max(l0 + l1, 1e-4))
       + jetRun(O, Dv, seg1, s, c, T, far, l1 / max(l0 + l1, 1e-4));
}
vec3 jets(vec2 q, float b, vec2 n, float s, float c, float T) {
  // hurtigt nej: langt fra aksen (og uden for den stærke linsning) er der ingen jet
  float rb = (0.6 + 0.42 * sqrt(uJet.x + 6.0)) * (1.0 + 0.5 * uJet.w) * 1.7;
  if (abs(q.x) > rb + 1.0 && b > 16.0) return vec3(0.0);
  vec3 O = vec3(q, 0.0);
  vec3 J = jetSeg(O, vec3(0.0, 0.0, 1.0), 0.0, 400.0, s, c, T, 0.0); // foran hullet
  if (b > BC * 1.01) {
    // bag hullet: strålen er bøjet ind mod hullet med vinklen defl(b)
    float dl = min(defl(b), 2.0);
    J += jetSeg(O, vec3(-n * dl, 1.0), -400.0, 0.0, s, c, T, 1.0);
  }
  J *= uJet.y;
  // mætning: ses strålen næsten langs aksen, lægges meget lys oven i hinanden.
  // Rigtige jetstråler er uigennemsigtige ved roden (selvabsorption), så lyset
  // mættes blødt i stedet for at brænde ud til en hvid klat (tilnærmelse)
  float L = dot(J, vec3(0.2126, 0.7152, 0.0722));
  if (L > 1e-5) J *= JSAT * (1.0 - exp(-L / JSAT)) / L;
  return J;
}

float wrapFw(float a) {
  return min(fwidth(a), fwidth(mod(a + PI, TAU)));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 q = (px - uCenter) / uScale;
  // Roterende hul: find punktet i billedet om det ikke-roterende hul, der ses her
  // (langt ude, over 70 M, er forskellen under en pixel)
  if (uKerr > 0.5 && dot(q, q) < 4900.0) {
    vec2 qk = q;
    q = kerrInv(q);
    kerrDX = qk.x - q.x;
  }
  float b = length(q);
  vec2 n = q / max(b, 1e-5);
  // Under skiven ser den ud som oppefra, bare spejlet lodret
  vec2 qd = vec2(q.x, q.y * uFlip);
  vec2 nd = vec2(n.x, n.y * uFlip);
  float s = sin(uInc);
  float c = cos(uInc);
  // Hvor skarp gas-teksturen skal være: hvor hurtigt skivens koordinater
  // ændrer sig fra pixel til pixel (ellers flimrer striber langt væk)
  Row R = rowOf(b);
  float phi0 = atan(c, -s * nd.y);
  float r0 = 1.0 / max(geoU(R, max(phi0, 1e-3)), 0.02);
  float r1 = 1.0 / max(geoU(R, phi0 + PI), 0.02);
  float p0 = atan(-s * cos(phi0) + c * sin(phi0) * nd.y, sin(phi0) * nd.x);
  float p1 = atan(s * cos(phi0) - c * sin(phi0) * nd.y, -sin(phi0) * nd.x);
  float kR = ${f(BH_NR)} / (ROUT - RIN);
  float kP = ${f(BH_NPHI)} / TAU;
  float lod0 = min(log2(max(1.0, max(fwidth(r0) * kR, wrapFw(p0) * kP * 0.5))), 6.0);
  float lod1 = min(log2(max(1.0, max(fwidth(r1) * kR, wrapFw(p1) * kP * 0.5))), 6.0);

  vec3 L = vec3(0.0);
  float T = 1.0;
  // Hurtigt nej: krydser strålen skivens plan (første og anden gang) langt uden
  // for gassen, kan den ikke ramme skiven, og pixlen springes over.
  // Gaslaget er tykt: set fra kanten går strålen gennem gas i et bredt stykke
  // omkring krydset (samme bredde som i disk()). Derfor tjekkes også enderne af
  // det stykke, og om strålens nærmeste punkt ligger i det. Ellers blev gassen
  // skåret af i en firkant, når man så skiven fra kanten
  float Qm = max(sqrt(c * c + s * s * nd.y * nd.y), 0.02);
  float wm = min(3.0 * H0 / Qm, 0.85);
  float rA = 1.0 / max(geoU(R, max(phi0 - wm, 1e-3)), 0.02);
  float rB = 1.0 / max(geoU(R, phi0 + wm), 0.02);
  float rC = 1.0 / max(geoU(R, phi0 + PI - wm), 0.02);
  // (lyset bøjes, så det nærmeste punkt ligger lidt efter 90 grader: lidt ekstra plads)
  bool spans = abs(phi0 - 1.5707963) < wm + 0.25;
  bool nearDisk = b < 12.0 || spans || min(min(r0, r1), min(min(rA, rB), rC)) < ROUT * 1.3;
  if (b < ROUT * 1.3 && uForm.w > 0.0 && nearDisk) {
    if (abs(b - BC) < 0.7) {
      // Ved fotonringen er detaljerne finere end en pixel: otte stråler pr. pixel,
      // spredt i en spiral, der drejes lidt fra pixel til pixel (ingen prikker)
      vec4 acc = vec4(0.0);
      float rot = TAU * fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715))));
      for (int i = 0; i < 8; i++) {
        float fi = float(i) + 0.5;
        float an = rot + 2.39996323 * fi;
        vec2 o = 0.62 * sqrt(fi / 8.0) * vec2(cos(an), sin(an));
        acc += disk(qd + o / uScale, lod0 + 1.0, lod1 + 1.0, 0.0);
      }
      acc *= 0.125;
      L = acc.rgb;
      T = acc.a;
    } else {
      vec4 d = disk(qd, lod0, lod1, min(r0, r1));
      L = d.rgb;
      T = d.a;
    }
  }
  float e = 1.0 / uScale;
  float bOcc = max(BC, uStar.x); // skyggen, eller stjernen mens hullet dannes
  float skyW = smoothstep(bOcc - e, bOcc + e, b); // inden for: intet lys fra himlen
  vec3 S = skyW > 0.0 ? sky(n, b) : vec3(0.0);
  vec3 col = L * uGlow + T * skyW * S;
  if (uJet.x > 0.0) col += jets(qd, b, nd, s, c, T);
  if (uFlash > 0.0) {
    // Antændelsen: lyset blusser op ved fotonringen og breder sig som et skær
    float dr = (b - BC) * uScale / max(6.0, 0.06 * uScale);
    col += uFlash * (vec3(1.0, 0.84, 0.64) * 2.6 * exp(-dr * dr) + vec3(1.0, 0.6, 0.36) * 0.18 * exp(-max(b - BC, 0.0) / 2.5) * skyW);
  }
  if (uStar.x > 0.0) {
    if (skyW < 1.0) col += T * (1.0 - skyW) * starSurface(nd, b);
    if (b < uStar.x * 2.5) col += T * skyW * starAtmos(b);
  }
  fragColor = vec4(col, 1.0);
}`;
}

// Glød, trin 1: halv størrelse. Første gang tages kun de lyseste dele med
const GL_DOWN = GL_HEAD + `
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform vec2 uOut;
uniform float uPre;
void main() {
  vec2 uv = gl_FragCoord.xy / uOut;
  vec2 h = uTexel;
  vec3 c = texture(uSrc, uv).rgb * 4.0;
  c += texture(uSrc, uv - h).rgb;
  c += texture(uSrc, uv + h).rgb;
  c += texture(uSrc, uv + vec2(h.x, -h.y)).rgb;
  c += texture(uSrc, uv - vec2(h.x, -h.y)).rgb;
  c *= 0.125;
  if (uPre > 0.5) {
    float br = max(c.r, max(c.g, c.b));
    float knee = 0.35;
    float soft = clamp(br - 0.6 + knee, 0.0, 2.0 * knee);
    soft = soft * soft / (4.0 * knee + 1e-5);
    c *= max(soft, br - 0.6) / max(br, 1e-5);
  }
  fragColor = vec4(c, 1.0);
}`;

// Glød, trin 2: forstør igen og læg oveni (blødt filter)
const GL_UP = GL_HEAD + `
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform vec2 uOut;
void main() {
  vec2 uv = gl_FragCoord.xy / uOut;
  vec2 h = uTexel;
  vec3 c = texture(uSrc, uv + vec2(-2.0 * h.x, 0.0)).rgb;
  c += texture(uSrc, uv + vec2(-h.x, h.y)).rgb * 2.0;
  c += texture(uSrc, uv + vec2(0.0, 2.0 * h.y)).rgb;
  c += texture(uSrc, uv + vec2(h.x, h.y)).rgb * 2.0;
  c += texture(uSrc, uv + vec2(2.0 * h.x, 0.0)).rgb;
  c += texture(uSrc, uv + vec2(h.x, -h.y)).rgb * 2.0;
  c += texture(uSrc, uv + vec2(0.0, -2.0 * h.y)).rgb;
  c += texture(uSrc, uv + vec2(-h.x, -h.y)).rgb * 2.0;
  fragColor = vec4(c / 12.0, 1.0);
}`;

// Til sidst: glød oveni, eksponering, filmisk tone mapping (ACES), mørk vignet
const GL_COMP = GL_HEAD + `
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uExposure;
uniform float uBloomAmt;
uniform float uTime;
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 hdr = (texture(uScene, uv).rgb + uBloomAmt * texture(uBloom, uv).rgb) * uExposure;
  // ACES på hver farve for sig gør det lyseste hvidt. Det meste af billedet
  // tone-mappes i stedet efter lysstyrken alene, så det lyse forbliver gyldent
  vec3 a = aces(hdr);
  float lum = dot(hdr, vec3(0.2126, 0.7152, 0.0722));
  vec3 b = clamp(hdr * (aces(vec3(lum)).x / max(lum, 1e-5)), 0.0, 1.0);
  vec3 col = mix(a, b, 0.8);
  vec2 v = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - 0.72 * smoothstep(0.35, 1.05, length(v)); // mørk vignet: kanterne forsvinder i mørke
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash4(gl_FragCoord.xy, floor(fract(uTime) * 60.0)).x - 0.5) * (1.5 / 255.0); // korn mod striber i mørket
  fragColor = vec4(col, 1.0);
}`;

class GalaxyGL {
  constructor(canvas) {
    this.canvas = canvas;
    this.ok = false;
    this.rs = 1; // renderskala: sænkes automatisk, hvis computeren har svært ved det
    this.dtSum = 0;
    this.dtN = 0;
    this.calm = 0;
    this.W = 0;
    this.H = 0;
    try {
      this.init();
      this.ok = true;
    } catch (e) {
      console.warn("Event Horizon: WebGL2 is not available, using 2D drawing", e);
      this.dispose();
    }
  }

  init() {
    const gl = this.canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, powerPreference: "high-performance",
    });
    if (!gl) throw new Error("ingen WebGL2");
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("kan ikke tegne i HDR");
    this.gl = gl;
    const geo = bhGeodesics();
    this.progScene = this.program(glSceneFS(geo));
    this.progDown = this.program(GL_DOWN);
    this.progUp = this.program(GL_UP);
    this.progComp = this.program(GL_COMP);

    // Lysbane-tabellen: -1 hvor strålen er faldet i hullet eller fløjet væk
    const tab = new Float32Array(geo.NB * geo.NPH).fill(-1);
    for (let i = 0; i < geo.NB; i++) {
      const o = i * geo.NPH;
      for (let k = 0; k <= geo.kEnd[i]; k++) tab[o + k] = geo.table[o + k];
    }
    this.texGeo = this.texture(geo.NPH, geo.NB, gl.R32F, gl.RED, gl.FLOAT, tab, gl.NEAREST);
    this.texDefl = this.texture(geo.NB, 1, gl.R32F, gl.RED, gl.FLOAT, geo.defl, gl.NEAREST);
    // 3D-mønster til stjernens overflade under dannelsen
    this.texCells = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, this.texCells);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, bhCells3D());
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const wr of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wr, gl.REPEAT);
    this.texNoise = this.texture(BH_NPHI, BH_NR, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bhNoiseRGBA(), gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
    gl.generateMipmap(gl.TEXTURE_2D);
    // Prøv at tegne i HDR én gang, så vi ved, at det virker
    const test = this.target(8, 8);
    this.freeTarget(test);
  }

  program(fs) {
    const gl = this.gl;
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, GL_VS));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  }

  texture(w, h, internal, format, type, data, filter, wrapS) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  target(w, h) {
    const gl = this.gl;
    const t = this.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const okFb = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!okFb) throw new Error("kan ikke tegne i HDR-tekstur");
    return { t, f, w, h };
  }

  freeTarget(tg) {
    if (!tg) return;
    this.gl.deleteTexture(tg.t);
    this.gl.deleteFramebuffer(tg.f);
  }

  // Sørg for at lærred og mellem-billeder passer til størrelsen
  resize(cssW, cssH, dpr) {
    const k = Math.min(dpr || 1, this.qual().dpr) * this.rs;
    const W = Math.max(16, Math.round(cssW * k));
    const H = Math.max(16, Math.round(cssH * k));
    if (W === this.W && H === this.H) return;
    this.W = W;
    this.H = H;
    this.canvas.width = W;
    this.canvas.height = H;
    this.freeTarget(this.scene);
    (this.levels || []).forEach((l) => this.freeTarget(l));
    this.scene = this.target(W, H);
    this.levels = [];
    let w = W;
    let h = H;
    while (this.levels.length < 6 && w > 8 && h > 8) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      this.levels.push(this.target(w, h));
    }
  }

  // Grænser for renderskalaen ved hver kvalitet (indstillingen "Kvalitet").
  // lo/hi: laveste/højeste skala, dpr: højeste antal pixels pr. CSS-pixel
  qual() {
    const Q = {
      low: { lo: 0.3, hi: 0.5, dpr: 1 },
      medium: { lo: 0.4, hi: 0.75, dpr: 2 },
      high: { lo: 0.6, hi: 1, dpr: 2 },
      auto: { lo: 0.45, hi: 1, dpr: 2 },
    };
    return Q[this.quality] || Q.auto;
  }

  // Hvis billedet hakker, tegnes der i lidt lavere opløsning (og omvendt)
  adapt(dt, cssW, cssH, dpr) {
    const q = this.qual();
    if (this.rsMax === undefined || this.qKey !== this.quality) {
      // Første billede, eller kvaliteten er ændret: start fra et gæt ud fra skærmens størrelse
      const px = cssW * cssH * Math.pow(Math.min(dpr || 1, q.dpr), 2);
      this.qKey = this.quality;
      this.rsMax = q.hi;
      this.rs = Math.max(q.lo, Math.min(q.hi, Math.sqrt(2.4e6 / Math.max(1, px))));
      this.dtSum = 0;
      this.dtN = 0;
      this.calm = 0;
    }
    // Over 3 sekunder: fanen var skjult e.l. Ellers tæller også meget langsomme
    // billeder med, så en svag computer også får sænket opløsningen
    if (!(dt > 0) || dt > 3000) return;
    this.dtSum += dt;
    this.dtN++;
    if (this.dtSum < 1000) return; // målt hvert sekund, så et pludseligt travlt øjeblik fanges hurtigt
    const avg = this.dtSum / this.dtN;
    this.dtSum = 0;
    this.dtN = 0;
    if (avg > 25 && this.rs > q.lo) {
      this.rs = Math.max(q.lo, this.rs * (avg > 40 ? 0.72 : 0.82)); // meget langsomt: større skridt ned
      this.calm = 0;
    } else if (avg < 18 && this.rs < this.rsMax) {
      if (++this.calm >= 3) {
        this.rs = Math.min(this.rsMax, this.rs * 1.1);
        this.calm = 0;
      }
    } else {
      this.calm = 0;
    }
  }

  draw(prog, target, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, target ? target.w : this.W, target ? target.h : this.H);
    gl.useProgram(prog.p);
    setup(prog.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  bind(unit, tex, loc) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc, unit);
  }

  // p: cssW, cssH, dpr, dt, cx, cy (hullets midte i CSS-px), scale (CSS-px pr. M),
  //    zoom, time (sekunder, står stille på pause), wave [radius, styrke, bredde], glow
  render(p) {
    const gl = this.gl;
    if (!this.ok || gl.isContextLost()) return;
    this.adapt(p.dt, p.cssW, p.cssH, p.dpr);
    this.resize(p.cssW, p.cssH, p.dpr);
    const k = this.W / p.cssW;
    const t = p.time;

    // Gassen flyder: to mønstre blandes og skiftes skiftevis ud. Kontrasten
    // holdes konstant, så skiven ikke "trækker vejret"
    const ph = t / BH_FLOW;
    const cA = Math.floor(ph);
    const cB = Math.floor(ph + 0.5);
    const ta = ph - cA;
    const tb = ph + 0.5 - cB;
    const wA = 1 - Math.abs(1 - 2 * ta);
    const frac = (x) => x - Math.floor(x);
    const flowA = [ta * BH_FLOW, frac(cA * 0.618034), wA];
    const flowB = [tb * BH_FLOW, frac(cB * 0.618034 + 0.5), 1 - wA];

    // Varme pletter: blusser op, kredser hurtigt med gassen tæt på hullet og
    // dør ud igen. Den slags pletter er set om hullet midt i Mælkevejen (Sgr A*)
    const flares = new Float32Array(20);
    const rnd = (x) => frac(Math.sin(x * 12.9898) * 43758.5453);
    [11, 14, 17, 23, 29].forEach((P, i) => {
      const tt = t + i * 7;
      const cyc = Math.floor(tt / P);
      const f = tt / P - cyc;
      const rf = 5.0 + 6.5 * rnd(cyc * 3.1 + i * 7.7);
      const om = Math.pow(BH_RIN / rf, 1.5) / BH_ORBIT;
      const psi = rnd(cyc * 5.3 + i * 1.9) * Math.PI * 2 + Math.PI * 2 * om * f * P;
      const env = f < 0.7 ? Math.pow(Math.sin((Math.PI * f) / 0.7), 2) : 0;
      flares.set([rf, psi, env * (0.45 + 0.55 * rnd(cyc * 9.7 + i)), 0], i * 4);
    });

    // Kameraets vinkel. Under skiven (over 90°) tegnes den som oppefra og spejles
    let inc = p.inc === undefined ? BH_INC : p.inc;
    let flip = 1;
    if (inc > Math.PI / 2) {
      inc = Math.PI - inc;
      flip = -1;
    }
    const sky = p.skyOff || [0, 0];
    const wave = p.wave || [0, 0, 1];
    const fm = p.form; // dannelsen af hullet (null = færdigt hul)

    this.draw(this.progScene, this.scene, (u) => {
      gl.uniform2f(u.uRes, this.W, this.H);
      gl.uniform2f(u.uCenter, p.cx * k, this.H - p.cy * k);
      gl.uniform1f(u.uScale, p.scale * k);
      gl.uniform1f(u.uZoom, p.zoom);
      gl.uniform1f(u.uInc, inc);
      gl.uniform1f(u.uFlip, flip);
      gl.uniform1f(u.uAz, p.az || 0);
      gl.uniform2f(u.uSkyOff, sky[0] * k, sky[1] * k);
      gl.uniform1f(u.uF, (p.f || 0.9 * p.cssH) * k);
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uPx, k);
      gl.uniform3fv(u.uFlowA, flowA);
      gl.uniform3fv(u.uFlowB, flowB);
      gl.uniform4fv(u.uFlare, flares);
      gl.uniform3f(u.uWave, wave[0] * k, wave[1] * k, Math.max(1, wave[2] * k));
      gl.uniform1f(u.uGlow, p.glow || 1);
      gl.uniform1f(u.uFlash, fm ? fm.flash || 0 : 0);
      const L = p.lens || [0, 0, 0, 1];
      gl.uniform4f(u.uLens, L[0], L[1], L[2], L[3]);
      const G = p.gal || [0, 0, 1, 0];
      gl.uniform4f(u.uGal, G[0], G[1], G[2], G[3]);
      const J = p.jet || [0, 0, 0, 0];
      gl.uniform4f(u.uJet, J[0], J[1], J[2], J[3]);
      const K = p.kerr;
      gl.uniform1f(u.uKerr, K && K.a > 0.005 ? 1 : 0);
      gl.uniform2f(u.uKC, K ? K.cx : 0, 0);
      if (K) gl.uniform4fv(u.uKR, K.R);
      gl.uniform1f(u.uRin, K ? K.rin : BH_RIN);
      gl.uniform1f(u.uKa, K ? K.a : 0);
      if (fm) {
        gl.uniform4f(u.uStar, fm.starB, fm.starY, fm.starT, fm.starI * (p.starGain || 0.75));
        gl.uniform1f(u.uSpin, p.spin || 0);
        gl.uniform4f(u.uForm, fm.front, fm.heat, fm.spiral, fm.amount);
        gl.uniform1f(u.uFormT, fm.gasT);
      } else {
        gl.uniform4f(u.uStar, 0, 1, 0, 0);
        gl.uniform1f(u.uSpin, 0);
        gl.uniform4f(u.uForm, 0, 1, 0, 1);
        gl.uniform1f(u.uFormT, 0);
      }
      this.bind(0, this.texGeo, u.uGeo);
      this.bind(1, this.texDefl, u.uDefl);
      this.bind(2, this.texNoise, u.uNoise);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_3D, this.texCells);
      gl.uniform1i(u.uCells, 3);
    });

    // Glød: skaler ned i flere trin og op igen
    let src = this.scene;
    this.levels.forEach((dst, i) => {
      this.draw(this.progDown, dst, (u) => {
        this.bind(0, src.t, u.uSrc);
        gl.uniform2f(u.uTexel, 1 / src.w, 1 / src.h);
        gl.uniform2f(u.uOut, dst.w, dst.h);
        gl.uniform1f(u.uPre, i === 0 ? 1 : 0);
      });
      src = dst;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.levels.length - 2; i >= 0; i--) {
      const from = this.levels[i + 1];
      const dst = this.levels[i];
      this.draw(this.progUp, dst, (u) => {
        this.bind(0, from.t, u.uSrc);
        gl.uniform2f(u.uTexel, 1 / from.w, 1 / from.h);
        gl.uniform2f(u.uOut, dst.w, dst.h);
      });
    }
    gl.disable(gl.BLEND);

    this.draw(this.progComp, null, (u) => {
      this.bind(0, this.scene.t, u.uScene);
      this.bind(1, this.levels[0].t, u.uBloom);
      gl.uniform2f(u.uRes, this.W, this.H);
      gl.uniform1f(u.uExposure, p.exposure === undefined ? 1 : p.exposure);
      gl.uniform1f(u.uBloomAmt, 0.12);
      gl.uniform1f(u.uTime, t);
    });
  }

  dispose() {
    const gl = this.gl;
    if (!gl) return;
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    this.gl = null;
    this.ok = false;
  }
}

// Stjernerne i store vaults: alle stjerner tegnes af grafikkortet i ét kald
// (et lille billede pr. stjerne, gentaget tusindvis af gange). Billedet er det
// samme som i 2D-tegningen: gløden med 45 % og en hvid kerne, lagt sammen som lys.
// Bruges kun, når der er mange noter. Små vaults tegnes præcis som før
class StarGL {
  constructor(canvas, sprite) {
    this.canvas = canvas;
    this.ok = false;
    this.n = 0;
    this.cap = 0;
    this.data = null;
    this.rgb = new Map();
    let gl = null;
    try {
      gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    } catch (e) {
      gl = null;
    }
    if (!gl) return;
    this.gl = gl;
    const vs = `#version 300 es
layout(location = 0) in vec2 aC;
layout(location = 1) in vec4 aP;
layout(location = 2) in vec3 aCol;
uniform vec2 uRes;
out vec2 vUV;
out vec3 vCol;
out float vA;
void main() {
  vUV = aC * 0.5 + 0.5;
  vCol = aCol;
  vA = aP.w;
  vec2 p = aP.xy + aC * aP.z;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
    const fs = `#version 300 es
precision mediump float;
in vec2 vUV;
in vec3 vCol;
in float vA;
uniform sampler2D uTex;
out vec4 o;
void main() {
  vec4 s = texture(uTex, vUV);
  // r: glødens lys (hvid), g: glødens dækning, b: kernen
  vec3 c = min(vCol * (0.45 * s.r) + vec3(s.b), vec3(1.0));
  float a = 0.45 * s.g + s.b;
  o = vec4(c, min(1.0, a)) * vA;
}`;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    };
    try {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      this.prog = p;
      this.uRes = gl.getUniformLocation(p, "uRes");
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 0);
      gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16);
      gl.vertexAttribDivisor(2, 1);
      gl.bindVertexArray(null);
      // Billedet af én stjerne (hvid), med mindre udgaver til små stjerner (mipmaps)
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sprite.size, sprite.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, sprite.px);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.ok = true;
    } catch (e) {
      console.warn("Event Horizon: star layer unavailable", e);
      this.dispose();
    }
  }

  // Farven som tre tal (0-1), gemt pr. farve
  rgbOf(color) {
    let c = this.rgb.get(color);
    if (!c) {
      const h = color.replace("#", "");
      const v = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
      c = [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
      this.rgb.set(color, c);
    }
    return c;
  }

  begin(max) {
    this.n = 0;
    if (max > this.cap) {
      this.cap = Math.ceil(max * 1.25);
      this.data = new Float32Array(this.cap * 7);
    }
  }

  // x, y og radius i skærmens punkter (CSS-pixels), a = lysstyrke 0-1
  add(x, y, r, a, color) {
    if (this.n >= this.cap) return;
    const c = this.rgbOf(color);
    const d = this.data;
    let i = this.n * 7;
    d[i++] = x;
    d[i++] = y;
    d[i++] = r;
    d[i++] = a;
    d[i++] = c[0];
    d[i++] = c[1];
    d[i] = c[2];
    this.n++;
  }

  // Tegner det, der er lagt i bunken, på et lærred i skærmens størrelse
  end(w, h, dpr) {
    const gl = this.gl;
    if (!this.ok || !gl) return;
    const cw = Math.max(1, Math.round(w * dpr));
    const ch = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.n) return;
    gl.useProgram(this.prog);
    gl.uniform2f(this.uRes, w, h);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * 7), gl.STREAM_DRAW);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // lys lægges til lys
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null);
  }

  clear() {
    const gl = this.gl;
    if (!this.ok || !gl) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  dispose() {
    const gl = this.gl;
    this.ok = false;
    if (!gl) return;
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    this.gl = null;
  }
}

class GalaxyView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    // Indstillingerne læses direkte fra pluginnet, så ændringer virker med det samme
    this.settings = plugin && plugin.settings ? plugin.settings : Object.assign({}, DEFAULTS);
    this.orbitT = 0; // sekunder noterne har kredset (står stille på pause)
    this.meteors = []; // stjerneskud i 3D om hullet
    this.metAcc = 0;
    this.skyMet = []; // fjerne stjerneskud på himlen
    this.skyAcc = 0;
    this.lastInput = 0; // sidste gang man rørte grafen (til "kameraet drejer selv")
    this.nodes = [];   // alle noter
    this.edges = [];   // links mellem noter
    this.stars = [];   // baggrundsstjerner (tilfældige, men faste)
    this.paused = false;
    this.hovered = null;
    this.dragNode = null; // noten du trækker lige nu
    this.zoom = 1; // kamera: zoom
    this.panX = 0; // kamera: forskydning i skærmpixels
    this.panY = 0;
    this.zoomT = 1; // zoom, som kameraet glider hen mod
    this.camAz = 0; // kamera: vinkel rundt om hullet
    this.camInc = CAM_INC0; // kamera: vinkel fra skivens akse (90° = lige fra kanten)
    this.incR = CAM_INC0; // vinklen, der faktisk tegnes med (inkl. langsom drift)
    this.vAz = 0; // kameraets fart efter man slipper musen (rad pr. ms)
    this.vInc = 0;
    this.camGoal = null; // "Nulstil visning": kameraet glider hjem
    this.orbiting = null; // træk i tomt rum = flyv rundt om hullet
    this.focus = null; // stjernen kameraet er zoomet ind på
    this.fieldP = null; // partikler i tyngdefeltet
    this.didDrag = false; // true hvis musen har flyttet sig under et klik
    this.frame = null;
    this.lastTime = 0;
    this.w = 0;
    this.h = 0;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return i18n("title");
  }

  getIcon() {
    return "sparkles";
  }

  async onOpen() {
    this.sound = new GalaxySound();
    this.sound.muted = !this.settings.sound;
    const root = this.contentEl;
    root.empty();
    root.addClass("eh6-root");

    // Knapbar øverst
    const bar = root.createDiv({ cls: "eh6-bar" });
    this.pauseBtn = bar.createEl("button", { text: i18n("pause") });
    this.pauseBtn.onclick = () => {
      this.paused = !this.paused;
      this.pauseBtn.setText(this.paused ? i18n("resume") : i18n("pause"));
    };
    this.formBtn = bar.createEl("button", { text: i18n("intro") });
    this.formBtn.onclick = () => this.startIntro();
    this.skipBtn = bar.createEl("button", { text: i18n("skip"), cls: "eh6-skip" });
    this.skipBtn.onclick = () => this.skipIntro();
    this.muteBtn = bar.createEl("button", { text: this.sound.muted ? i18n("soundOff") : i18n("soundOn") });
    this.muteBtn.onclick = () => {
      this.settings.sound = !this.settings.sound;
      if (this.plugin) this.plugin.saveSettings();
    };
    this.resetBtn = bar.createEl("button", { text: i18n("reset") });
    this.resetBtn.onclick = () => {
      this.introCam = false;
      this.tour = null;
      this.markScene(-1);
      this.focus = null;
      this.zoomT = 1;
      this.vAz = 0;
      this.vInc = 0;
      this.camGoal = true;
      this.lastInput = performance.now();
    };
    // v6: filtre, tidsmaskine, optagelse, og tilbage fra et solsystem
    this.filterBtn = bar.createEl("button", { text: i18n("filter") });
    this.filterBtn.onclick = () => this.toggleFilters();
    this.timeBtn = bar.createEl("button", { text: i18n("time") });
    this.timeBtn.onclick = () => this.toggleTime();
    this.recBtn = bar.createEl("button", { text: i18n("record") });
    this.recBtn.onclick = () => this.toggleRecord();
    this.wholeBtn = bar.createEl("button", { text: i18n("whole"), cls: "eh6-skip" });
    this.wholeBtn.onclick = () => this.closeSolar();
    this.wholeBtn.style.display = "none";
    this.updateFilterBtn();
    // Søgning: skriv for at markere noter, Enter flyver hen til den bedste
    this.searchEl = bar.createEl("input", { cls: "eh6-search", attr: { type: "search", placeholder: i18n("search"), spellcheck: "false" } });
    this.searchEl.addEventListener("input", () => this.onSearch());
    this.searchEl.addEventListener("keydown", (e) => {
      e.stopPropagation(); // Esc i søgefeltet skal ikke springe introen over
      if (e.key === "Enter") this.searchGo();
      if (e.key === "Escape") {
        this.searchEl.value = "";
        this.onSearch();
        this.searchEl.blur();
      }
    });
    bar.createSpan({ cls: "eh6-hint", text: i18n("hint") });

    // Lærrederne: rummet og det sorte hul tegnes af grafikkortet (WebGL)
    // nederst. Noter, links og tekst tegnes i 2D ovenpå
    const stage = root.createDiv({ cls: "eh6-stage" });
    this.stageEl = stage;
    this.glCanvas = stage.createEl("canvas", { cls: "eh6-gl" });
    this.canvas = stage.createEl("canvas", { cls: "eh6-canvas" });
    this.ctx = this.canvas.getContext("2d");
    // Navnene på strømmene (tekst i HTML, så de kan læses oven på den lyse skive)
    this.labelsEl = stage.createDiv({ cls: "eh6-labels" });
    // Oven på rummet: info om noten, forklaring over strømmene, tal og scener
    this.panel = stage.createDiv({ cls: "eh6-panel" });
    this.panel.style.display = "none";
    this.hud = stage.createDiv({ cls: "eh6-hud is-hidden" }); // vises først efter introen
    this.uiShown = false;
    this.legendEl = this.hud.createDiv({ cls: "eh6-legend" });
    this.statsEl = this.hud.createDiv({ cls: "eh6-stats" });
    this.scenesEl = stage.createDiv({ cls: "eh6-scenes is-hidden" });
    this.makeScenes();
    this.onData = () => {
      this.buildLegend();
      // nye strømme: navnene laves forfra
      if (this._labEls) this._labEls.clear();
      this.labelsEl.empty();
    };
    this.glr = new GalaxyGL(this.glCanvas);
    const noGL = () => {
      // ingen WebGL2: den gamle 2D-tegning bruges, alt på ét lærred
      this.glr = null;
      this.glCanvas.style.display = "none";
      this.canvas.classList.remove("eh6-add");
      // jetstrålens billede laves med det samme (ellers hakker det, når de skydes ud)
      this.jetSprite2D();
    };
    if (!this.glr.ok) {
      noGL();
    } else {
      // Noter, links og tekst lægger lys til rummet nedenunder (gør det aldrig mørkere)
      this.canvas.classList.add("eh6-add");
      this.glCanvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        noGL();
      });
    }

    // Musen. Lige efter en berøring sender telefoner også "falske" musehændelser:
    // dem springes der over, for berøring styres af pointer-hændelserne nedenfor
    const fromTouch = () => performance.now() - this.lastTouch < 800;
    this.canvas.addEventListener("mousedown", (e) => {
      if (fromTouch()) return;
      this.sound.ensure();
      this.onDown(e);
    });
    this.bindTouch();
    // Esc springer introen over
    const onKey = (e) => {
      if (e.key === "Escape" && this.inIntro() && this.contentEl.isConnected && this.contentEl.offsetParent) this.skipIntro();
    };
    if (this.registerDomEvent) this.registerDomEvent(window, "keydown", onKey);
    this.canvas.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    this.canvas.addEventListener("mousemove", (e) => {
      if (!fromTouch()) this.onMove(e);
    });
    this.canvas.addEventListener("mouseup", (e) => {
      if (!fromTouch()) this.onUp(e);
    });
    this.canvas.addEventListener("mouseleave", (e) => {
      if (fromTouch()) return;
      this.hovered = null;
      this.onUp(e);
    });
    // Klik zoomer ind på stjernen. Dobbeltklik åbner noten.
    // Stjernen er den, der lå under musen, da der blev trykket (pressNode), ikke
    // den, der ligger der nu: kameraet kan være begyndt at flyve efter første klik
    this.canvas.addEventListener("click", () => {
      if (!fromTouch()) this.tapNode();
    });
    this.canvas.addEventListener("dblclick", () => {
      if (!fromTouch()) this.openPressed();
    });

    // Tilpas størrelsen, når vinduet ændres
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(root);

    // Genopbyg galaksen, når Obsidian har opdateret sine links
    this.registerEvent(
      this.app.metadataCache.on("resolved", () => this.scheduleBuild())
    );

    this.makeStars();
    this.buildData();
    this.resize();
    if (this.settings.introOnOpen) this.startIntro();
    else this.noIntro();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  async onClose() {
    this.closed = true;
    cancelAnimationFrame(this.frame);
    if (this.sound) this.sound.stopFormation();
    if (this.sound) this.sound.close();
    if (this.glr) this.glr.dispose();
    if (this.sgl) this.sgl.dispose();
    clearTimeout(this.buildTimer);
    if (this.resizeObserver) this.resizeObserver.disconnect();
  }

  // ---------- Data ----------

  makeStars() {
    this.stars = Array.from({ length: 300 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.3 + 0.05,
      tw: Math.random() * Math.PI * 2, // fase for blink
    }));
    // Stjerner der falder ind i det sorte hul
    this.infall = Array.from({ length: 140 }, () => ({
      a: Math.random() * Math.PI * 2,
      r: 0.2 + Math.random() * 0.8, // afstand, 1 = yderkant
      v: 0.05 + Math.random() * 0.08,
      s: 0.5 + Math.random() * 1.3,
    }));
    this.pulses = [];
    this.nextWave = performance.now() + 10000; // første bølge efter 10 sekunder
    this.waveStart = -1e9;
  }

  // Genopbyg, lidt efter at Obsidian har opdateret sine links. Mange ændringer
  // lige efter hinanden (fx mens man skriver) samles til én genopbygning
  scheduleBuild() {
    clearTimeout(this.buildTimer);
    const ms = (this.allCount || 0) > 3000 ? 1500 : 400;
    this.buildTimer = setTimeout(() => {
      this.buildTimer = null;
      if (!this.closed) this.buildData();
    }, ms);
  }

  // Hvornår noten blev skrevet: oprettet/created/date i toppen, ellers filens dato
  birthOf(f, fm) {
    for (const v of [fm.oprettet, fm.created, fm.date]) {
      if (!v) continue;
      const t = Date.parse(String(v));
      if (!isNaN(t)) return t;
    }
    return (f.stat && (f.stat.ctime || f.stat.mtime)) || 0;
  }

  buildData() {
    const cache = this.app.metadataCache;
    const resolved = cache.resolvedLinks || {};
    const files = this.app.vault.getMarkdownFiles();
    const S = this.settings;
    const now = performance.now();
    // Den forrige galakse: noterne glider fra deres gamle plads, så intet hopper.
    // Noter, der er skrevet, mens grafen er åben, fødes med et glimt
    const prev = this.prevByFile;
    const live = !!prev && !this.inIntro();

    // 1. Lav en node for hver note
    const byFile = new Map();
    const byPathAll = new Map();
    const all = files.map((f) => {
      const fileCache = cache.getFileCache(f);
      const tags = fileCache ? getAllTags(fileCache) || [] : [];
      const fm = (fileCache && fileCache.frontmatter) || {};
      const node = {
        path: f.path,
        label: f.basename,
        file: f,
        tags: Array.from(new Set(tags)),
        tag: tags[0] || "",
        created: fm.oprettet || fm.created || fm.date || "",
        birth: this.birthOf(f, fm),
        heads: fileCache && fileCache.headings ? fileCache.headings.length : 0,
        size: (f.stat && f.stat.size) || 0,
        mtime: (f.stat && f.stat.mtime) || 0,
        degree: 0,
        outN: 0, // links ud af noten
        inN: 0, // links ind til noten
        ring: 0,
        theta0: 0,
        color: "",
        px: undefined, // sættes første gang galaksen tegnes
        py: undefined,
      };
      const old = prev && prev.get(f);
      if (old) {
        node.born = old.born;
        if (old.shown && old.px !== undefined) {
          node.slx = old.px; // glider herfra til sin nye plads
          node.sly = old.py;
        } else if (live) node.fadeIn = now; // var skjult (filter): toner frem
      } else if (live) {
        node.born = now;
      }
      byFile.set(f, node);
      byPathAll.set(f.path, node);
      return node;
    });
    this.prevByFile = byFile;
    this.allCount = all.length;

    // 2. Alle links i vaulten. Nye links (siden sidst) lyser op et øjeblik
    const pairs = [];
    const keys = new Set();
    const prevKeys = this.linkKeys;
    const linkBorn = new Map();
    for (const src of Object.keys(resolved)) {
      const a = byPathAll.get(src);
      if (!a) continue;
      for (const dst of Object.keys(resolved[src])) {
        const b = byPathAll.get(dst);
        if (!b || a === b) continue;
        const e = [a, b];
        const k = src + "\n" + dst;
        keys.add(k);
        const was = this.linkBorn && this.linkBorn.get(k);
        if (was && now - was < LINK_GLOW_MS) e.born = was;
        else if (live && prevKeys && !prevKeys.has(k)) e.born = now;
        if (e.born) linkBorn.set(k, e.born);
        pairs.push(e);
      }
    }
    this.linkKeys = keys;
    this.linkBorn = linkBorn;

    // 3. Filtre (gemt i indstillingerne): skjul dagbog, kun ét tag, kun én mappe
    const tagOK = (n, T) => n.tags.some((x) => x === T || x.startsWith(T + "/"));
    let nodes = all.filter((n) => !(S.hideDaily && DAILY_RE.test(n.label)) && !(S.onlyTag && !tagOK(n, S.onlyTag)) && !(S.onlyFolder && !n.path.startsWith(S.onlyFolder + "/")));

    // 4. Solsystem: én note i midten, dens naboer og naboernes naboer omkring
    let solar = null;
    if (this.solarPath) {
      solar = byPathAll.get(this.solarPath) || null;
      if (solar && !nodes.includes(solar)) solar = null;
      if (!solar) this.solarPath = null;
    }
    if (solar) {
      const inF = new Set(nodes);
      const nb = new Map();
      const join = (x, y) => {
        let l = nb.get(x);
        if (!l) nb.set(x, (l = new Set()));
        l.add(y);
      };
      for (const [a, b] of pairs) {
        if (!inF.has(a) || !inF.has(b)) continue;
        join(a, b);
        join(b, a);
      }
      solar.depth = 0;
      const d1 = Array.from(nb.get(solar) || []).sort((x, y) => (nb.get(y) || []).size - (nb.get(x) || []).size).slice(0, SOLAR_MAX - 1);
      for (const n of d1) n.depth = 1;
      const d2s = new Set();
      for (const x of d1) for (const y of nb.get(x) || []) if (y.depth === undefined) d2s.add(y);
      const d2 = Array.from(d2s).sort((x, y) => (nb.get(y) || []).size - (nb.get(x) || []).size).slice(0, Math.max(0, SOLAR_MAX - 1 - d1.length));
      for (const n of d2) n.depth = 2;
      nodes = [solar].concat(d1, d2);
    }
    this.solar = solar;
    for (const n of all) n.shown = false;
    for (const n of nodes) n.shown = true;

    // 5. Links mellem de viste noter, og hvor mange forbindelser hver note har
    const byPath = new Map();
    for (const n of nodes) byPath.set(n.path, n);
    const edges = [];
    for (const e of pairs) {
      const a = e[0];
      const b = e[1];
      if (!a.shown || !b.shown) continue;
      edges.push(e);
      a.degree++;
      b.degree++;
      a.outN++;
      b.inN++;
    }

    // 3. Sortér efter antal links: den mest forbundne note bliver centrum (det sorte hul)
    nodes.sort((p, q) => q.degree - p.degree || p.label.localeCompare(q.label));
    if (solar) {
      // i solsystemet er den valgte note midten (det sorte hul)
      nodes.splice(nodes.indexOf(solar), 1);
      nodes.unshift(solar);
    }
    if (nodes.length > 0) nodes[0].ring = -1;

    // 4. Grupper efter mappe. En meget stor mappe deles i sine undermapper,
    // og der er højst 9 grupper (de mindste samles i "Andet")
    const groups = this.makeGroups(nodes);
    this.groups = groups;

    // 5. Stjernefarver som i virkeligheden, men styret af noten: store noter er
    // varme, blå-hvide stjerner, små noter er kølige, orange (som stjerners masse)
    const TINTS = ["#ffb27a", "#ffc98a", "#ffe0b0", "#fff1d6", "#fff8f0", "#f4f6ff", "#cbd9ff", "#9db4ff"];
    const hashOf = (s) => {
      let h = 0;
      for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      return h;
    };
    const h01 = (s) => (hashOf(s) % 100003) / 100003; // fast tilfældigt tal 0-1 ud fra navnet
    const layout = this.settings.layout === "sphere" ? "sphere" : "streams";
    const rest = nodes.slice(1);
    const perRing = Math.max(1, Math.ceil(rest.length / RINGS));
    rest.forEach((n, i) => {
      // v3-ordningen (kugle): skaller efter antal links
      n.ring = Math.floor(i / perRing);
      const countInRing = Math.min(perRing, rest.length - n.ring * perRing);
      n.theta0 = ((i % perRing) / countInRing) * Math.PI * 2 + n.ring * 0.9;
    });
    nodes.forEach((n, idx) => {
      const id = n.path || n.label || "";
      n.idx = idx;
      n.tw = (hashOf(n.label || "") % 628) / 100; // fase til blink
      const sz = Math.log2(Math.max(200, n.size) / 200); // 200 B -> 0, 25 kB -> 7
      n.color = n.ring < 0 ? "#fff4e0" : TINTS[Math.max(0, Math.min(TINTS.length - 1, Math.round(sz * 1.05 + (h01(id + "c") - 0.5))))];
      const G = n.group;
      if (layout === "streams" && G && n.ring >= 0) {
        // Stjernestrøm: alle noter i en mappe kredser i samme skrå bane, spredt
        // lidt ud i bredden, så strømmen bliver et bånd. Mest forbundne lidt inderst
        const dj = (h01(id + "r") - 0.5) * 2;
        n.orbR = G.R + dj * G.spread - Math.min(2.2, n.degree * 0.06) + 1.1;
        const inc = G.inc + (h01(id + "i") - 0.5) * 0.16;
        const node = G.node + (h01(id + "o") - 0.5) * 0.12;
        n.ci = Math.cos(inc);
        n.si = Math.sin(inc);
        n.cO = Math.cos(node);
        n.sO = Math.sin(node);
        n.theta0 = G.phase + (n.gi / Math.max(1, G.nodes.length)) * Math.PI * 2 + (h01(id + "p") - 0.5) * 0.25;
      } else {
        // Kuglen (som v3): hver note i sin egen skrå bane
        const f = Math.max(0, n.ring) / Math.max(1, RINGS - 1);
        n.orbR = NODE_R0 + (NODE_R1 - NODE_R0) * f + (h01(id + "r") - 0.5) * 1.6;
        const inc = (h01(id + "i") * 2 - 1) * NODE_INC;
        const node = h01(id + "o") * Math.PI * 2;
        n.ci = Math.cos(inc);
        n.si = Math.sin(inc);
        n.cO = Math.cos(node);
        n.sO = Math.sin(node);
      }
      if (n.degree === 0 && n.ring >= 0) {
        // Noter uden links: vagabonder langt ude i en spredt glorie
        n.orbR = 44 + h01(id + "v") * 8;
        const inc = (h01(id + "i") * 2 - 1) * 1.3;
        n.ci = Math.cos(inc);
        n.si = Math.sin(inc);
      }
      if (solar && n.ring >= 0) {
        // Solsystem: de direkte naboer kredser inderst, naboernes naboer længere ude
        const dj = (h01(id + "s") - 0.5) * 2;
        n.orbR = n.depth === 1 ? 15 + dj * 2.4 : 29 + dj * 4;
      }
      n.omega = ((Math.PI * 2) / NODE_P0) * Math.pow(NODE_R0 / Math.max(6, n.orbR), 1.5); // radianer pr. sekund (Kepler)
      // Hvorfra noten flyver ind under introen (en retning i rummet)
      const u = h01(id + "u") * 2 - 1;
      const a = h01(id + "a") * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      n.from = [q * Math.cos(a), q * Math.sin(a), u * 0.7];
      n.arrH = h01(id + "t"); // lidt tilfældig ankomsttid
    });
    if (layout === "streams") {
      // Ankomst i introen: indre strømme først (skal 0-4 efter banens radius)
      const order = rest.slice().sort((p, q) => p.orbR - q.orbR);
      order.forEach((n, i) => (n.ring = Math.min(RINGS - 1, Math.floor((i / Math.max(1, order.length)) * RINGS))));
    }

    // Solsystemet: strømmenes baner ligger, hvor deres noter kredser
    for (const g of groups) {
      if (!solar) {
        g.Rs = null;
        continue;
      }
      g.Rs = [];
      if (g.nodes.some((n) => n.depth === 1)) g.Rs.push(15);
      if (g.nodes.some((n) => n.depth === 2)) g.Rs.push(29);
    }
    this.nodes = nodes;
    this.edges = edges;
    this.rings = RINGS;
    this.newLinks = edges.filter((e) => e.born);
    // Tidsmaskinen: fra den første til den sidste note
    let t0 = Infinity;
    let t1 = -Infinity;
    for (const n of nodes) {
      if (!n.birth) continue;
      if (n.birth < t0) t0 = n.birth;
      if (n.birth > t1) t1 = n.birth;
    }
    this.timeRange = t0 <= t1 ? [t0, t1] : null;
    // Nye noter: en ring breder sig fra dem, og en lille klokke (højst én ad gangen)
    const born = nodes.filter((n) => n.born === now);
    for (const n of born.slice(0, 12)) this.pulses.push({ node: n, born: now, birth: true });
    if (born.length && this.sound && !this.paused) this.sound.chime();
    // Obsidian bygger links om, mens man skriver: behold den valgte note
    const remap = (m) => (m && byPath.get(m.path)) || null;
    this.focus = remap(this.focus);
    this.hovered = remap(this.hovered);
    this.dragNode = null;
    this.panelNote = undefined;
    if (this.matches && this.searchEl) this.onSearch();
    this.stats = {
      notes: nodes.length,
      links: edges.length,
      tags: new Set(nodes.flatMap((n) => n.tags)).size,
      groups: groups.length,
      orphans: nodes.filter((n) => n.degree === 0).length,
    };
    if (this.onData) this.onData();
  }

  // Deler noterne i grupper efter mappe og giver hver gruppe sin stjernestrøm:
  // en skrå bane om hullet, en farve (som tåger i rummet) og et navn
  makeGroups(nodes) {
    const N = Math.max(1, nodes.length);
    // Strømme efter mappe, eller efter notens første tag (#emne/under virker som mapper)
    const byTag = this.settings.groupBy === "tag";
    const pathOf = byTag ? (n) => (n.tags[0] ? n.tags[0].replace(/^#/, "") + "/" : "") + n.label : (n) => n.path;
    const top = (p) => {
      const i = p.indexOf("/");
      return i < 0 ? "" : p.slice(0, i);
    };
    const count = new Map();
    for (const n of nodes) count.set(top(pathOf(n)), (count.get(top(pathOf(n))) || 0) + 1);
    const keyOf = new Map();
    for (const n of nodes) {
      const np = pathOf(n);
      const t = top(np);
      let k = t;
      if (t && count.get(t) > Math.max(30, 0.25 * N)) {
        // stor mappe: brug undermappen (filer direkte i mappen bliver i den)
        const parts = np.split("/");
        if (parts.length > 2) k = parts[0] + "/" + parts[1];
      }
      keyOf.set(n, k);
    }
    const sub = new Map();
    for (const k of keyOf.values()) sub.set(k, (sub.get(k) || 0) + 1);
    // små undermapper hører til deres mappe igen
    for (const [n, k] of keyOf) if (k.includes("/") && sub.get(k) < 4) keyOf.set(n, top(pathOf(n)));
    let map = new Map();
    for (const n of nodes) {
      const k = keyOf.get(n);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(n);
    }
    let list = Array.from(map, ([key, ns]) => ({ key, nodes: ns }));
    list.sort((a, b) => b.nodes.length - a.nodes.length);
    if (list.length > 9) {
      const other = { key: "\u0000andet", nodes: [] };
      for (const g of list.slice(8)) other.nodes.push(...g.nodes);
      list = list.slice(0, 8).concat([other]);
    }
    // Navn, farve og bane. Farverne er dæmpede tåge-farver (brint-rød, ilt-turkis,
    // svovl-orange, støv-blå ...), så rummet forbliver mørkt
    const NEB = ["#b8463c", "#3f9e98", "#c27a34", "#5a72c8", "#8a58c0", "#b0485e", "#6a9a4a", "#b89a4a", "#7a7a90"];
    const GOLD = 2.399963;
    // Grupper med mange links lægges inderst (de er vaultens hjerte)
    const avgDeg = (g) => g.nodes.reduce((s, n) => s + n.degree, 0) / g.nodes.length;
    const byDeg = list.slice().sort((a, b) => avgDeg(b) - avgDeg(a));
    const G = list.length;
    list.forEach((g, i) => {
      const k = g.key;
      g.name = k === "\u0000andet" ? i18n("other") : k === "" ? i18n(byTag ? "noTag" : "root") : (byTag ? "#" : "") + k.slice(k.lastIndexOf("/") + 1);
      g.path = k.startsWith("\u0000") ? "" : k;
      g.color = NEB[i % NEB.length];
      const rank = byDeg.indexOf(g);
      g.R = 13 + (G > 1 ? (rank / (G - 1)) * 25 : 0); // 13-38 M: uden for skivens lyse del
      g.spread = Math.min(0.11 * g.R, 0.8 + 0.18 * Math.sqrt(g.nodes.length));
      // Banerne hælder skiftevis til hver side, og knudepunkterne fordeles med den gyldne vinkel
      g.inc = (i % 2 ? -1 : 1) * (0.25 + 0.75 * ((i * 0.618034) % 1));
      g.node = i * GOLD;
      g.phase = i * 1.3;
      g.nodes.forEach((n, j) => {
        n.group = g;
        n.gi = j;
      });
    });
    return list;
  }

  // ---------- Sort hul ----------

  // Skyggens radius i skærmpixels ved zoom 1
  holeBase() {
    return (Math.min(this.w, this.h) / 2 - 24) * HOLE_K;
  }

  // Det sorte hul: stjerner der falder ind, en kulsort skygge og gasskiven,
  // hvis lys bøjes rundt om hullet (regnet med rigtig fysik, se BHImage)
  drawBlackHole(t) {
    if (this.glr) return; // tegnes af grafikkortet
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) / 2 - 24;
    const holeR = this.holeBase(); // skyggens radius
    const s = holeR / BH_BC; // pixels pr. M (hullets masse)
    const tilt = 0.38;
    const dtS = this.paused ? 0 : this.dt / 1000;
    // Under dannelsen kommer gassen først til sidst og lyser op, når den varmes op
    const F = this.formState;
    const gasA = F ? F.amount : 1;
    const diskA = F ? F.amount * (0.15 + 0.85 * F.heat) : 1;

    // Stjerner der spiraler ind og hurtigere jo tættere de kommer
    for (const p of this.infall) {
      p.r -= p.v * dtS * (0.5 + 2 * (1 - p.r));
      p.a += (dtS * 0.6) / (p.r + 0.15);
      if (p.r * R < holeR * 1.2) {
        p.r = 0.8 + Math.random() * 0.2;
        p.a = Math.random() * Math.PI * 2;
      }
      const x = cx + Math.cos(p.a) * p.r * R;
      const y = cy + Math.sin(p.a) * p.r * R * tilt;
      ctx.globalAlpha = Math.min(1, p.r * 1.6) * 0.8 * gasA;
      ctx.fillStyle = p.r > 0.5 ? "#7a6a5e" : "#4a3428";
      ctx.beginPath();
      ctx.arc(x, y, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Byg/opdatér billederne af skiven (lidt pr. frame, så intet hakker)
    this.bhTime = (this.bhTime || 0) + Math.min(dtS, 0.1);
    const view = this.updateHole(s, cx, cy);

    // Skyggen: herfra slipper intet lys ud. Rummet lige omkring den er
    // kulsort, så fotonringen står skarpt (som i Interstellar)
    const dark = ctx.createRadialGradient(cx, cy, holeR, cx, cy, holeR * 2.4);
    dark.addColorStop(0, "rgba(0, 0, 0, 0.85)");
    dark.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(cx, cy, holeR * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
    ctx.fill();

    // Jetstrålen på den fjerne side tegnes før skiven, så gassen dækker den
    this.drawJet2D(F, cx, cy, s, -1);

    const base = this.bhBase;
    if (base) {
      const rectOf = (im) => [cx + im.x0 * s, cy - im.y1 * s, (im.W / im.p) * s, (im.H / im.p) * s];
      const det = view.det;

      // Gassen flyder rundt (ca. 30 gange i sekundet er nok)
      if (t - (this.bhAnimT || 0) > 30) {
        this.bhAnimT = t;
        if (!view.detCovers) this.paintHole(base);
        if (det) this.paintHole(det);
      }

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      // Først dækker gassen og skyggen det, der ligger bagved. Så lægges lyset på
      const drawIm = (im, r) => {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = gasA;
        ctx.drawImage(im.maskCanvas, r[0], r[1], r[2], r[3]);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = diskA;
        ctx.drawImage(im.canvas, r[0], r[1], r[2], r[3]);
      };
      const rb = rectOf(base);
      if (det) {
        // Skarpt udsnit hvor man har zoomet ind, resten fra det normale billede
        const rd = rectOf(det);
        if (!view.detCovers) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(rb[0], rb[1], rb[2], rb[3]);
          ctx.rect(rd[0], rd[1], rd[2], rd[3]);
          ctx.clip("evenodd");
          drawIm(base, rb);
          ctx.restore();
        }
        drawIm(det, rd);
      } else {
        drawIm(base, rb);
      }
      // Glød omkring det lyse, som lys i et kameraobjektiv
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.22 * diskA;
      ctx.drawImage(base.bloomA, rb[0], rb[1], rb[2], rb[3]);
      ctx.globalAlpha = 0.35 * diskA;
      ctx.drawImage(base.bloomB, rb[0], rb[1], rb[2], rb[3]);
      ctx.restore();
    }
    // Jetstrålen på vores side ligger foran skiven
    this.drawJet2D(F, cx, cy, s, 1);
    // Stjernen, der falder sammen (kun under dannelsen)
    this.drawStar2D(F, cx, cy, s);
  }

  // 2D-udgaven: jetstrålen som et færdigt billede, der regnes én gang og så
  // bare strækkes. Samme form som på grafikkortet (lyser mest i kanten, knuder,
  // bredde ~ roden af afstanden), set fra siden og summeret gennem strålen.
  // Uden snoede tråde og bevægelse (tilnærmelse)
  jetSprite2D() {
    if (this._jet2D) return this._jet2D;
    const WX = 40; // halv bredde i pixels
    const HY = 360; // længde i pixels
    const HM = JET_L + 6;
    const RMAX = (0.6 + 0.42 * Math.sqrt(HM)) * 1.7;
    const cv = document.createElement("canvas");
    cv.width = WX * 2;
    cv.height = HY;
    const g = cv.getContext("2d");
    const img = g.createImageData(WX * 2, HY);
    const sm = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const prof = (x) => (Math.exp(-(((x - 0.7) / 0.3) ** 2)) + 0.4 * Math.exp((-x * x) / 0.1)) * sm(1.7, 1.05, x);
    const D = 1 / (1.6 * (1 - 0.7806 * Math.cos(BH_INC))); // Doppler-faktor for strålen mod os
    const boost = D ** 2.7;
    const NZ = 20;
    for (let j = 0; j < HY; j++) {
      const ah = ((j + 0.5) / HY) * HM;
      const rj = 0.6 + 0.42 * Math.sqrt(ah);
      const fall = Math.pow(ah / 6, -1.15) * sm(5, 13, ah) * sm(HM - 2, HM - 8, ah);
      const kp = 0.5 + 0.5 * Math.cos(2 * Math.PI * 2.4 * Math.log(Math.max(ah, 1)));
      const kn = 0.45 + 0.9 * kp * kp * kp;
      const wh = Math.exp(-ah / 9); // hvidest ved roden
      const tr = 0.2 + 0.46 * 0.27, tg = 0.3 + 0.52 * 0.27; // blå, som på grafikkortet
      const cr = tr + (0.9 - tr) * wh, cg = tg + (0.92 - tg) * wh, cb = 1;
      for (let i = 0; i < WX * 2; i++) {
        const xp = ((i + 0.5 - WX) / WX) * RMAX;
        let sum = 0;
        if (Math.abs(xp) < 1.7 * rj) {
          const zm = Math.sqrt(Math.max(0, (1.7 * rj) ** 2 - xp * xp));
          const dz = (2 * zm) / NZ;
          for (let k = 0; k < NZ; k++) {
            const z = -zm + (k + 0.5) * dz;
            sum += prof(Math.sqrt(xp * xp + z * z) / rj) * dz;
          }
        }
        // lys som på grafikkortet, mættet blødt og vist uden at brænde ud
        let L = sum * fall * kn * boost * JET_GAIN;
        L = 1 - Math.exp(-L);
        const o = (j * WX * 2 + i) * 4;
        img.data[o] = Math.round(255 * L * cr);
        img.data[o + 1] = Math.round(255 * L * cg);
        img.data[o + 2] = Math.round(255 * L * cb);
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    this._jet2D = { cv, WX, HY, HM, RMAX };
    return this._jet2D;
  }

  // Tegner den ene jetstråle (side = 1: opad, mod os; -1: nedad, væk fra os)
  drawJet2D(F, cx, cy, s, side) {
    if (this.settings.jets === false) return;
    const jg = F ? F.jet : 1;
    if (!(jg > 0)) return;
    const J = this.jetSprite2D();
    const ctx = this.ctx;
    // hvor langt strålen er nået (under introen vokser den ud)
    const frac = Math.min(1, (JET_L * jg + 6) / J.HM);
    const sh = Math.max(1, Math.round(J.HY * frac));
    let src = J.cv;
    if (frac < 1) {
      // spidsen tones blødt ud, mens strålen vokser
      const tc = this._jetTip || (this._jetTip = document.createElement("canvas"));
      tc.width = J.WX * 2;
      tc.height = sh;
      const tx = tc.getContext("2d");
      tx.globalCompositeOperation = "source-over";
      tx.drawImage(J.cv, 0, 0, J.WX * 2, sh, 0, 0, J.WX * 2, sh);
      const gr = tx.createLinearGradient(0, 0, 0, sh);
      gr.addColorStop(0, "rgba(0,0,0,1)");
      gr.addColorStop(Math.max(0, 1 - 6 / (J.HM * frac)), "rgba(0,0,0,1)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      tx.globalCompositeOperation = "destination-in";
      tx.fillStyle = gr;
      tx.fillRect(0, 0, J.WX * 2, sh);
      src = tc;
    }
    const sinI = Math.sin(BH_INC);
    const len = J.HM * frac * s * sinI;
    const wd = J.RMAX * s;
    // den fjerne stråle er svagere (den bevæger sig væk: Doppler)
    const Dn = 1 / (1.6 * (1 + 0.7806 * Math.cos(BH_INC)));
    const Dp = 1 / (1.6 * (1 - 0.7806 * Math.cos(BH_INC)));
    const a = side > 0 ? 1 : Math.pow(Dn / Dp, 2.7);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = a * (F ? F.amount : 1);
    ctx.translate(cx, cy);
    if (side > 0) ctx.scale(1, -1);
    ctx.drawImage(src, 0, 0, J.WX * 2, sh, -wd, 0, wd * 2, len);
    // lys i spidsen, mens strålen skydes ud
    const hd = F ? F.jetHead : 0;
    if (hd > 0.01) {
      const hr = (0.6 + 0.42 * Math.sqrt(JET_L * jg)) * 1.6 * s;
      const gr = ctx.createRadialGradient(0, len - 2 * s, 0, 0, len - 2 * s, hr);
      gr.addColorStop(0, `rgba(200,220,255,${0.8 * hd})`);
      gr.addColorStop(1, "rgba(120,150,255,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, len - 2 * s, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rummet og det sorte hul på grafikkortet. Kameraet er det samme som for
  // noterne. Bølgen hvert 10. sekund er en krusning i rummet (gravitationsbølge)
  renderGL(t) {
    const holeR = this.holeBase();
    const z = this.zoom;
    this.glTime = (this.glTime || 0) + (this.paused ? 0 : Math.min(this.dt || 0, 100) / 1000);
    const gt = this.glTime;
    let glow = 1 + 0.025 * Math.sin(gt * 0.37) + 0.015 * Math.sin(gt * 0.91 + 1); // gassen lyser meget roligt op og ned
    let wave = [0, 0, 1];
    const wAge = t - this.waveStart;
    if (wAge >= 0 && wAge < 4500) {
      const k = 1 - wAge / 4500;
      wave = [holeR * z + wAge * 0.5, 6 * k * k * Math.sqrt(z) * (this.waveAmp || 1), 28 + wAge * 0.015];
      glow += 0.06 * Math.exp(-wAge / 500);
    }
    const cx = (this.w / 2) * z + this.panX;
    const cy = (this.h / 2) * z + this.panY;
    const scale = (holeR / BH_BC) * z;
    const fov = 0.9 * this.h; // himlen: pixels pr. radian, når kameraet drejer
    const F = this.formState;
    if (F && F.flash > 0) glow += 0.25 * F.flash; // antændelsen: skiven blusser op
    // Den lyse stjerne bag hullet (fast på himlen, som de andre stjerner)
    let lx = (LENS_LON + this.camAz) * fov;
    lx -= 2 * Math.PI * fov * Math.round(lx / (2 * Math.PI * fov)); // himlen går hele vejen rundt
    const ly = (LENS_LAT - (this.incR - CAM_INC0)) * fov;
    const lens = [lx / scale, ly / scale, 3.6, 1.3 / scale];
    // Den fjerne spiralgalakse (fast på himlen). Når kameraet drejer rundt, glider
    // den ind bag hullet og bøjes til buer og en ring
    let gx = (GAL_LON + this.camAz) * fov;
    gx -= 2 * Math.PI * fov * Math.round(gx / (2 * Math.PI * fov));
    const gy = (GAL_LAT - (this.incR - CAM_INC0)) * fov;
    const gal = [gx / scale, gy / scale, (GAL_R * fov) / scale, 0.65];
    // Jetstrålerne: vokser ud under introen, ellers fuld længde
    const jg = F ? F.jet : 1;
    const jet = this.settings.jets !== false && jg > 0 ? [JET_L * jg, JET_GAIN, gt, F ? F.jetHead : 0] : [0, 0, 0, 0];
    this.glr.quality = this.settings.quality; // ændres straks, når indstillingen ændres
    this.glr.render({
      cssW: this.w,
      cssH: this.h,
      dpr: this.dpr,
      dt: this.dt,
      cx,
      cy,
      scale,
      zoom: z,
      time: gt,
      wave,
      glow,
      exposure: 0.58 * (F ? F.expo : 1),
      form: F,
      spin: 0,
      kerr: this.kerr,
      inc: this.incR,
      az: this.camAz,
      f: fov,
      skyOff: [-this.camAz * fov, (this.incR - CAM_INC0) * fov],
      lens,
      gal,
      jet,
    });
  }

  kerrNow() {
    const a = Math.min(KERR_MAX, Math.max(0, +this.settings.spin || 0));
    const th = this.incR;
    const c = this._kerr;
    if (c && c.a === a && Math.abs(c.th - th) < 0.002) return c;
    const K = kerrShadow(a, th);
    K.th = th;
    this._kerr = K;
    return K;
  }

  // Holder billederne af hullet i passende skarphed. "Base" viser hele hullet.
  // Zoomer man ind, bygges et skarpere "detalje"-billede af det synlige udsnit.
  // Begge bygges lidt ad gangen, så grafen ikke hakker imens.
  updateHole(s, cx, cy) {
    const dpr = this.dpr || 1;
    const area = (BH_X1 - BH_X0) * (BH_Y1 - BH_Y0);
    const step = (p, k) => Math.pow(k, Math.round(Math.log(p) / Math.log(k)));
    const pb = Math.min(step(s * dpr, 1.25), Math.sqrt(380000 / area));
    if (!this.bhBase || this.bhBase.p !== pb) {
      if (!this.bhBasePend || this.bhBasePend.p !== pb) {
        this.bhBasePend = new BHImage(pb, BH_X0, BH_X1, BH_Y0, BH_Y1);
      }
      if (this.bhBasePend.build(this.bhBase ? 5 : 16)) {
        this.readyHole(this.bhBasePend);
        this.makeBloom(this.bhBasePend);
        this.bhBase = this.bhBasePend;
        this.bhBasePend = null;
      }
    }

    const out = { det: null, detCovers: false };
    const z = this.zoom;
    const want = step(s * Math.min(dpr, 1.5) * z, 2);
    if (!this.bhBase || want < this.bhBase.p * 1.5) {
      this.bhDet = this.bhDetPend = null; // ikke zoomet ind: spar hukommelse
      return out;
    }
    // Den synlige del af himlen omkring hullet (i M)
    const vx0 = Math.max(BH_X0, (-this.panX / z - cx) / s);
    const vx1 = Math.min(BH_X1, ((this.w - this.panX) / z - cx) / s);
    const vy0 = Math.max(BH_Y0, (cy - (this.h - this.panY) / z) / s);
    const vy1 = Math.min(BH_Y1, (cy + this.panY / z) / s);
    if (vx1 <= vx0 || vy1 <= vy0) {
      this.bhDet = this.bhDetPend = null; // hullet er uden for skærmen
      return out;
    }
    const covers = (im) => im && im.want === want && im.x0 <= vx0 && im.x1 >= vx1 && im.y0 <= vy0 && im.y1 >= vy1;
    if (!covers(this.bhDet) && !covers(this.bhDetPend)) {
      const mx = (vx1 - vx0) * 0.3;
      const my = (vy1 - vy0) * 0.3;
      const x0 = Math.max(BH_X0, vx0 - mx);
      const x1 = Math.min(BH_X1, vx1 + mx);
      const y0 = Math.max(BH_Y0, vy0 - my);
      const y1 = Math.min(BH_Y1, vy1 + my);
      const p = Math.min(want, Math.sqrt(450000 / ((x1 - x0) * (y1 - y0))));
      this.bhDetPend = new BHImage(p, x0, x1, y0, y1);
      this.bhDetPend.want = want;
    }
    if (this.bhDetPend && this.bhDetPend.build(6)) {
      this.readyHole(this.bhDetPend);
      this.bhDet = this.bhDetPend;
      this.bhDetPend = null;
    }
    const det = this.bhDet;
    if (det && det.p > this.bhBase.p * 1.2) {
      out.det = det;
      out.detCovers = det.x0 <= vx0 && det.x1 >= vx1 && det.y0 <= vy0 && det.y1 >= vy1;
    }
    return out;
  }

  // Gør et færdigbygget billede klar til at blive tegnet
  readyHole(im) {
    im.canvas = document.createElement("canvas");
    im.canvas.width = im.W;
    im.canvas.height = im.H;
    im.ctx = im.canvas.getContext("2d");
    im.data = new ImageData(im.img, im.W, im.H);
    this.paintHole(im);
    // Masken ændrer sig ikke, så den lægges på sit eget lærred én gang
    im.maskCanvas = document.createElement("canvas");
    im.maskCanvas.width = im.W;
    im.maskCanvas.height = im.H;
    im.maskCanvas.getContext("2d").putImageData(new ImageData(im.mask, im.W, im.H), 0, 0);
    im.mask = null;
  }

  // Lad gassen flytte sig og læg det nye billede på lærredet
  paintHole(im) {
    im.frame(this.bhTime || 0);
    im.ctx.putImageData(im.data, 0, 0);
  }

  // Glød: to slørede, små kopier af skiven, der tegnes store oven på
  makeBloom(im) {
    const mk = (cw, ch) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.ceil(cw));
      c.height = Math.max(1, Math.ceil(ch));
      return c;
    };
    im.bloomA = mk(im.W / 4, im.H / 4);
    let g = im.bloomA.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im.canvas, 0, 0, im.bloomA.width, im.bloomA.height);
    im.bloomB = mk(im.W / 16, im.H / 16);
    g = im.bloomB.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im.bloomA, 0, 0, im.bloomB.width, im.bloomB.height);
  }

  // ---------- Introen ved opstart ----------

  // Starter introen forfra (ved opstart og med knappen "Intro"). Selve
  // billedet regnes ud i introState() og tegnes af grafikkortet og 2D-laget
  startIntro() {
    const now = performance.now();
    this.introStart = now;
    this.jLastLine = -1;
    this.formWave = false; // tyngdebølgen ved antændelsen er ikke sendt endnu
    this.skipFlash = -1e9;
    this.nextWave = now + INTRO_MS + 4000; // de faste bølger venter, til introen er færdig
    this.introCam = true;
    this.focus = null;
    this.camGoal = null;
    this.vAz = 0;
    this.vInc = 0;
    this.zoom = this.zoomT = 0.1;
    this.panX = (this.w / 2) * (1 - this.zoom);
    this.panY = (this.h / 2) * (1 - this.zoom);
    this.meteors.length = 0;
    this.skyMet.length = 0;
    this.warpP = null;
    this.sound.formation(now);
  }

  // Ingen intro: alt starter færdigt
  noIntro() {
    this.introStart = -1e12;
    this.introCam = false;
    this.formWave = true;
    this.skipFlash = -1e9;
    this.zoom = this.zoomT = 1;
    this.panX = 0;
    this.panY = 0;
  }

  inIntro() {
    return performance.now() - this.introStart < INTRO_MS;
  }

  // Spring introen over: hop til det sidste sekund (kameraet lander roligt),
  // med et kort sort blink, så hoppet ikke ses
  skipIntro() {
    if (!this.inIntro()) return;
    const now = performance.now();
    this.introStart = now - (INTRO_MS - 1400);
    this.skipFlash = now;
    this.formWave = true;
    this.sound.stopFormation();
    this.warpP = null;
  }

  // Hvor langt en note er nået på vej ind under introen.
  // Giver null, når noten er på plads
  noteArrival(n, F) {
    if (!F || n.ring < 0) return null;
    const ringF = Math.max(0, n.ring) / Math.max(1, RINGS - 1);
    const dur = 1.7;
    const at = INTRO.NODES + (INTRO.NODES1 - INTRO.NODES - dur) * (0.7 * ringF + 0.3 * (n.arrH || 0));
    const age = F.s - at;
    if (age >= dur + 1.2) return null;
    const A = n.arr || (n.arr = {});
    A.age = age;
    A.dur = dur;
    A.lit = age <= 0 ? 0 : Math.min(1, age / 0.25);
    A.flash = age > dur ? Math.exp(-(age - dur) / 0.35) : 0;
    return A;
  }

  // Notens plads på vej ind: den kommer langt udefra og spiraler ind i sin
  // bane (P = banens punkt). e = 0 ved start, 1 når den er fanget
  arrivalPos(n, e, P, out) {
    const k = 1 - e;
    const D = 58; // starter så langt væk (M)
    const sw = 2.2 * k; // drejer rundt om hullet på vej ind
    const c = Math.cos(sw);
    const s = Math.sin(sw);
    const ox = n.from[0] * D - P[0];
    const oy = n.from[1] * D - P[1];
    const oz = n.from[2] * D - P[2];
    const kk = Math.pow(k, 1.7);
    out[0] = P[0] + (ox * c - oy * s) * kk;
    out[1] = P[1] + (ox * s + oy * c) * kk;
    out[2] = P[2] + oz * kk;
    return out;
  }

  // Notens punkt i dens bane til tiden tt (sekunder)
  orbitPos(n, tt, out) {
    const th = n.theta0 + n.omega * tt;
    const x = Math.cos(th) * n.orbR;
    const y = Math.sin(th) * n.orbR;
    const yi = y * n.ci;
    out[0] = x * n.cO - yi * n.sO;
    out[1] = x * n.sO + yi * n.cO;
    out[2] = y * n.si;
    return out;
  }

  // 2D-udgaven (uden grafikkort): stjernen tegnes som en glødende kugle
  drawStar2D(F, cx, cy, s) {
    if (!F || F.starB <= 0) return;
    const ctx = this.ctx;
    const r = F.starB * s;
    const ti = Math.max(0, Math.min(255, Math.round(((F.starT - 1000) / 6000) * 255)));
    const I = Math.min(1, F.starI * 0.9);
    const col = (k, a) =>
      `rgba(${Math.round(255 * Math.min(1, BH_BB[ti * 3] * k))}, ${Math.round(255 * Math.min(1, BH_BB[ti * 3 + 1] * k))}, ${Math.round(255 * Math.min(1, BH_BB[ti * 3 + 2] * k))}, ${a})`;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col(1.1 * I, 1));
    g.addColorStop(0.7, col(0.85 * I, 1));
    g.addColorStop(1, col(0.3 * I, 1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.8);
    halo.addColorStop(0, col(I, 0.35));
    halo.addColorStop(1, col(I, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(cx - r * 1.8, cy - r * 1.8, r * 3.6, r * 3.6);
    ctx.restore();
  }

  // ---------- Layout & tegning ----------

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const bar = this.contentEl.querySelector(".eh6-bar");
    const barH = bar ? bar.offsetHeight : 0;
    this.w = this.contentEl.clientWidth;
    this.h = Math.max(200, this.contentEl.clientHeight - barH);
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.canvas.style.width = this.w + "px";
    this.canvas.style.height = this.h + "px";
    if (this.glCanvas) {
      this.glCanvas.style.width = this.w + "px";
      this.glCanvas.style.height = this.h + "px";
    }
    if (this.starCanvas) {
      this.starCanvas.style.width = this.w + "px";
      this.starCanvas.style.height = this.h + "px";
    }
    this.dpr = dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Noterne kredser om hullet i 3D, hver i sin egen skrå bane, så de danner
  // en kugle af stjerner om hullet. Inderste skal kredser hurtigst. Kameraet
  // ser det hele fra vinklen (camAz, incR). Lyset fra noter bag hullet bøjes
  // rundt om det og giver et svagt spejlbillede på den anden side.
  // Giver punktet i "verden" (skærmen ved zoom 1).
  place(n) {
    const cx = this.w / 2;
    const cy = this.h / 2;
    const out = n.pl || (n.pl = { x: cx, y: cy, k: 1, vis: 1, gx: 0, gy: 0, ga: 0, back: false });
    out.k = 1;
    out.vis = 1;
    out.ga = 0;
    out.back = false;
    if (n.ring < 0) {
      out.x = cx;
      out.y = cy;
      return out;
    }
    const P = this.orbitPos(n, this.orbitT, this._P || (this._P = [0, 0, 0]));
    const A = n.arrNow;
    if (A && A.age < A.dur) {
      const e = Math.max(0, A.age / A.dur);
      this.arrivalPos(n, 1 - Math.pow(1 - e, 3), P, P);
    }
    return this.project(P[0], P[1], P[2], out);
  }

  // Et punkt i rummet (X, Y i skivens plan, Z op ad hullets akse, i M) ->
  // skærmen ved zoom 1. Bag hullet bøjes lyset (linseligningen), og der kommer
  // et spejlbillede på den anden side. Bruges af noter og stjerneskud
  project(X, Y, Z, out, noGhost) {
    const cx = this.w / 2;
    const cy = this.h / 2;
    const s = this.holeBase() / BH_BC; // skærmpixels pr. M ved zoom 1
    out.vis = 1;
    out.ga = 0;
    const ca = Math.cos(this.camAz);
    const sa = Math.sin(this.camAz);
    const ci = Math.cos(this.incR);
    const si = Math.sin(this.incR);
    const fwd = X * ca + Y * sa;
    const bx = Y * ca - X * sa; // mod højre på skærmen
    const by = Z * si - fwd * ci; // opad på skærmen
    const dz = fwd * si + Z * ci; // mod kameraet (+) eller bag hullet (-)
    const k = CAM_D / Math.max(8, CAM_D - dz); // perspektiv: nære ting lidt større
    out.k = k;
    out.back = dz < 0;
    // Ligger punktet på den anden side af gasskiven end kameraet, skjuler gassen
    // det delvist: find hvor sigtelinjen mod kameraet krydser skivens plan
    if (Z * ci < 0 && Math.abs(ci) > 0.02) {
      const tt = -Z / ci;
      const rho = Math.hypot(X + tt * ca * si, Y + tt * sa * si);
      const rin = this.kerr ? this.kerr.rin : BH_RIN;
      if (rho > rin * 0.8 && rho < BH_ROUT * 1.05) {
        const e0 = Math.min(1, (rho - rin * 0.8) / (rin * 0.4));
        const e1 = Math.min(1, Math.max(0, (BH_ROUT * 1.05 - rho) / (BH_ROUT * 0.65)));
        out.vis *= 1 - 0.82 * e0 * e1 * e1 * (this.formState ? this.formState.amount : 1);
      }
    }
    if (dz >= 0) {
      out.x = cx + s * k * bx;
      out.y = cy - s * k * by;
      return out;
    }
    // Bag hullet: løs linseligningen  r - alpha(r) * d * k = beta * k
    // (alpha = lysets afbøjning, 4/r + 15pi/(4 r^2), en god tilnærmelse uden for fotonringen)
    const d = -dz;
    const beta = Math.max(Math.hypot(bx, by), 1e-3);
    const ux = bx / beta;
    const uy = by / beta;
    const B = beta * k;
    const dk = d * k;
    let r = 0.5 * (B + Math.sqrt(B * B + 16 * dk));
    for (let i = 0; i < 4; i++) {
      const f = r - (4 / r + 11.781 / (r * r)) * dk - B;
      const fp = 1 + (4 / (r * r) + 23.562 / (r * r * r)) * dk;
      r = Math.max(BH_BC * 0.5, r - f / fp);
    }
    // Roterende hul: billedet bøjes som på grafikkortet (fuldt for lys langt bagfra,
    // mindre for noter tæt bag hullet, hvor lyset kun bøjes lidt)
    const K = this.kerr && this.kerr.a > 0.005 ? this.kerr : null;
    const km = K ? this._km || (this._km = [0, 0]) : null;
    const wk = dk / (dk + 8);
    let ix = r * ux;
    let iy = r * uy;
    if (K) {
      kerrMap(K, ix, iy, km);
      ix += (km[0] - ix) * wk;
      iy += (km[1] - iy) * wk;
    }
    out.x = cx + s * ix;
    out.y = cy - s * iy;
    out.vis *= Math.min(1, Math.max(0, (r / BH_BC - 1.02) / 0.08)); // skjult bag skyggen
    if (noGhost) return out; // spor o.l.: spejlbilledet bruges ikke (sparer tid)
    // Spejlbilledet på den modsatte side (kun hvis det ligger uden for skyggen):
    // løs  alpha(q) * dk - q - B = 0  ved halvering
    let lo = BH_BC * 1.03;
    if ((4 / lo + 11.781 / (lo * lo)) * dk - lo - B > 0) {
      let hi = lo * 2;
      for (let i = 0; i < 6 && (4 / hi + 11.781 / (hi * hi)) * dk - hi - B > 0; i++) hi *= 2;
      for (let i = 0; i < 14; i++) {
        const mid = 0.5 * (lo + hi);
        if ((4 / mid + 11.781 / (mid * mid)) * dk - mid - B > 0) lo = mid;
        else hi = mid;
      }
      const u = B / Math.sqrt(4 * dk); // afstand i forhold til Einstein-ringen
      const mu = (u * u + 2) / (2 * u * Math.sqrt(u * u + 4)) - 0.5; // hvor lyst spejlbilledet er
      out.ga = Math.min(1, Math.max(0, mu)) * 0.7;
      let gx = -lo * ux;
      let gy = -lo * uy;
      if (K) {
        kerrMap(K, gx, gy, km);
        gx += (km[0] - gx) * wk;
        gy += (km[1] - gy) * wk;
      }
      out.gx = cx + s * gx;
      out.gy = cy - s * gy;
    }
    return out;
  }

  // ---------- Stjerneskud ----------
  // Stjerneskuddene flyver forbi hullet og bøjes af tyngdekraften. Banerne
  // følger Einsteins ligning for kredsløb om et sort hul (Schwarzschild):
  // Newtons tyngdekraft plus et ekstra led tæt på hullet, så de kan slynges
  // hele vejen rundt eller fanges. Bag hullet bøjes deres lys, så man kan se
  // dem to steder på én gang. Farten er sat ned, så man kan følge dem.
  spawnMeteor(big) {
    const R = Math.random;
    const u = R() * 2 - 1;
    const a = R() * Math.PI * 2;
    const q = Math.sqrt(1 - u * u);
    const d0 = 60 + R() * 18;
    const p = [q * Math.cos(a) * d0, q * Math.sin(a) * d0, u * 0.75 * d0];
    // Sigt mod et punkt tæt på hullet: nogle kommer meget tæt på, de fleste flyver forbi
    const b = (big ? 3.5 : 4.5) + Math.pow(R(), 1.3) * 24;
    const tu = R() * 2 - 1;
    const ta = R() * Math.PI * 2;
    const tq = Math.sqrt(1 - tu * tu);
    const vx = tq * Math.cos(ta) * b - p[0];
    const vy = tq * Math.sin(ta) * b - p[1];
    const vz = tu * b - p[2];
    const vl = Math.hypot(vx, vy, vz) || 1;
    const sp = 0.3 + R() * 0.26; // i lysets hastighed (filmisk, ikke realistisk)
    const hot = R();
    this.meteors.push({
      p,
      v: [(vx / vl) * sp, (vy / vl) * sp, (vz / vl) * sp],
      hist: new Float32Array(MET_N * 3),
      hn: 0,
      hi: 0,
      ht: 0,
      age: 0,
      dead: -1,
      mag: big ? 1.5 + R() * 0.6 : 0.55 + R() * 0.7,
      col: hot < 0.2 ? [180, 200, 255] : hot < 0.7 ? [255, 226, 186] : [255, 176, 112],
    });
  }

  // Tyngdekraften på et stjerneskud (i M, lysets hastighed = 1):
  // a = -(M/r^2) (1 + 3 h^2/r^2), h = impulsmoment pr. masse
  meteorAcc(p, v, out) {
    const r2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
    const r = Math.sqrt(r2);
    const hx = p[1] * v[2] - p[2] * v[1];
    const hy = p[2] * v[0] - p[0] * v[2];
    const hz = p[0] * v[1] - p[1] * v[0];
    const h2 = hx * hx + hy * hy + hz * hz;
    const f = -(1 + (3 * h2) / r2) / (r2 * r);
    out[0] = f * p[0];
    out[1] = f * p[1];
    out[2] = f * p[2];
  }

  stepMeteors(dtMs, F) {
    const amt = Math.max(0, Math.min(3, Number(this.settings.meteors) || 0));
    const dt = this.paused ? 0 : Math.min(dtMs || 0, 60) / 1000;
    // Under introen først efter antændelsen, og færre mens noterne flyver ind
    // (kometerne fylder i forvejen, og det holder billedet glat)
    const on = F ? (F.s > INTRO.IGNITE + 1.2 ? (F.s > INTRO.NODES - 0.5 && F.s < INTRO.NODES1 + 0.5 ? 0.45 : 1) : 0) : 1;
    this.metAcc += dt * 4.2 * amt * on;
    while (this.metAcc >= 1) {
      this.metAcc -= 1;
      if (this.meteors.length < 120) this.spawnMeteor(Math.random() < 0.12);
    }
    const A = this._MA || (this._MA = [0, 0, 0]);
    const list = this.meteors;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      const p = m.p;
      const v = m.v;
      if (dt > 0) {
        m.age += dt;
        if (m.dead < 0) {
          // Sporet gemmes med faste tidsskridt, så det er lige langt på hurtige og langsomme computere
          let left = dt * MET_TS;
          const step = MET_DT * MET_TS;
          for (let guard = 0; left > 1e-9 && guard < 400; guard++) {
            const r = Math.hypot(p[0], p[1], p[2]);
            if (r < 2.1) {
              m.dead = 0; // faldt ind i hullet
              break;
            }
            const h = Math.min(left, step - m.ht, Math.max(0.02, 0.05 * r * Math.sqrt(r)));
            this.meteorAcc(p, v, A);
            v[0] += 0.5 * h * A[0];
            v[1] += 0.5 * h * A[1];
            v[2] += 0.5 * h * A[2];
            p[0] += h * v[0];
            p[1] += h * v[1];
            p[2] += h * v[2];
            this.meteorAcc(p, v, A);
            v[0] += 0.5 * h * A[0];
            v[1] += 0.5 * h * A[1];
            v[2] += 0.5 * h * A[2];
            left -= h;
            m.ht += h;
            if (m.ht >= step - 1e-9) {
              m.ht = 0;
              const o = m.hi * 3;
              m.hist[o] = p[0];
              m.hist[o + 1] = p[1];
              m.hist[o + 2] = p[2];
              m.hi = (m.hi + 1) % MET_N;
              if (m.hn < MET_N) m.hn++;
            }
          }
        } else {
          m.dead += dt;
        }
      }
      const r = Math.hypot(p[0], p[1], p[2]);
      if ((m.dead >= 0 && m.dead > 0.45) || r > 110 || m.age > 16) list.splice(i, 1);
    }
  }

  drawMeteors() {
    const list = this.meteors;
    if (!list.length) return;
    const ctx = this.ctx;
    const z = this.zoom;
    const cx = this.w / 2;
    const cy = this.h / 2;
    const hr = this.holeBase();
    const pts = this._mpts || (this._mpts = Array.from({ length: MET_N }, () => ({ x: 0, y: 0, k: 1, vis: 1, ga: 0, gx: 0, gy: 0, back: false, r: 0 })));
    const glow = this.glowFor("#fff0d8");
    const lw = 1 / Math.sqrt(z);
    // Et stykke af sporet, der springer hen over skyggen (billedet skifter side bag hullet), tegnes ikke
    const jumps = (ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      if (dx * dx + dy * dy > hr * hr * 2.2) return true;
      const mx = 0.5 * (ax + bx) - cx;
      const my = 0.5 * (ay + by) - cy;
      return mx * mx + my * my < hr * hr * 1.1;
    };
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    // Hvert spor lægges i få lag efter lysstyrke, så der kun tegnes få linjer pr. stjerneskud
    const NBK = 6;
    const bk = this._mbk || (this._mbk = Array.from({ length: NBK }, () => []));
    const gh = this._mgh || (this._mgh = []);
    for (const m of list) {
      const n = m.hn;
      if (n < 2) continue;
      const A = Math.min(1, m.age / 0.35) * (m.dead >= 0 ? Math.max(0, 1 - m.dead / 0.45) : 1);
      if (A <= 0.01) continue;
      for (let j = 0; j < n; j++) {
        const o = ((m.hi - n + j + MET_N) % MET_N) * 3;
        const X = m.hist[o];
        const Y = m.hist[o + 1];
        const Zc = m.hist[o + 2];
        const q = this.project(X, Y, Zc, pts[j]);
        q.r = Math.hypot(X, Y, Zc);
      }
      for (const g of bk) g.length = 0;
      gh.length = 0;
      let gsum = 0;
      for (let j = 1; j < n; j++) {
        const a = pts[j - 1];
        const b = pts[j];
        const fr = j / (n - 1);
        const red = Math.sqrt(Math.max(0, 1 - 2.1 / Math.max(b.r, 2.1))); // lyset mister energi tæt på hullet
        const lv = Math.pow(fr, 1.4) * red * Math.min(a.vis, b.vis);
        const back = a.back || b.back;
        if (lv > 0.01 && !(back && jumps(a.x, a.y, b.x, b.y))) {
          // Blød kurve: fra midten af forrige stykke, bøjet gennem punktet a, til midten af dette
          const c = j > 1 ? pts[j - 2] : a;
          const smooth = j > 1 && !(c.back !== a.back) && !(c.back && jumps(c.x, c.y, a.x, a.y));
          const sx = smooth ? 0.5 * (c.x + a.x) : a.x;
          const sy = smooth ? 0.5 * (c.y + a.y) : a.y;
          const ex = j < n - 1 ? 0.5 * (a.x + b.x) : b.x;
          const ey = j < n - 1 ? 0.5 * (a.y + b.y) : b.y;
          const g = bk[Math.min(NBK - 1, Math.floor(lv * NBK))];
          g.push(sx, sy, smooth ? a.x : 0.5 * (sx + ex), smooth ? a.y : 0.5 * (sy + ey), ex, ey);
          if (j === n - 1 && ex !== b.x) g.push(ex, ey, ex, ey, b.x, b.y);
        }
        // Spejlbilledet bag hullet
        const ga = Math.pow(fr, 1.4) * red * Math.min(a.ga, b.ga);
        if (ga > 0.01 && a.back && b.back && !jumps(a.gx, a.gy, b.gx, b.gy)) {
          gh.push(a.gx, a.gy, b.gx, b.gy);
          gsum += ga;
        }
      }
      const [cr, cg, cb] = m.col;
      const kk = Math.min(1.4, pts[n - 1].k);
      for (let i = 0; i < NBK; i++) {
        const g = bk[i];
        if (!g.length) continue;
        const lvb = (i + 0.5) / NBK;
        const frb = Math.pow(lvb, 0.714); // omtrent hvor langt fremme i sporet laget ligger
        const ff = frb * frb;
        ctx.strokeStyle = `rgba(${(cr + (255 - cr) * ff) | 0}, ${(cg + (255 - cg) * ff) | 0}, ${(cb + (255 - cb) * ff) | 0}, ${(A * lvb).toFixed(3)})`;
        ctx.lineWidth = (0.35 + 1.9 * frb) * m.mag * kk * lw;
        ctx.beginPath();
        for (let j = 0; j < g.length; j += 6) {
          ctx.moveTo(g[j], g[j + 1]);
          ctx.quadraticCurveTo(g[j + 2], g[j + 3], g[j + 4], g[j + 5]);
        }
        ctx.stroke();
      }
      if (gh.length) {
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${Math.min(1, (A * gsum) / (gh.length / 4)).toFixed(3)})`;
        ctx.lineWidth = 1.0 * m.mag * lw;
        ctx.beginPath();
        for (let j = 0; j < gh.length; j += 4) {
          ctx.moveTo(gh[j], gh[j + 1]);
          ctx.lineTo(gh[j + 2], gh[j + 3]);
        }
        ctx.stroke();
      }
      // Hovedet: et lille, lyst glimt
      const hd = pts[n - 1];
      const red = Math.sqrt(Math.max(0, 1 - 2.1 / Math.max(hd.r, 2.1)));
      const ha = A * red * hd.vis;
      if (ha > 0.01) {
        const gr = 6 * m.mag * Math.min(1.4, hd.k) * lw;
        ctx.globalAlpha = Math.min(1, ha);
        ctx.drawImage(glow, hd.x - gr, hd.y - gr, gr * 2, gr * 2);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  // ---------- Stjernen, der rives over ----------
  tdeStart() {
    // Banen lægges i forhold til kameraet ved det nærmeste punkt: til venstre
    // for hullet, og planet vippet mod kameraet, så strømmen ses åben
    const cam = introCamera(TDE.SP);
    const ca = Math.cos(cam.az);
    const sa = Math.sin(cam.az);
    const ci = Math.cos(cam.inc);
    const si = Math.sin(cam.inc);
    const C = [ca * si, sa * si, ci];
    const R = [-sa, ca, 0];
    const U = [-ca * ci, -sa * ci, si];
    const N = [0, 1, 2].map((i) => C[i] * Math.cos(TDE.AL) + U[i] * Math.sin(TDE.AL));
    const E = [-R[0], -R[1], -R[2]];
    const Q = [N[1] * E[2] - N[2] * E[1], N[2] * E[0] - N[0] * E[2], N[0] * E[1] - N[1] * E[0]];
    // Farten i det nærmeste punkt, så banen netop vender dér (med Einsteins ekstra led)
    const rp = TDE.RP;
    const vp = Math.sqrt(((TDE.E0 + 1 / rp) * 2 * rp * rp * rp) / (rp - 2)) / rp;
    const p = E.map((x) => x * rp);
    const v = Q.map((x) => x * vp);
    this.tdeInt(p, v, -(TDE.SP - TDE.S0) * TDE.TS); // regnes baglæns til starten
    this.tde = { t: TDE.S0, p, v, parts: null };
  }

  // Flyt et stykke gas T (M) frem i tiden (baglæns, hvis T < 0). false = slugt af hullet
  tdeInt(p, v, T) {
    const A = this._TA || (this._TA = [0, 0, 0]);
    const sg = T < 0 ? -1 : 1;
    let left = Math.abs(T);
    for (let g = 0; left > 1e-9 && g < 4000; g++) {
      const r = Math.hypot(p[0], p[1], p[2]);
      if (r < 2.1) return false;
      const h = sg * Math.min(left, Math.max(0.01, 0.03 * r * Math.sqrt(r)));
      this.meteorAcc(p, v, A);
      v[0] += 0.5 * h * A[0];
      v[1] += 0.5 * h * A[1];
      v[2] += 0.5 * h * A[2];
      p[0] += h * v[0];
      p[1] += h * v[1];
      p[2] += h * v[2];
      this.meteorAcc(p, v, A);
      v[0] += 0.5 * h * A[0];
      v[1] += 0.5 * h * A[1];
      v[2] += 0.5 * h * A[2];
      left -= Math.abs(h);
    }
    return true;
  }

  // Følger introens ur (ikke billedfrekvensen), så strømmen rammer skiven præcis ved antændelsen
  stepTDE(F) {
    if (!F || F.s < TDE.S0 || F.s > TDE.END) {
      this.tde = null;
      return;
    }
    if (!this.tde || this.tde.t > F.s + 0.05) this.tdeStart();
    const T = this.tde;
    const hs = (i, k) => {
      const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let g = 0; T.t < F.s - 1e-6 && g < 800; g++) {
      const d = Math.min(0.01, F.s - T.t);
      if (!T.parts) {
        const r = Math.hypot(T.p[0], T.p[1], T.p[2]);
        const rv = T.p[0] * T.v[0] + T.p[1] * T.v[1] + T.p[2] * T.v[2];
        if (r < TDE.RT && rv < 0) {
          // Stjernen rives over: den strækkes ud mod hullet og bliver til en strøm af gas
          const er = [T.p[0] / r, T.p[1] / r, T.p[2] / r];
          T.parts = [];
          for (let i = 0; i < TDE.NP; i++) {
            const u = (i / (TDE.NP - 1)) * 2 - 1;
            const p = [0, 1, 2].map((k) => T.p[k] + er[k] * u * TDE.L0 + (hs(i, k) - 0.5) * 0.12);
            const v = [0, 1, 2].map((k) => T.v[k] * (1 - TDE.KV * u));
            T.parts.push({ p, v, alive: true });
          }
        } else this.tdeInt(T.p, T.v, d * TDE.TS);
      } else {
        for (const q of T.parts) if (q.alive && !this.tdeInt(q.p, q.v, d * TDE.TS)) q.alive = false;
      }
      T.t += d;
    }
  }

  drawTDE(F) {
    const T = this.tde;
    if (!T || !F) return;
    const sm = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const fade = sm(TDE.S0, TDE.S0 + 0.8, F.s) * (1 - sm(13.6, TDE.END, F.s));
    if (fade <= 0.005) return;
    const ctx = this.ctx;
    const z = this.zoom;
    const lw = 1 / Math.sqrt(z);
    const cx = this.w / 2;
    const cy = this.h / 2;
    const hr = this.holeBase();
    const q = this._TQ2 || (this._TQ2 = { x: 0, y: 0, k: 1, vis: 1, ga: 0, gx: 0, gy: 0, back: false });
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (!T.parts) {
      // Stjernen: gul-hvid. Tæt på tidevandsradius begynder den at blive trukket ud mod hullet
      const r = Math.hypot(T.p[0], T.p[1], T.p[2]);
      const st = 1 + 1.7 * sm(TDE.RT * 1.9, TDE.RT, r);
      const glow = this.glowFor("#fff2dc");
      const one = (x, y, a, k) => {
        if (a <= 0.01) return;
        const gr = 20 * lw * k;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(y - cy, x - cx));
        ctx.globalAlpha = Math.min(1, a);
        ctx.drawImage(glow, -gr * st, -gr, gr * 2 * st, gr * 2);
        ctx.drawImage(glow, -gr * st * 0.45, -gr * 0.45, gr * 0.9 * st, gr * 0.9);
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3 * lw * k * st, (2.3 * lw * k) / Math.sqrt(st), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      this.project(T.p[0], T.p[1], T.p[2], q);
      one(q.x, q.y, fade * q.vis, Math.min(1.4, q.k));
      if (q.back && q.ga > 0.02) one(q.gx, q.gy, fade * q.ga, 0.7);
      ctx.restore();
      return;
    }
    // Strømmen af gas: tegnes som en sammenhængende tråd i den rækkefølge, den blev revet ud
    const P = T.parts;
    const n = P.length;
    if (!this._tdeB || this._tdeB.n !== n) {
      this._tdeB = { n, x: new Float32Array(n), y: new Float32Array(n), b: new Float32Array(n), bk: new Uint8Array(n), gx: new Float32Array(n), gy: new Float32Array(n), ga: new Float32Array(n) };
    }
    const B = this._tdeB;
    for (let i = 0; i < n; i++) {
      const p = P[i];
      if (!p.alive) {
        B.b[i] = -1;
        continue;
      }
      const r = Math.hypot(p.p[0], p.p[1], p.p[2]);
      this.project(p.p[0], p.p[1], p.p[2], q);
      B.x[i] = q.x;
      B.y[i] = q.y;
      B.bk[i] = q.back ? 1 : 0;
      B.gx[i] = q.gx;
      B.gy[i] = q.gy;
      B.ga[i] = q.back ? q.ga : 0;
      // Varmere jo tættere på hullet (gassen presses sammen og gnider mod sig selv),
      // men helt inde ved hullet mister lyset energi og bliver svagt og rødt
      const heat = Math.min(2.2, Math.pow(9 / r, 1.2));
      const red = 1 - 2.1 / Math.max(r, 2.1);
      // Strømmen klumper sig sammen af sin egen tyngdekraft: lysere og mørkere knuder
      const clump = 0.62 + 0.38 * Math.sin(i * 0.23 + 1.7 * Math.sin(i * 0.071));
      B.b[i] = heat * red * q.vis * clump;
    }
    const NB = 6;
    const maxD = 34 / z; // længere stykker er to forskellige grene: tegnes ikke
    const jumps = (ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      if (dx * dx + dy * dy > maxD * maxD) return true;
      const mx = 0.5 * (ax + bx) - cx;
      const my = 0.5 * (ay + by) - cy;
      return mx * mx + my * my < hr * hr * 1.1;
    };
    const seg = this._tdeS || (this._tdeS = Array.from({ length: NB }, () => []));
    for (const g of seg) g.length = 0;
    const ghost = this._tdeG || (this._tdeG = []);
    ghost.length = 0;
    for (let i = 1; i < n; i++) {
      const b0 = B.b[i - 1];
      const b1 = B.b[i];
      if (b0 < 0 || b1 < 0) continue;
      const lv = Math.min(1, (Math.min(b0, b1) * fade) / 1.6);
      if (lv > 0.01 && !jumps(B.x[i - 1], B.y[i - 1], B.x[i], B.y[i])) {
        seg[Math.min(NB - 1, Math.floor(lv * NB))].push(B.x[i - 1], B.y[i - 1], B.x[i], B.y[i]);
      }
      if (B.bk[i - 1] && B.bk[i] && Math.min(B.ga[i - 1], B.ga[i]) > 0.03 && !jumps(B.gx[i - 1], B.gy[i - 1], B.gx[i], B.gy[i])) {
        ghost.push(B.gx[i - 1], B.gy[i - 1], B.gx[i], B.gy[i]);
      }
    }
    ctx.lineCap = "round";
    const path = (g) => {
      ctx.beginPath();
      for (let j = 0; j < g.length; j += 4) {
        ctx.moveTo(g[j], g[j + 1]);
        ctx.lineTo(g[j + 2], g[j + 3]);
      }
    };
    for (let k = 0; k < NB; k++) {
      const g = seg[k];
      if (!g.length) continue;
      const lv = (k + 0.5) / NB;
      // Fra glødende orange (køligere gas) til næsten hvid (den varmeste)
      const col = `${255}, ${(150 + 95 * lv) | 0}, ${(80 + 140 * lv) | 0}`;
      path(g);
      // Tre lag: bred, svag glød af gas, en smallere glød og en lys kerne
      ctx.strokeStyle = `rgba(255, 130, 60, ${(0.05 * lv).toFixed(3)})`;
      ctx.lineWidth = 18 * lw;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${col}, ${(0.15 * lv).toFixed(3)})`;
      ctx.lineWidth = 6 * lw;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${col}, ${(0.9 * lv).toFixed(3)})`;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();
    }
    if (ghost.length) {
      path(ghost);
      ctx.strokeStyle = `rgba(255, 200, 150, ${(0.35 * fade).toFixed(3)})`;
      ctx.lineWidth = 0.9 * lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fjerne stjerneskud på himlen bag hullet: hurtige, tynde striber
  stepSkyMeteors(dtMs, F) {
    const amt = Math.max(0, Math.min(3, Number(this.settings.meteors) || 0));
    const dt = this.paused ? 0 : Math.min(dtMs || 0, 60) / 1000;
    const on = F ? F.expo * (1 - F.warpA) : 1;
    this.skyAcc += dt * 1.6 * amt * on;
    while (this.skyAcc >= 1) {
      this.skyAcc -= 1;
      if (this.skyMet.length > 30) continue;
      const R = Math.random;
      const dir = R() < 0.5 ? 1 : -1;
      const ang = 0.25 + R() * 0.45;
      const sp = 650 + R() * 700;
      this.skyMet.push({
        x: R() * this.w,
        y: R() * this.h * 0.75,
        vx: Math.cos(ang) * sp * dir,
        vy: Math.sin(ang) * sp,
        life: 0.45 + R() * 0.6,
        age: 0,
        len: 0.09 + R() * 0.08,
      });
    }
    for (let i = this.skyMet.length - 1; i >= 0; i--) {
      const s = this.skyMet[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.age > s.life) this.skyMet.splice(i, 1);
    }
  }

  // Tegnes i skærmkoordinater. Inde i skyggen slipper intet lys ud
  drawSkyMeteors() {
    if (!this.skyMet.length) return;
    const ctx = this.ctx;
    const hr = this.holeBase() * this.zoom;
    const hx = (this.w / 2) * this.zoom + this.panX;
    const hy = (this.h / 2) * this.zoom + this.panY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.w, this.h);
    ctx.arc(hx, hy, hr * 1.05, 0, Math.PI * 2);
    ctx.clip("evenodd");
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const s of this.skyMet) {
      const k = s.age / s.life;
      const a = Math.sin(Math.PI * Math.min(1, k)) * 0.75;
      const tx = s.x - s.vx * s.len;
      const ty = s.y - s.vy * s.len;
      const g = ctx.createLinearGradient(tx, ty, s.x, s.y);
      g.addColorStop(0, "rgba(255, 236, 205, 0)");
      g.addColorStop(1, `rgba(255, 240, 215, ${a.toFixed(3)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Warp-flyvningen i starten af introen: stjerner suser forbi kameraet
  // Rejsen: kameraet flyver mod hullet med op til 0,8 gange lysets hastighed.
  // Selve rejsen er filmisk, men det, man ser, er rigtig fysik:
  // - aberration: stjernerne samles foran én, også dem der egentlig er ude til siden
  // - Doppler: stjerner forude bliver blå og lyse, dem ude i kanten røde og svage
  drawWarp(F) {
    if (!F || F.warpA <= 0.005) return;
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const cx = w / 2;
    const cy = h / 2;
    const fz = 0.13 * Math.max(w, h);
    const dt = this.paused ? 0 : Math.min(this.dt || 0, 60) / 1000;
    if (!this.warpP) {
      this.warpP = Array.from({ length: 900 }, () => ({
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: -0.5 + Math.random() * 1.5,
        T: 2800 + Math.pow(Math.random(), 1.6) * 8000, // stjernens egen farvetemperatur (K)
      }));
    }
    const beta = 0.8 * Math.pow(F.warp, 1.2); // fart i forhold til lyset
    const gam = 1 / Math.sqrt(1 - beta * beta);
    const v = 0.03 + 1.7 * F.warp; // fart gennem stjernefeltet (dybde pr. sekund)
    const tail = 0.012 + 0.1 * F.warp; // stribens længde (i dybde)
    // Retningen man ser en stjerne i, når man bevæger sig (aberration) og dens Doppler-faktor
    const A = this._WA || (this._WA = [0, 0, 0]);
    const app = (x, y, z) => {
      const rho = Math.hypot(x, y);
      const c0 = z / Math.hypot(rho, z);
      const cp = (c0 + beta) / (1 + beta * c0);
      if (cp < 0.06) return false; // bag kameraet
      const k = (fz * Math.sqrt(1 - cp * cp)) / cp / Math.max(rho, 1e-6);
      A[0] = cx + x * k;
      A[1] = cy + y * k;
      A[2] = 1 / (gam * (1 - beta * cp));
      return true;
    };
    // Striberne lægges i grupper efter farve og lysstyrke, så der tegnes få linjer ad gangen
    const NB = 5;
    const NC = 8;
    const LT0 = Math.log(1600);
    const LT1 = Math.log(26000);
    const groups = this._WG || (this._WG = Array.from({ length: NB * NC }, () => []));
    for (const g of groups) g.length = 0;
    for (const p of this.warpP) {
      p.z -= v * dt;
      if (p.z <= -0.5) {
        p.z = 1;
        p.x = Math.random() * 2 - 1;
        p.y = Math.random() * 2 - 1;
      }
      if (!app(p.x, p.y, p.z)) continue;
      const x0 = A[0];
      const y0 = A[1];
      const D = A[2];
      if (x0 < -50 || x0 > w + 50 || y0 < -50 || y0 > h + 50) continue;
      if (!app(p.x, p.y, p.z + tail)) continue;
      const x1 = A[0];
      const y1 = A[1];
      const near = Math.min(1, (1 - Math.min(1, Math.abs(p.z))) * 1.3 + 0.15);
      const lum = Math.min(1.6, 0.45 * D * D * D); // lyset bundtes forud (relativistisk beaming)
      const br = near * lum * (0.4 + 0.6 * Math.min(1, F.warp * 1.5 + 0.2));
      if (br < 0.03) continue;
      const ci = Math.max(0, Math.min(NC - 1, Math.floor(((Math.log(p.T * D) - LT0) / (LT1 - LT0)) * NC)));
      const bi = Math.max(0, Math.min(NB - 1, Math.floor(Math.min(1, br) * NB)));
      groups[ci * NB + bi].push(x1, y1, x0, y0);
    }
    if (!this._WC) {
      // Farven for hver gruppe: sortlegemefarve ved gruppens temperatur
      this._WC = [];
      for (let i = 0; i < NC; i++) {
        const t = Math.exp(LT0 + ((i + 0.5) / NC) * (LT1 - LT0)) / 100;
        const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
        const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755);
        const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
        const cl = (x) => Math.round(Math.max(0, Math.min(255, x)));
        this._WC.push(`${cl(r)}, ${cl(g)}, ${cl(b)}`);
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // Forude smelter de mange blåforskudte stjerner sammen til et svagt, blåhvidt skær
    const glow = F.warp * F.warp * F.warpA;
    if (glow > 0.01) {
      const gr = fz * (0.25 + 0.5 * (1 - beta));
      const g0 = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
      g0.addColorStop(0, `rgba(190, 215, 255, ${(0.32 * glow).toFixed(3)})`);
      g0.addColorStop(0.4, `rgba(150, 180, 255, ${(0.1 * glow).toFixed(3)})`);
      g0.addColorStop(1, "rgba(120, 150, 255, 0)");
      ctx.fillStyle = g0;
      ctx.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
    }
    ctx.lineCap = "round";
    for (let ci = 0; ci < NC; ci++) {
      for (let bi = 0; bi < NB; bi++) {
        const g = groups[ci * NB + bi];
        if (!g.length) continue;
        const a = ((bi + 0.5) / NB) * F.warpA;
        ctx.strokeStyle = `rgba(${this._WC[ci]}, ${a.toFixed(3)})`;
        ctx.lineWidth = 0.5 + (1.5 * bi) / NB;
        ctx.beginPath();
        for (let j = 0; j < g.length; j += 4) {
          ctx.moveTo(g[j], g[j + 1]);
          ctx.lineTo(g[j + 2], g[j + 3]);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  loop(now) {
    if (this.closed) return;
    // Næste billede bestilles først, så en fejl aldrig kan stoppe animationen
    this.frame = requestAnimationFrame((t) => this.loop(t));
    // Browserens tidsstempel kan ligge lidt før det forrige: tiden går aldrig baglæns
    const dt = Math.max(0, now - this.lastTime);
    this.lastTime = Math.max(this.lastTime, now);
    this.dt = dt;
    if (!this.paused) this.orbitT += Math.min(dt, 100) / 1000;
    // Lyd til/fra kan ændres i indstillingerne, mens grafen er åben
    const muted = !this.settings.sound;
    if (this.sound && this.sound.muted !== muted) {
      this.sound.muted = muted;
      if (muted) this.sound.stopFormation();
      if (this.muteBtn) this.muteBtn.setText(muted ? i18n("soundOff") : i18n("soundOn"));
    }
    try {
      this.moveCamera(Math.min(dt, 50));
      this.draw();
    } catch (e) {
      if (!this.loggedError) console.error("Event Horizon:", e);
      this.loggedError = true;
    }
  }

  // Kameraet glider videre, når man slipper musen, og bremser blødt op
  moveCamera(dt) {
    const TAU = Math.PI * 2;
    const now = performance.now();
    const ie = now - this.introStart;
    if (this.introCam && ie < INTRO_MS) {
      // Introen: kameraet kommer langt vækfra, højt oppe. Det drejer rundt om
      // hullet og daler ned til den næsten vandrette vinkel, som i Interstellar.
      // Det slutter præcis i startvisningen, så der ikke kommer et hop
      const ic = introCamera(ie / 1000);
      this.camAz = ic.az;
      this.camInc = ic.inc;
      this.zoomT = ic.zoom;
    } else if (this.introCam) {
      this.introCam = false;
      this.camAz = 0;
      this.camInc = CAM_INC0;
      this.zoomT = 1;
      this.lastInput = now; // kameraet venter lidt, før det selv begynder at dreje
    }
    // Turen: næste scene, når tiden er gået
    if (this.tour && now - this.tour.t > TOUR_MS) {
      this.tour.i = (this.tour.i + 1) % (SCENES.length - 1);
      this.tour.t = now;
      this.goScene(SCENES[this.tour.i]);
    }
    if (this.camGoal) {
      // Kameraet glider blødt hen til en scene (eller hjem: "Nulstil visning")
      const G = this.camGoal === true ? { inc: CAM_INC0, az: 0 } : this.camGoal;
      let da = 0;
      const kk = 1 - Math.exp(-dt / 550); // målt i tid, så det tager lige lang tid på alle computere
      if (G.az !== undefined) {
        da = this.camAz - G.az;
        da -= TAU * Math.round(da / TAU); // korteste vej
        this.camAz -= da * kk;
      }
      this.camInc += (G.inc - this.camInc) * kk;
      if (Math.abs(da) < 1e-3 && Math.abs(G.inc - this.camInc) < 1e-3) this.camGoal = null;
    } else if (!this.orbiting && (this.vAz || this.vInc)) {
      this.camAz += this.vAz * dt;
      this.camInc += this.vInc * dt;
      const f = Math.pow(0.04, dt / 1000); // bremser blødt op på under et sekund
      this.vAz *= f;
      this.vInc *= f;
      if (Math.abs(this.vAz) < 1e-7) this.vAz = 0;
      if (Math.abs(this.vInc) < 1e-7) this.vInc = 0;
    }
    // Kameraet glider selv langsomt rundt om hullet, når man ikke rører noget
    const idle = !this.introCam && !this.orbiting && !this.dragNode && !this.focus && !this.camGoal && !this.vAz && !this.vInc && !this.paused;
    if ((this.settings.autoOrbit || this.tour) && idle && now - this.lastInput > (this.tour ? 1500 : 5000)) {
      this.autoK = Math.min(1, (this.autoK || 0) + dt / 3000);
      this.camAz += dt * 0.00005 * this.autoK * this.autoK;
    } else {
      this.autoK = 0;
    }
    this.camAz -= TAU * Math.round(this.camAz / TAU); // hold vinklen mellem -pi og pi
    if (!this.glr) this.camInc = BH_INC; // 2D-udgaven kan kun tegne hullet fra én vinkel
    this.camInc = Math.min(CAM_INC_MAX, Math.max(CAM_INC_MIN, this.camInc));
  }

  draw() {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    if (!ctx || !w || !h) return;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    const t = performance.now();
    // Introen (null, når den er slut)
    const F = (this.formState = introState((t - this.introStart) / 1000));
    this.stepMeteors(this.dt, F);
    this.stepSkyMeteors(this.dt, F);
    this.stepTDE(F);
    // "Spring over" vises kun under introen
    const showSkip = !!F;
    if (this.skipBtn && this.skipShown !== showSkip) {
      this.skipBtn.style.display = showSkip ? "" : "none";
      this.skipShown = showSkip;
    }
    // Kort sort blink, når introen springes over
    const skipK = Math.min(1, Math.max(0, (t - this.skipFlash) / 450));
    const op = skipK < 1 ? String(skipK) : "";
    if (this.canvas.style.opacity !== op) this.canvas.style.opacity = op;
    if (this.starCanvas && this.starCanvas.style.opacity !== op) this.starCanvas.style.opacity = op;

    if (!this.glr) {
      // Baggrund: næsten sort med et svagt violet skær
      const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, "#0d0a14");
      bg.addColorStop(0.5, "#050309");
      bg.addColorStop(1, "#000000");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // Mørk vignet: kanterne forsvinder i mørke
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(0, 0, 0, 0.85)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Stjerner i baggrunden (blinker blidt). Hullets tyngdekraft bøjer lyset
      // fra stjernerne bag det: de skubbes ud mod en ring (Einstein-ringen),
      // lyser op tæt på den og får et svagt spejlbillede på den anden side.
      const hR = this.holeBase() * this.zoom; // skyggen på skærmen
      const hx = (w / 2) * this.zoom + this.panX;
      const hy = (h / 2) * this.zoom + this.panY;
      const tE2 = (hR * 2.2) ** 2;
      const skyA = F ? F.expo : 1;
      ctx.fillStyle = "#fff";
      for (const s of this.stars) {
        const a = s.a * (0.65 + 0.35 * Math.sin(t * 0.002 + s.tw)) * skyA;
        const dx = s.x * w - hx;
        const dy = s.y * h - hy;
        const d = Math.hypot(dx, dy) || 0.01;
        const q = Math.sqrt(d * d + 4 * tE2);
        const u2 = (d * d) / tE2;
        const mu = (u2 + 2) / Math.sqrt(u2 * (u2 + 4)); // hvor meget lyset forstærkes
        const k1 = (d + q) / (2 * d);
        ctx.globalAlpha = Math.min(1, a * Math.min(3, (mu + 1) / 2));
        ctx.beginPath();
        ctx.arc(hx + dx * k1, hy + dy * k1, s.r, 0, Math.PI * 2);
        ctx.fill();
        const d2 = (q - d) / 2; // spejlbilledet ligger inden for ringen
        if (d2 > hR * 1.08) {
          const k2 = -d2 / d;
          ctx.globalAlpha = Math.min(1, a * Math.min(2, (mu - 1) / 2));
          ctx.beginPath();
          ctx.arc(hx + dx * k2, hy + dy * k2, s.r * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    } // slut på 2D-baggrund

    // Tyngdebølgen ved antændelsen: en kraftig krusning i rummet
    if (F && !this.formWave && F.s >= INTRO.IGNITE) {
      this.formWave = true;
      this.waveStart = t;
      this.waveAmp = 2.6;
    }

    // Zoom ind på den valgte stjerne og følg den, indtil man selv flytter
    if (this.focus && this.focus.px !== undefined && !this.orbiting && !this.dragNode) {
      const tz = 3.6; // v3: 5, men hullet er større nu
      this.zoom += (tz - this.zoom) * 0.08;
      const tpx = w / 2 - this.focus.px * this.zoom;
      const tpy = h / 2 - this.focus.py * this.zoom;
      this.panX += (tpx - this.panX) * 0.12;
      this.panY += (tpy - this.panY) * 0.12;
    } else {
      // Ellers er hullet midten: zoom glider blødt, og hullet glider hjem til midten
      const hx = (w / 2) * this.zoom + this.panX;
      const hy = (h / 2) * this.zoom + this.panY;
      this.zoom += (this.zoomT - this.zoom) * 0.15;
      this.panX = hx + (w / 2 - hx) * 0.1 - (w / 2) * this.zoom;
      this.panY = hy + (h / 2 - hy) * 0.1 - (h / 2) * this.zoom;
    }

    // Antændelsen ryster kameraet kort (lægges kun på i dette billede)
    let shx = 0;
    let shy = 0;
    if (F && F.s > INTRO.IGNITE && F.s < INTRO.IGNITE + 2.5) {
      const e = Math.exp(-(F.s - INTRO.IGNITE) / 0.45) * 6;
      shx = e * Math.sin(F.s * 83.1);
      shy = e * Math.sin(F.s * 67.7 + 1.3);
    }
    this.panX += shx;
    this.panY += shy;

    // Kameraets vinkel driver meget langsomt (filmisk), oven på den man selv vælger
    const gt = this.glTime || 0;
    const drift = this.glr ? ((2.0 * Math.sin((gt * Math.PI * 2) / 150) + 0.6 * Math.sin((gt * Math.PI * 2) / 53)) * Math.PI) / 180 : 0;
    this.incR = Math.min(CAM_INC_MAX, Math.max(CAM_INC_MIN, this.camInc + drift));

    // Det roterende hul (Kerr): skyggens form fra kameraets vinkel (bruges af både
    // grafikkortet og 2D-tegningen, så noterne skjules bag den rigtige skygge)
    this.kerr = this.glr ? this.kerrNow() : null;

    // Grafikkortet tegner rummet og hullet med det samme kamera
    if (this.glr) this.renderGL(t);

    // Fjerne stjerneskud på himlen, bag alt andet
    this.drawSkyMeteors();

    // Verden (noder, hul, bølge, klik) følger kameraet
    ctx.save();
    ctx.translate(this.panX, this.panY);
    ctx.scale(this.zoom, this.zoom);

    // Find nye positioner. Den trukne note følger musen direkte. De andre
    // glider blødt hen til deres bane, så de ikke hopper, når de slippes.
    // Under introen flyver noterne ind udefra og fanges i deres bane
    this.stepTime(this.dt);
    const tm = this.timeOn ? this.timeState() : null;
    const glideK = Math.pow(0.9, Math.min(4, (this.dt || 16) / 16.7));
    let shownNow = 0;
    for (const n of this.nodes) {
      const A = (n.arrNow = this.noteArrival(n, F));
      const p = this.place(n);
      let lit = A ? A.lit : 1;
      let flash = A ? A.flash : 0;
      // Nye noter fødes med et glimt, noter der vises igen (filter) toner frem,
      // og i tidsmaskinen findes kun de noter, der var skrevet på den dato
      if (n.born || n.fadeIn || tm) {
        const L = this.lifeOf(n, t, tm);
        lit *= L.lit;
        flash = Math.max(flash, L.flash);
      }
      n.lv = lit;
      n.flash = flash;
      if (lit > 0.5) shownNow++;
      if (lit < 1) {
        p.vis *= lit;
        p.ga *= lit;
      }
      if (n === this.dragNode) {
        n.ox = n.dragX - p.x;
        n.oy = n.dragY - p.y;
      } else {
        n.ox = (n.ox || 0) * 0.82;
        n.oy = (n.oy || 0) * 0.82;
      }
      // Efter en genopbygning glider noten blødt fra sin gamle plads til den nye
      if (n.slx !== undefined) {
        n.gox = n.slx - p.x;
        n.goy = n.sly - p.y;
        n.slx = undefined;
      }
      if (n.gox || n.goy) {
        n.gox *= glideK;
        n.goy *= glideK;
        if (Math.abs(n.gox) + Math.abs(n.goy) < 0.05) n.gox = n.goy = 0;
      }
      n.px = p.x + n.ox + (n.gox || 0);
      n.py = p.y + n.oy + (n.goy || 0);
    }
    this.shownNow = shownNow;

    // Links. De toner ud tæt på hullet, så de ikke dækker skiven som et
    // spindelvæv, og klippes væk inde i skyggen (intet lys slipper ud derfra)
    const hb = this.holeBase();
    const hcx = w / 2;
    const hcy = h / 2;
    ctx.save();
    if (this.glr) {
      ctx.beginPath();
      ctx.rect(-1e5, -1e5, 2e5, 2e5);
      const K = this.kerr;
      if (K && K.a > 0.005) {
        // skyggen fra det roterende hul (flad i den ene side)
        const sM = hb / BH_BC;
        for (let k = 0; k < KERR_N; k++) {
          const ps = -Math.PI + (2 * Math.PI * k) / KERR_N;
          const R = K.R[k] * 1.04;
          const x = hcx + (K.cx + Math.cos(ps) * R) * sM;
          const y = hcy - Math.sin(ps) * R * sM;
          if (k) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.closePath();
      } else ctx.arc(hcx, hcy, hb * 1.04, 0, Math.PI * 2);
      ctx.clip("evenodd");
    }
    const linkA = F ? F.links : 1; // linkene toner frem til sidst i introen
    if (linkA > 0) {
      const r0 = hb * 1.15;
      const r1 = hb * 2.6;
      const NBK = 4;
      const buckets = this._linkBk || (this._linkBk = Array.from({ length: NBK }, () => []));
      for (const list of buckets) list.length = 0;
      // Rigtig mange links (store vaults): kun hver k'te tegnes, men lidt stærkere,
      // så det svage net ser ens ud og ikke koster mere end ca. 12.000 links
      const kE = Math.max(1, Math.ceil(this.edges.length / 12000));
      const kEa = Math.pow(kE, 0.7);
      const E = this.edges;
      for (let ei = 0; ei < E.length; ei += kE) {
        const e = E[ei];
        const a = e[0];
        const b = e[1];
        if (a.lv < 0.3 || b.lv < 0.3) continue; // noten findes ikke (endnu) eller er ved at fødes
        // Linkets korteste afstand til hullets midte
        const dx = b.px - a.px;
        const dy = b.py - a.py;
        const L2 = dx * dx + dy * dy;
        let u = L2 > 0 ? ((hcx - a.px) * dx + (hcy - a.py) * dy) / L2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = a.px + dx * u - hcx;
        const ey = a.py + dy * u - hcy;
        const d = Math.sqrt(ex * ex + ey * ey);
        let f = (d - r0) / (r1 - r0);
        if (f <= 0.06) continue;
        f = f >= 1 ? 1 : f * f * (3 - 2 * f);
        buckets[Math.min(NBK - 1, Math.floor(f * NBK))].push(e);
      }
      ctx.lineWidth = 1 / this.zoom;
      buckets.forEach((list, i) => {
        if (!list.length) return;
        ctx.strokeStyle = `rgba(120, 100, 90, ${Math.min(1, (0.055 * linkA * kEa * (i + 1)) / NBK)})`;
        ctx.beginPath();
        for (const [a, b] of list) {
          ctx.moveTo(a.px, a.py);
          ctx.lineTo(b.px, b.py);
        }
        ctx.stroke();
      });
    }

    // Nye links (skrevet, mens grafen er åben): linket lyser op, og en gnist
    // løber fra noten, der linker, til noten, der linkes til
    if (this.newLinks && this.newLinks.length && linkA > 0) {
      const spark = this.glowFor("#fff2dc");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.4 / this.zoom;
      this.newLinks = this.newLinks.filter((e) => {
        const age = t - e.born;
        if (age > LINK_GLOW_MS) return false;
        const a = e[0];
        const b = e[1];
        if (a.px === undefined || b.px === undefined) return true;
        const k = 1 - age / LINK_GLOW_MS;
        const al = k * k * Math.min(a.lv, b.lv) * linkA;
        if (al <= 0.01) return true;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(255, 214, 160, ${0.75 * al})`;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
        const u = age / 1400;
        if (u < 1) {
          const e2 = 1 - Math.pow(1 - u, 3);
          const r = 9 / this.zoom;
          ctx.globalAlpha = Math.min(1, 1.2 * (1 - u) + 0.2) * Math.min(a.lv, b.lv);
          ctx.drawImage(spark, a.px + (b.px - a.px) * e2 - r, a.py + (b.py - a.py) * e2 - r, r * 2, r * 2);
        }
        return true;
      });
      ctx.restore();
    }

    // Forbindelser til den valgte stjerne (eller den under musen) lyser op
    const hot = this.focus || this.hovered;
    if (hot && linkA > 0) {
      ctx.lineWidth = 1.2 / this.zoom;
      ctx.strokeStyle = `rgba(255, 214, 160, ${(this.focus ? 0.45 : 0.3) * linkA})`;
      ctx.beginPath();
      for (const [a, b] of this.edges) {
        if (a !== hot && b !== hot) continue;
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Det sorte hul (kun 2D-udgaven; ellers tegnes det af grafikkortet)
    this.drawBlackHole(t);

    // Stjerneskud om hullet, og under introen stjernen, der rives over
    this.drawMeteors();
    this.drawTDE(F);

    // Spor efter noterne, mens de flyver ind under introen
    if (F) this.drawArrivalTrails();

    // Noterne som stjerner: lille lys kerne, blød glød, blink og glimt
    // på de lyseste. Stjernen under musen lyser ekstra. Under introen
    // blusser hver note kort op, når den fanges i sin bane
    if (!F || F.s > INTRO.NODES) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this.drawNebulae(F, w, h, hb);
      // Zoomer man ud, bliver stjernerne ikke helt så små som resten (ellers forsvinder de)
      const zc = Math.pow(Math.min(1, this.zoom), -0.75);
      // Det, der ses af verden (stjerner uden for skærmen tegnes ikke)
      const vx0 = -this.panX / this.zoom;
      const vy0 = -this.panY / this.zoom;
      const vx1 = (w - this.panX) / this.zoom;
      const vy1 = (h - this.panY) / this.zoom;
      // Mange noter: de almindelige stjerner samles og tegnes af grafikkortet i ét kald
      const sgl = this.starLayer();
      const Z = this.zoom;
      const PX = this.panX;
      const PY = this.panY;
      if (sgl) sgl.begin(this.nodes.length * 2);
      for (const n of this.nodes) {
        if (n.ring < 0) continue; // centrum-noten er det sorte hul (hold musen over det)
        const pl = n.pl || { k: 1, vis: 1 };
        const vis = n === this.dragNode || Math.abs(n.ox) + Math.abs(n.oy) > 4 ? 1 : pl.vis;
        if (vis <= 0) continue; // bag skyggen: intet lys slipper ud
        const fl = (n.flash || 0) * vis; // kort opblussen, når noten fanges
        const bright = n === this.hovered || n === this.focus ? 1 : 0;
        // Foran det lysende hul dæmpes noterne, så hullet og skiven står rent og dominerende
        const dh = Math.hypot(n.px - w / 2, n.py - h / 2) / hb;
        const dim = bright ? 1 : 0.4 + 0.6 * Math.min(1, Math.max(0, (dh - 1.2) / 1.5));
        const size = (1.1 + Math.min(n.degree, 12) * 0.18) * Math.min(1.4, pl.k) * (1 + 1.6 * fl) * (0.7 + 0.3 * dim) * zc;
        const hl = this.hlGroup && n.group !== this.hlGroup && !bright ? 0.22 : 1; // en fremhævet strøm: de andre dæmpes
        const tw = (0.75 + 0.25 * Math.sin(t * 0.0015 + (n.tw || 0))) * vis * dim * hl;
        const glowR = size * (bright ? 9 : 5);
        if (n.px + glowR < vx0 || n.px - glowR > vx1 || n.py + glowR < vy0 || n.py - glowR > vy1) continue;
        if (!bright && fl <= 0.05 && n.degree < 14) {
          // Langt de fleste stjerner: glød og kerne i ét færdigt billede (samme lys som
          // før: gløden med 45 % og kernen med fuld styrke). Halverer arbejdet pr. stjerne
          if (sgl) {
            sgl.add(PX + n.px * Z, PY + n.py * Z, glowR * Z, tw, n.color);
            continue;
          }
          ctx.globalAlpha = tw;
          ctx.drawImage(this.starFor(n.color), n.px - glowR, n.py - glowR, glowR * 2, glowR * 2);
          continue;
        }
        // Gløden tegnes som et færdigt billede, så der ikke laves en ny gradient pr. stjerne pr. billede
        ctx.globalAlpha = Math.min(1, (0.45 + 0.35 * bright) * tw + 0.5 * fl);
        ctx.drawImage(this.glowFor(n.color), n.px - glowR, n.py - glowR, glowR * 2, glowR * 2);

        // Glimt: kun for de lyseste stjerner (og kort, når en note fanges)
        if (n.degree >= 14 || bright || fl > 0.05) {
          const len = (1.1 + Math.min(n.degree, 12) * 0.18) * (bright ? 10 : 5) * (1 + 0.6 * fl);
          ctx.globalAlpha = Math.min(1, 0.5 * tw + 0.5 * fl);
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(n.px - len, n.py);
          ctx.lineTo(n.px + len, n.py);
          ctx.moveTo(n.px, n.py - len);
          ctx.lineTo(n.px, n.py + len);
          ctx.stroke();
        }

        ctx.globalAlpha = tw;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(n.px, n.py, size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spejlbilleder: lys fra noter bag hullet, bøjet rundt om den anden side
      for (const n of this.nodes) {
        const pl = n.pl;
        if (!pl || pl.ga < 0.02 || n === this.dragNode || Math.abs(n.ox) + Math.abs(n.oy) > 4) continue;
        const size = (1.1 + Math.min(n.degree, 12) * 0.18) * 0.6 * zc;
        if (pl.gx + size * 4 < vx0 || pl.gx - size * 4 > vx1 || pl.gy + size * 4 < vy0 || pl.gy - size * 4 > vy1) continue;
        if (sgl) {
          sgl.add(PX + pl.gx * Z, PY + pl.gy * Z, size * 4 * Z, Math.min(1, pl.ga), n.color);
          continue;
        }
        ctx.globalAlpha = pl.ga;
        ctx.drawImage(this.starFor(n.color), pl.gx - size * 4, pl.gy - size * 4, size * 8, size * 8);
      }
      if (sgl) sgl.end(w, h, this.dpr);
      // Søgning: ringe om de noter, der passer
      if (this.matchSet && this.matches && this.matches.length) {
        const pr = 0.5 + 0.5 * Math.sin(t * 0.006);
        ctx.strokeStyle = "#ffd28a";
        ctx.lineWidth = 1.3 / this.zoom;
        for (const n of this.matches.slice(0, 60)) {
          if (n.px === undefined || (n.pl && n.pl.vis <= 0.05 && n.ring >= 0)) continue;
          ctx.globalAlpha = n === this.matches[0] ? 0.9 : 0.55;
          ctx.beginPath();
          ctx.arc(n.px, n.py, (7 + 3 * pr) / this.zoom, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else if (this.sgl && this.sglDirty) {
      // introen, før noterne er fanget: grafikkortets stjernelag tømmes
      this.sgl.clear();
      this.sglDirty = false;
    }

    // Glimt, trykbølger og gnister, når noterne tændes og fanges (kun i introen)
    if (F) this.drawArrivalBursts();

    // Hvert 10. sekund: en tyngdebølge går ud fra det sorte hul
    if (!this.paused && t > this.nextWave) {
      this.waveStart = t;
      this.waveAmp = 1;
      this.nextWave = t + 10000;
      this.sound.whoosh();
    }
    const wAge = t - this.waveStart;
    const waveA = F ? F.heat : 1;
    if (wAge < 2200 && !this.glr && waveA > 0) {
      const k = wAge / 2200;
      const rad = Math.min(w, h) * 0.5 * (0.1 + k * 1.2);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const fl = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, rad);
      fl.addColorStop(0, `rgba(150, 120, 100, ${0.18 * (1 - k) * waveA})`);
      fl.addColorStop(1, "rgba(150, 120, 100, 0)");
      ctx.fillStyle = fl;
      ctx.fillRect(w / 2 - rad, h / 2 - rad, rad * 2, rad * 2);
      ctx.strokeStyle = `rgba(130, 95, 75, ${0.45 * (1 - k) * waveA})`;
      ctx.lineWidth = 3 * (1 - k) + 0.8;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, rad, rad * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Klik-puls: en ring der breder sig fra den stjerne, der blev klikket på
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    this.pulses = this.pulses.filter((p) => {
      const age = t - p.born;
      const life = p.birth ? 1600 : 700; // en ny note: større og langsommere ring
      if (age > life) return false;
      const k = age / life;
      const x = p.node ? p.node.px : p.x;
      const y = p.node ? p.node.py : p.y;
      if (x === undefined) return true;
      ctx.strokeStyle = `rgba(255, 220, 160, ${0.8 * (1 - k)})`;
      ctx.lineWidth = (2 * (1 - k) + 0.5) / (p.birth ? this.zoom : 1);
      ctx.beginPath();
      ctx.arc(x, y, p.birth ? (5 + 110 * (1 - Math.pow(1 - k, 2))) / this.zoom : 4 + 60 * k, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });
    ctx.restore();

    this.drawField(t);
    ctx.restore(); // slut på kameraet
    this.panX -= shx;
    this.panY -= shy;

    // 2D-udgaven: billedet toner frem fra sort under introen
    if (!this.glr && F && F.expo < 1) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - F.expo})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Warp-flyvningen ligger øverst
    this.drawWarp(F);

    // Diskret tekst i starten af introen: den kan springes over
    if (F && F.s < 7.5) {
      const a = Math.min(1, Math.max(0, (F.s - 1.2) / 0.8)) * Math.min(1, Math.max(0, (7.5 - F.s) / 1.0));
      if (a > 0) {
        ctx.save();
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = `rgba(200, 190, 180, ${0.55 * a})`;
        ctx.fillText(i18n("skipHint"), w / 2, h - 18);
        ctx.restore();
      }
    }

    // Hilsen (fra indstillingerne): skrives frem langsomt og blegner ud til sidst
    const lines = (this.settings.greeting || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);
    const jStart = this.introStart + INTRO_MS + 300;
    const jAge = t - jStart;
    const CHAR_MS = 110; // langsom skrivning, så man kan følge med
    const jTotal = lines.reduce((n, l) => n + l.length, 0);
    const jEnd = jTotal * CHAR_MS + 4500; // skrivning + en lille pause
    if (lines.length && jAge > 0 && jAge < jEnd + 1500) {
      const fade = Math.min(1, (jEnd + 1500 - jAge) / 1500);
      let chars = Math.floor(jAge / CHAR_MS);
      ctx.save();
      ctx.font = "13px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = `rgba(236, 206, 170, ${0.8 * fade})`; // varm, som knapperne
      let y = 24;
      let current = -1;
      let acc = 0;
      lines.forEach((line, i) => {
        if (chars > acc) current = i;
        acc += line.length;
      });
      if (current !== this.jLastLine && current >= 0) {
        this.jLastLine = current;
        this.sound.chime();
      }
      for (const line of lines) {
        if (chars <= 0) break;
        ctx.fillText(line.slice(0, chars), 24, y);
        chars -= line.length;
        y += 20;
      }
      ctx.restore();
    }

    this.drawTrackLabels(F);

    // Navn på stjernen under musen
    if (this.hovered) {
      const sx = this.hovered.px * this.zoom + this.panX;
      const sy = this.hovered.py * this.zoom + this.panY;
      ctx.fillStyle = "#ffffff";
      ctx.font = "12px sans-serif";
      ctx.fillText(this.hovered.label, sx + 8, sy - 8);
      this.canvas.style.cursor = "pointer";
    } else {
      this.canvas.style.cursor = "default";
    }
    ctx.restore();
    this.updatePanel();
    // Info, forklaring og scener vises ikke under introen
    const showUI = !F;
    if (this.uiShown !== showUI) {
      this.uiShown = showUI;
      if (this.hud) this.hud.toggleClass("is-hidden", !showUI);
      if (this.scenesEl) this.scenesEl.toggleClass("is-hidden", !showUI);
    }
    // Optagelse: lagene lægges sammen nu, mens billedet er helt nyt
    if (this.rec) this.recFrame();
  }

  // Spor efter noterne, mens de flyver ind under introen: hvor noten var
  // lidt tidligere på sin vej ind (regnes ud igen, så intet skal gemmes)
  // Noternes vej ind: et komet-agtigt spor med en varm kerne og en blød glød,
  // der bliver smallere og svagere bagud. Stykkerne lægges sammen på tværs af
  // noterne, så der kun tegnes få linjer pr. billede
  drawArrivalTrails() {
    const ctx = this.ctx;
    const lw = 1 / Math.sqrt(this.zoom);
    const P = this._TP || (this._TP = [0, 0, 0]);
    const q = this._TQ || (this._TQ = { x: 0, y: 0, k: 1, vis: 1, ga: 0, gx: 0, gy: 0, back: false });
    // Få punkter, tegnet som bløde kurver gennem midtpunkterne: lige så glat, men
    // langt færre beregninger, når mange noter flyver ind på én gang
    const STEPS = 12;
    const DT = 0.055;
    const GLOW = 6; // gløden tegnes kun på den forreste halvdel af halen
    const segs = this._ATS || (this._ATS = Array.from({ length: STEPS }, () => []));
    for (const g of segs) g.length = 0;
    const xs = this._ATX || (this._ATX = new Float32Array(STEPS + 1));
    const ys = this._ATY || (this._ATY = new Float32Array(STEPS + 1));
    const ok = this._ATO || (this._ATO = new Uint8Array(STEPS + 1));
    const hr = this.holeBase();
    const cx = this.w / 2;
    const cy = this.h / 2;
    // Et stykke, der springer hen over skyggen (billedet skifter side bag hullet), tegnes ikke
    const jumps = (ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      if (dx * dx + dy * dy > hr * hr * 1.2) return true;
      const mx = 0.5 * (ax + bx) - cx;
      const my = 0.5 * (ay + by) - cy;
      return mx * mx + my * my < hr * hr * 1.1;
    };
    for (const n of this.nodes) {
      const A = n.arrNow;
      if (!A || A.age <= 0 || A.age >= A.dur + DT * STEPS || n.idx > 700 || A.lit < 0.35) continue;
      // Punkt 0 er noten selv, punkt k er, hvor den var k * DT sekunder før
      xs[0] = n.px;
      ys[0] = n.py;
      let pv = A.age < A.dur ? 1 : 0;
      let pb = n.pl ? n.pl.back : false;
      let m = 0;
      for (let k = 1; k <= STEPS; k++) {
        const ag = A.age - k * DT;
        if (ag <= 0) break;
        const e = Math.min(1, ag / A.dur);
        this.orbitPos(n, this.orbitT - k * DT, P);
        this.arrivalPos(n, 1 - Math.pow(1 - e, 3), P, P);
        this.project(P[0], P[1], P[2], q, true);
        xs[k] = q.x;
        ys[k] = q.y;
        ok[k] = Math.min(pv, q.vis) > 0.5 && !((pb || q.back) && jumps(xs[k - 1], ys[k - 1], q.x, q.y)) ? 1 : 0;
        pv = q.vis;
        pb = q.back;
        m = k;
      }
      // Stykke k (mellem punkt k-1 og k) tegnes fra midten af det forrige stykke,
      // bøjet gennem punkt k-1, til midten af stykke k. Det sidste stykke føres helt ud
      for (let k = 1; k <= m; k++) {
        if (!ok[k]) continue;
        const g = segs[k - 1];
        const first = k === 1 || !ok[k - 1];
        const sx = first ? xs[k - 1] : 0.5 * (xs[k - 2] + xs[k - 1]);
        const sy = first ? ys[k - 1] : 0.5 * (ys[k - 2] + ys[k - 1]);
        const ex = 0.5 * (xs[k - 1] + xs[k]);
        const ey = 0.5 * (ys[k - 1] + ys[k]);
        g.push(sx, sy, xs[k - 1], ys[k - 1], ex, ey);
        if (k === m || !ok[k + 1]) g.push(ex, ey, ex, ey, xs[k], ys[k]);
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (let k = 0; k < STEPS; k++) {
      const g = segs[k];
      if (!g.length) continue;
      const f = 1 - k / STEPS; // 1 ved hovedet, 0 bagerst
      ctx.beginPath();
      for (let j = 0; j < g.length; j += 6) {
        ctx.moveTo(g[j], g[j + 1]);
        ctx.quadraticCurveTo(g[j + 2], g[j + 3], g[j + 4], g[j + 5]);
      }
      if (k < GLOW) {
        ctx.strokeStyle = `rgba(255, 196, 140, ${(0.1 * f).toFixed(3)})`;
        ctx.lineWidth = (0.6 + 3.2 * f) * lw;
        ctx.stroke();
      }
      // Kernen går fra næsten hvid ved hovedet til varm orange bagerst
      ctx.strokeStyle = `rgba(255, ${(178 + 70 * f) | 0}, ${(120 + 115 * f) | 0}, ${(0.75 * Math.pow(f, 1.3)).toFixed(3)})`;
      ctx.lineWidth = (0.3 + 1.3 * f) * lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Når en note tændes og når den fanges i sin bane: et glimt, en trykbølge
  // (ring) og gnister, der flyver ud og dør hen
  drawArrivalBursts() {
    const ctx = this.ctx;
    const lw = 1 / Math.sqrt(this.zoom);
    const sparks = this._ABS || (this._ABS = [[], [], []]);
    for (const g of sparks) g.length = 0;
    // Ringene samles efter farve og tre lag, så de tegnes med få linjer
    const rings = this._ABR || (this._ABR = new Map());
    for (const g of rings.values()) g[0].length = g[1].length = g[2].length = 0;
    const white = this.glowFor("#ffffff");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const n of this.nodes) {
      const A = n.arrNow;
      if (!A || n.ring < 0 || n.idx > 700) continue;
      const pl = n.pl || { vis: 1, k: 1 };
      if (pl.vis < 0.3) continue;
      const k = Math.min(1.4, pl.k || 1);
      // Tændingen: en lille stjerne flammer op, når den dukker frem
      if (A.age > 0 && A.age < 0.35) {
        const f = 1 - A.age / 0.35;
        const r = (5 + 9 * f) * lw * k;
        ctx.globalAlpha = 0.55 * f * pl.vis;
        ctx.drawImage(white, n.px - r, n.py - r, r * 2, r * 2);
      }
      const cap = A.age - A.dur;
      if (cap < 0 || cap > 0.9) continue;
      const e = cap / 0.7;
      if (e < 1) {
        // Trykbølgen: en tynd ring i notens farve, der vokser og blegner
        const out = 1 - Math.pow(1 - e, 3);
        let rg = rings.get(n.color);
        if (!rg) rings.set(n.color, (rg = [[], [], []]));
        rg[Math.min(2, Math.floor(e * 3))].push(n.px, n.py, (3 + 24 * out) * lw * k);
        // Hvidglødende kerne, der falder til ro i notens egen farve
        const r = (7 + 7 * (1 - e)) * lw * k;
        ctx.globalAlpha = 0.45 * Math.pow(1 - e, 1.5) * pl.vis;
        ctx.drawImage(white, n.px - r, n.py - r, r * 2, r * 2);
      }
      const es = cap / 0.5;
      if (es < 1) {
        // Gnister: seks korte striber, der flyver ud fra stjernen
        const d = 20 * (1 - Math.pow(1 - es, 2)) * lw * k;
        const g = sparks[Math.min(2, Math.floor(es * 3))];
        const h0 = (n.arrH || 0) * 6.283;
        for (let j = 0; j < 6; j++) {
          const a = h0 + (j * Math.PI) / 3 + 0.35 * Math.sin(j * 2.3 + h0);
          const c = Math.cos(a);
          const s2 = Math.sin(a);
          g.push(n.px + c * d * 0.55, n.py + s2 * d * 0.55, n.px + c * d, n.py + s2 * d);
        }
      }
    }
    ctx.globalAlpha = 1;
    for (const [color, rg] of rings) {
      ctx.strokeStyle = color;
      for (let i = 0; i < 3; i++) {
        const g = rg[i];
        if (!g.length) continue;
        const e = (i + 0.5) / 3;
        ctx.globalAlpha = 0.5 * Math.pow(1 - e, 1.5);
        ctx.lineWidth = (0.35 + 1.1 * (1 - e)) * lw;
        ctx.beginPath();
        for (let j = 0; j < g.length; j += 3) {
          ctx.moveTo(g[j] + g[j + 2], g[j + 1]);
          ctx.arc(g[j], g[j + 1], g[j + 2], 0, Math.PI * 2);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    sparks.forEach((g, i) => {
      if (!g.length) return;
      ctx.beginPath();
      for (let j = 0; j < g.length; j += 4) {
        ctx.moveTo(g[j], g[j + 1]);
        ctx.lineTo(g[j + 2], g[j + 3]);
      }
      ctx.strokeStyle = `rgba(255, 236, 205, ${(0.75 * (1 - (i + 0.5) / 3)).toFixed(3)})`;
      ctx.lineWidth = 0.8 * lw;
      ctx.stroke();
    });
    ctx.restore();
  }

  // Et lille billede med blød glød for hver stjernefarve. Laves én gang og genbruges
  // (til noderne og deres spejlbilleder), så der ikke laves en ny gradient pr. billede.
  // Tåger: en blød, skyet glød i strømmens farve omkring hver stjerne. Hvor
  // stjernerne ligger tæt, flyder gløderne sammen til et lysende bånd (som
  // stjerner, der er født i en tåge). Mønstret laves én gang og genbruges
  nebulaFor(color, v) {
    if (!this.nebCache) this.nebCache = new Map();
    const key = color + v;
    let c = this.nebCache.get(key);
    if (c) return c;
    if (!this.nebFields) {
      // tre skyede mønstre (værdistøj i flere lag), som går mod 0 ud mod kanten
      const S = 96;
      let seed = 777;
      const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      this.nebFields = [0, 1, 2].map(() => {
        const f = new Float32Array(S * S);
        for (const [cells, amp] of [[4, 1], [8, 0.5], [16, 0.25]]) {
          const g = new Float32Array((cells + 1) * (cells + 1)).map(rnd);
          for (let y = 0; y < S; y++) {
            for (let x = 0; x < S; x++) {
              const gx = (x / S) * cells;
              const gy = (y / S) * cells;
              const x0 = Math.floor(gx);
              const y0 = Math.floor(gy);
              let fx = gx - x0;
              let fy = gy - y0;
              fx = fx * fx * (3 - 2 * fx);
              fy = fy * fy * (3 - 2 * fy);
              const i = y0 * (cells + 1) + x0;
              const a = g[i] + (g[i + 1] - g[i]) * fx;
              const b = g[i + cells + 1] + (g[i + cells + 2] - g[i + cells + 1]) * fx;
              f[y * S + x] += amp * (a + (b - a) * fy);
            }
          }
        }
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            const r = Math.hypot(x - S / 2 + 0.5, y - S / 2 + 0.5) / (S / 2);
            const fall = Math.max(0, 1 - r * r);
            const cl = Math.max(0, f[y * S + x] / 1.75 - 0.25) / 0.75;
            f[y * S + x] = fall * fall * (0.25 + 0.75 * cl * cl);
          }
        }
        return { S, f };
      });
    }
    const { S, f } = this.nebFields[v % 3];
    c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    const img = g.createImageData(S, S);
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    for (let i = 0; i < S * S; i++) {
      img.data[i * 4] = rgb[0];
      img.data[i * 4 + 1] = rgb[1];
      img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = Math.round(255 * Math.min(1, f[i]));
    }
    g.putImageData(img, 0, 0);
    this.nebCache.set(key, c);
    return c;
  }

  drawNebulae(F, w, h, hb) {
    if (!this.groups || !this.groups.length) return;
    const ctx = this.ctx;
    const sM = this.holeBase() / BH_BC; // pixels pr. M ved zoom 1
    const arrA = F ? Math.min(1, Math.max(0, (F.s - INTRO.NODES - 1.5) / 3)) : 1; // tågerne toner frem, når noterne er fanget
    if (arrA <= 0) return;
    const hot = this.focus || this.hovered;
    const zc = Math.pow(Math.min(1, this.zoom), -0.35); // ude fra ses tågerne tydeligere
    // Tågerne (og banernes bløde glød) er bløde, så de tegnes på et lærred i halv
    // opløsning og lægges oven på bagefter: samme billede, en brøkdel af arbejdet
    const q = 0.5;
    const cw = Math.max(1, Math.round(w * q));
    const ch = Math.max(1, Math.round(h * q));
    if (!this.nebC) {
      this.nebC = document.createElement("canvas");
      this.nebX = this.nebC.getContext("2d");
    }
    const C = this.nebC;
    if (C.width !== cw || C.height !== ch) {
      C.width = cw;
      C.height = ch;
    }
    const X = this.nebX;
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalCompositeOperation = "source-over";
    X.globalAlpha = 1;
    X.clearRect(0, 0, cw, ch);
    X.globalCompositeOperation = "lighter";
    X.setTransform(this.zoom * q, 0, 0, this.zoom * q, this.panX * q, this.panY * q);
    this.drawTracks(arrA, X);
    let drawn = this.settings.layout === "sphere" ? 0 : 1;
    // Mange noter: kun hver k'te note får sin egen tåge, men den er større og lyser
    // lidt mere, så skyen bliver lige så blød. Så koster tågerne næsten det samme
    // med 300 og med 20.000 noter
    const kN = Math.max(1, Math.ceil(this.nodes.length / 320));
    const kR = Math.min(2.2, Math.pow(kN, 0.3));
    const kA = Math.pow(kN, 0.55);
    for (const n of this.nodes) {
      if (n.ring < 0 || !n.group || n.degree === 0) continue;
      if (kN > 1 && n.idx % kN) continue;
      const pl = n.pl;
      if (!pl || pl.vis <= 0.02) continue;
      // Foran det lysende hul dæmpes tågerne, så hullet står rent
      const dh = Math.hypot(n.px - w / 2, n.py - h / 2) / hb;
      const dim = 0.25 + 0.75 * Math.min(1, Math.max(0, (dh - 1.3) / 1.8));
      const sel = (hot && hot.group === n.group ? 1.8 : 1) * (this.hlGroup ? (this.hlGroup === n.group ? 2 : 0.3) : 1);
      const R = (2.2 + 1.2 * ((n.tw * 7) % 1)) * sM * Math.min(1.4, pl.k) * kR;
      X.globalAlpha = Math.min(1, 0.15 * kA * pl.vis * dim * sel * arrA * zc);
      X.drawImage(this.nebulaFor(n.group.color, n.idx % 3), n.px - R, n.py - R, R * 2, R * 2);
      drawn++;
    }
    if (drawn) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(C, 0, 0, w, h);
      ctx.restore();
    }
  }

  // ---------- Information ----------

  // Forklaringen nederst til venstre: strømmene (mapperne) med farve og antal.
  // Klik på en strøm fremhæver den, klik igen for at slippe
  buildLegend() {
    const el = this.legendEl;
    if (!el) return;
    el.empty();
    const groups = this.settings.layout === "sphere" ? [] : this.groups || [];
    for (const g of groups) {
      const row = el.createDiv({ cls: "eh6-leg" + (this.hlGroup === g ? " is-on" : "") });
      const dot = row.createSpan({ cls: "eh6-dot" });
      dot.style.background = g.color;
      row.createSpan({ cls: "eh6-leg-name", text: g.name });
      row.createSpan({ cls: "eh6-leg-n", text: String(g.nodes.length) });
      row.onclick = () => {
        this.hlGroup = this.hlGroup === g ? null : g;
        this.lastInput = performance.now();
        this.buildLegend();
      };
    }
    if (this.hlGroup && !groups.includes(this.hlGroup)) this.hlGroup = null;
    const st = this.stats || {};
    const center = this.nodes && this.nodes[0];
    this.statsEl.empty();
    this.statsEl.createDiv({ text: i18n("stats", st.notes || 0, st.links || 0, st.tags || 0, groups.length || 0) });
    if (this.solar) this.statsEl.createDiv({ cls: "eh6-stats-hole", text: i18n("solarOf", this.solar.label) });
    else if (center) this.statsEl.createDiv({ cls: "eh6-stats-hole", text: i18n("hole", center.label) });
    if (!this.solar && (st.notes || 0) < (this.allCount || 0)) this.statsEl.createDiv({ text: i18n("shownOf", st.notes || 0, this.allCount) });
    if (this.wholeBtn) this.wholeBtn.style.display = this.solar ? "" : "none";
    this.panelNote = undefined; // tegn panelet igen med de nye tal
  }

  // Panelet med info om noten under musen (eller den valgte). Bygges kun om,
  // når det er en ny note, så det koster intet de andre billeder
  updatePanel() {
    const el = this.panel;
    if (!el) return;
    const n = this.settings.info === false || this.inIntro() ? null : this.focus || this.hovered;
    if (n === this.panelNote) return;
    this.panelNote = n;
    if (!n) {
      el.style.display = "none";
      return;
    }
    el.style.display = "";
    el.empty();
    const head = el.createDiv({ cls: "eh6-p-head" });
    if (n.group) {
      const dot = head.createSpan({ cls: "eh6-dot" });
      dot.style.background = n.group.color;
    }
    head.createSpan({ cls: "eh6-p-group", text: n.ring < 0 ? i18n("holeNote") : n.group ? n.group.name : "" });
    el.createDiv({ cls: "eh6-p-title", text: n.label });
    const folder = n.path.includes("/") ? n.path.slice(0, n.path.lastIndexOf("/")) : i18n("root");
    el.createDiv({ cls: "eh6-p-path", text: folder });
    const grid = el.createDiv({ cls: "eh6-p-grid" });
    const row = (k, v) => {
      grid.createSpan({ cls: "eh6-p-k", text: k });
      grid.createSpan({ cls: "eh6-p-v", text: v });
    };
    row(i18n("linksOut"), String(n.outN));
    row(i18n("linksIn"), String(n.inN));
    if (n.words === undefined && n.file && this.app.vault.cachedRead) {
      n.words = null;
      this.app.vault.cachedRead(n.file).then((t) => {
        n.words = (String(t).match(/\S+/g) || []).length;
        if (this.panelNote === n) this.panelNote = undefined;
      }, () => (n.words = -1));
    }
    row(i18n("words"), n.words > 0 ? n.words.toLocaleString(locale()) : n.words === 0 ? "0" : "…");
    if (n.heads) row(i18n("heads"), String(n.heads));
    const day = (d) => d.toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(n.created || ""));
    if (iso) row(i18n("created"), day(new Date(+iso[1], +iso[2] - 1, +iso[3])));
    else if (n.created) row(i18n("created"), String(n.created));
    if (n.mtime) row(i18n("modified"), day(new Date(n.mtime)));
    if (n.tags && n.tags.length) {
      const tg = el.createDiv({ cls: "eh6-p-tags" });
      for (const t of n.tags.slice(0, 8)) tg.createSpan({ cls: "eh6-tag", text: t });
    }
    // De mest forbundne naboer: klik for at flyve derhen
    const nb = new Set();
    for (const [a, b] of this.edges) {
      if (a === n) nb.add(b);
      else if (b === n) nb.add(a);
    }
    const near = Array.from(nb).sort((p, q) => q.degree - p.degree).slice(0, 6);
    if (near.length) {
      el.createDiv({ cls: "eh6-p-sub", text: i18n("connected") });
      const list = el.createDiv({ cls: "eh6-p-links" });
      for (const m of near) {
        const a = list.createEl("button", { cls: "eh6-chip", text: m.label });
        a.onclick = () => this.focusNote(m);
      }
    }
    const btns = el.createDiv({ cls: "eh6-p-btns" });
    const open = btns.createEl("button", { cls: "eh6-btn-main", text: i18n("openNote") });
    open.onclick = () => this.app.workspace.openLinkText(n.path, "", false);
    if (!(this.solar && n === this.solar)) {
      const sol = btns.createEl("button", { text: i18n("solar") });
      sol.onclick = () => this.openSolar(n.path);
    }
    if (this.focus) {
      const close = btns.createEl("button", { text: i18n("back") });
      close.onclick = () => {
        this.focus = null;
        this.zoomT = this.zoomBack || 1;
        this.panelNote = undefined;
      };
    }
  }

  // ---------- v6: filtre, solsystem, tidsmaskine og optagelse ----------

  notice(text) {
    if (obsidian.Notice) new obsidian.Notice(text);
  }

  // Filterknappen viser, hvor mange filtre der er slået til
  updateFilterBtn() {
    const S = this.settings;
    const k = (S.hideDaily ? 1 : 0) + (S.onlyTag ? 1 : 0) + (S.onlyFolder ? 1 : 0) + (S.groupBy === "tag" ? 1 : 0);
    if (this.filterBtn) {
      this.filterBtn.setText(k ? i18n("filterN", k) : i18n("filter"));
      this.filterBtn.toggleClass("is-on", !!k);
    }
  }

  // Lille panel under knapbaren: skjul dagbog, kun ét tag, kun én mappe,
  // og om strømmene følger mapper eller tags. Gemmes i indstillingerne
  toggleFilters() {
    if (this.filterEl) {
      this.filterEl.remove();
      this.filterEl = null;
      return;
    }
    const S = this.settings;
    const el = (this.filterEl = this.stageEl.createDiv({ cls: "eh6-filters" }));
    el.createDiv({ cls: "eh6-f-title", text: i18n("f_title") });
    const apply = () => {
      if (this.plugin) this.plugin.saveSettings();
      this.buildData();
      this.updateFilterBtn();
    };
    const lab = el.createEl("label", { cls: "eh6-f-row eh6-f-check" });
    const cb = lab.createEl("input", { attr: { type: "checkbox" } });
    cb.checked = !!S.hideDaily;
    lab.createSpan({ text: i18n("f_daily") });
    cb.onchange = () => {
      S.hideDaily = cb.checked;
      apply();
    };
    const pick = (label, opts, value, on) => {
      const row = el.createDiv({ cls: "eh6-f-row" });
      row.createSpan({ cls: "eh6-f-k", text: label });
      const sel = row.createEl("select", { cls: "dropdown eh6-f-sel" });
      for (const [v, t] of opts) {
        const o = sel.createEl("option", { text: t });
        o.value = v;
      }
      sel.value = value;
      sel.onchange = () => on(sel.value);
    };
    // Tags og mapper i hele vaulten, de største først
    const all = this.prevByFile ? Array.from(this.prevByFile.values()) : this.nodes;
    const tagN = new Map();
    const dirN = new Map();
    for (const n of all) {
      for (const t of n.tags) tagN.set(t, (tagN.get(t) || 0) + 1);
      const parts = n.path.split("/");
      for (let i = 1; i < parts.length && i <= 2; i++) {
        const d = parts.slice(0, i).join("/");
        dirN.set(d, (dirN.get(d) || 0) + 1);
      }
    }
    const top = (m, cur) => {
      const l = Array.from(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 150);
      if (cur && !m.has(cur)) l.unshift([cur, 0]);
      return l.map(([k, c]) => [k, `${k} (${c})`]);
    };
    pick(i18n("f_tag"), [["", i18n("f_allTags")]].concat(top(tagN, S.onlyTag)), S.onlyTag || "", (v) => {
      S.onlyTag = v;
      apply();
    });
    pick(i18n("f_folder"), [["", i18n("f_allFolders")]].concat(top(dirN, S.onlyFolder)), S.onlyFolder || "", (v) => {
      S.onlyFolder = v;
      apply();
    });
    pick(i18n("f_group"), [["folder", i18n("g_folder")], ["tag", i18n("g_tag")]], S.groupBy === "tag" ? "tag" : "folder", (v) => {
      S.groupBy = v;
      apply();
    });
    const clr = el.createEl("button", { cls: "eh6-f-clear", text: i18n("f_clear") });
    clr.onclick = () => {
      S.hideDaily = false;
      S.onlyTag = "";
      S.onlyFolder = "";
      S.groupBy = "folder";
      apply();
      this.toggleFilters();
      this.toggleFilters();
    };
  }

  // Solsystem: noten bliver det sorte hul, dens naboer kredser inderst og
  // naboernes naboer længere ude. Resten af vaulten skjules, til man går tilbage
  openSolar(path) {
    if (this.inIntro()) this.skipIntro();
    this.solarPath = path;
    this.focus = null;
    this.hovered = null;
    this.hlGroup = null;
    this.buildData();
    this.solarView();
  }

  closeSolar() {
    if (!this.solarPath && !this.solar) return;
    this.solarPath = null;
    this.focus = null;
    this.hovered = null;
    this.buildData();
    this.solarView();
  }

  // Kameraet tilbage til startvisningen efter et skift
  solarView() {
    this.tour = null;
    this.markScene(-1);
    this.introCam = false;
    this.zoomT = 1;
    this.vAz = 0;
    this.vInc = 0;
    this.camGoal = true;
    this.lastInput = performance.now();
    this.panelNote = undefined;
  }

  // Tidsmaskinen: noterne fødes i den rækkefølge, de blev skrevet.
  // Afspilningen går jævnt frem gennem noterne (ikke gennem kalenderen), så
  // lange pauser uden noter ikke bliver kedelige. Datoen vises undervejs
  toggleTime() {
    if (this.timeOn) {
      this.closeTime();
      return;
    }
    if (!this.timeRange) {
      this.notice(i18n("noDates"));
      return;
    }
    if (this.inIntro()) this.skipIntro();
    this.timeOn = true;
    this.timeU = 0;
    this.timePlaying = true;
    this.timeBtn.toggleClass("is-on", true);
    const el = (this.timeEl = this.stageEl.createDiv({ cls: "eh6-time" }));
    this.timePlayBtn = el.createEl("button", { text: i18n("tpause") });
    this.timePlayBtn.onclick = () => {
      if (!this.timePlaying && this.timeU >= 1) this.timeU = 0;
      this.timePlaying = !this.timePlaying;
      this.timePlayBtn.setText(this.timePlaying ? i18n("tpause") : i18n("play"));
    };
    this.timeSlider = el.createEl("input", { cls: "eh6-time-range", attr: { type: "range", min: "0", max: "1000", step: "1" } });
    this.timeSlider.value = "0";
    this.timeSlider.addEventListener("input", () => {
      this.timeU = +this.timeSlider.value / 1000;
      this.timePlaying = false;
      this.timePlayBtn.setText(i18n("play"));
    });
    this.timeLabel = el.createSpan({ cls: "eh6-time-label" });
    const close = el.createEl("button", { text: i18n("close") });
    close.onclick = () => this.closeTime();
    if (this.scenesEl) this.scenesEl.addClass("eh6-under-time");
  }

  closeTime() {
    if (!this.timeOn) return;
    this.timeOn = false;
    this.timePlaying = false;
    const now = performance.now();
    // de noter, der ikke var født endnu, toner frem
    for (const n of this.nodes) if (n.lv !== undefined && n.lv < 1) n.fadeIn = now;
    if (this.timeEl) this.timeEl.remove();
    this.timeEl = null;
    if (this.timeBtn) this.timeBtn.toggleClass("is-on", false);
    if (this.scenesEl) this.scenesEl.removeClass("eh6-under-time");
  }

  // Noterne i den rækkefølge, de blev skrevet (bygges, når galaksen bygges)
  timeOrder() {
    if (this._tOrd && this._tOrd.nodes === this.nodes) return this._tOrd;
    const list = this.nodes.filter((n) => n.ring >= 0).sort((a, b) => (a.birth || 0) - (b.birth || 0) || a.path.localeCompare(b.path));
    const N = Math.max(1, list.length);
    list.forEach((n, i) => (n.trank = i / N));
    this._tOrd = { nodes: this.nodes, list, N };
    return this._tOrd;
  }

  timeState() {
    const o = this.timeOrder();
    const st = this._tm || (this._tm = { t: 0, u: 0, fade: 0 });
    st.fade = Math.max(1.5 / o.N, 0.012);
    st.u = (this.timeU || 0) * (1 + st.fade);
    st.t = Infinity;
    return st;
  }

  // Én gang pr. billede: afspil og vis datoen
  stepTime(dt) {
    if (!this.timeOn) return;
    const o = this.timeOrder();
    if (this.timePlaying && !this.paused) {
      const ms = Math.min(30000, Math.max(8000, o.N * 60));
      this.timeU = Math.min(1, (this.timeU || 0) + (dt || 16) / ms);
      if (this.timeU >= 1) {
        this.timePlaying = false;
        if (this.timePlayBtn) this.timePlayBtn.setText(i18n("play"));
      }
    }
    const v = String(Math.round((this.timeU || 0) * 1000));
    if (this.timeSlider && this.timeSlider.value !== v && document.activeElement !== this.timeSlider) this.timeSlider.value = v;
    const k = Math.min(o.list.length - 1, Math.floor((this.timeU || 0) * o.list.length));
    const nb = k >= 0 ? o.list[k].birth : 0;
    const day = nb ? new Date(nb).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" }) : "";
    const txt = i18n("timeNotes", day, Math.max(0, (this.shownNow || 0)));
    if (this.timeLabel && this.timeLabel._t !== txt) {
      this.timeLabel._t = txt;
      this.timeLabel.setText(txt);
    }
  }

  // Optag 10 sekunder af grafen som video. Rummet, stjernerne, noterne og
  // navnene lægges sammen på ét lærred, der optages. Videoen gemmes i vaulten
  toggleRecord() {
    if (this.rec) {
      this.stopRecord();
      return;
    }
    const C = document.createElement("canvas");
    const k = Math.min(this.dpr || 1, 1920 / Math.max(1, this.w));
    C.width = Math.max(2, Math.round(this.w * k) & ~1);
    C.height = Math.max(2, Math.round(this.h * k) & ~1);
    if (!C.captureStream || typeof MediaRecorder === "undefined") {
      this.notice(i18n("recFail"));
      return;
    }
    const types = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const type = types.find((x) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || "";
    let mr;
    try {
      const stream = C.captureStream(30);
      mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 12000000 } : undefined);
    } catch (e) {
      this.notice(i18n("recFail"));
      return;
    }
    const chunks = [];
    const rec = (this.rec = { C, X: C.getContext("2d"), mr, t0: performance.now(), k, chunks, type: mr.mimeType || type || "video/webm", left: "" });
    mr.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: rec.type });
      this.saveVideo(blob, rec.type.includes("mp4") ? "mp4" : "webm");
    };
    this.recFrame();
    mr.start(1000);
    this.recBtn.toggleClass("is-on", true);
  }

  stopRecord() {
    const r = this.rec;
    if (!r) return;
    this.rec = null;
    try {
      if (r.mr.state !== "inactive") r.mr.stop();
    } catch (e) {
      /* allerede stoppet */
    }
    if (this.recBtn) {
      this.recBtn.setText(i18n("record"));
      this.recBtn.toggleClass("is-on", false);
    }
  }

  // Sidst i hvert billede: læg lagene sammen på optagelsens lærred
  recFrame() {
    const r = this.rec;
    if (!r) return;
    const left = REC_MS - (performance.now() - r.t0);
    if (left <= 0) {
      this.stopRecord();
      return;
    }
    const X = r.X;
    const W = r.C.width;
    const H = r.C.height;
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalAlpha = 1;
    X.globalCompositeOperation = "source-over";
    X.fillStyle = "#000";
    X.fillRect(0, 0, W, H);
    if (this.glr) X.drawImage(this.glCanvas, 0, 0, W, H);
    X.globalCompositeOperation = this.glr ? "lighter" : "source-over";
    if (this.starCanvas && this.sglDirty) X.drawImage(this.starCanvas, 0, 0, W, H);
    X.drawImage(this.canvas, 0, 0, W, H);
    // Strømmenes navne (de er HTML, så de tegnes her som tekst)
    X.globalCompositeOperation = "source-over";
    X.setTransform(W / this.w, 0, 0, H / this.h, 0, 0);
    X.font = "600 11px " + getComputedStyle(this.contentEl).fontFamily;
    X.textBaseline = "middle";
    for (const [g, el] of this._labEls || []) {
      if (el._hid || !el._t) continue;
      const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el._t);
      if (!m) continue;
      const x = +m[1] + 3;
      const y = +m[2] + 8;
      X.globalAlpha = +(el._o || 1);
      X.fillStyle = g.color;
      X.beginPath();
      X.arc(x + 3, y, 3, 0, Math.PI * 2);
      X.fill();
      X.shadowColor = "rgba(0, 0, 0, 0.9)";
      X.shadowBlur = 6;
      X.fillStyle = "#eee3d6";
      X.fillText(g.name + "  " + g.nodes.length, x + 12, y);
      X.shadowBlur = 0;
    }
    X.globalAlpha = 1;
    const sec = String(Math.ceil(left / 1000));
    if (r.left !== sec) {
      r.left = sec;
      this.recBtn.setText(i18n("recording", sec));
    }
  }

  async saveVideo(blob, ext) {
    try {
      const buf = await blob.arrayBuffer();
      const d = new Date();
      const p2 = (x) => String(x).padStart(2, "0");
      const name = `Event Horizon ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}.${p2(d.getMinutes())}.${p2(d.getSeconds())}.${ext}`;
      let path = name;
      const fm = this.app.fileManager;
      if (fm && typeof fm.getAvailablePathForAttachment === "function") {
        try {
          path = await fm.getAvailablePathForAttachment(name, "");
        } catch (e) {
          path = name;
        }
      }
      await this.app.vault.createBinary(path, buf);
      this.notice(i18n("saved", path));
    } catch (e) {
      console.error("Event Horizon: could not save the video", e);
      this.notice(i18n("recFail"));
    }
  }

  stopTour() {
    if (!this.tour && !this.camGoal) return;
    this.tour = null;
    if (this.camGoal !== true) this.camGoal = null;
    this.markScene(-1);
  }

  // Flyv hen til en note (fra søgning, panelet eller forklaringen)
  focusNote(m) {
    if (!m) return;
    this.tour = null;
    this.markScene(-1);
    if (!this.focus) this.zoomBack = this.zoomT;
    this.introCam = false;
    this.camGoal = null;
    this.focus = m;
    this.lastInput = performance.now();
    this.panelNote = undefined;
  }

  onSearch() {
    const q = (this.searchEl.value || "").trim().toLowerCase();
    if (!q) {
      this.matches = null;
      this.matchSet = null;
      return;
    }
    const hits = this.nodes.filter((n) => n.label.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q)));
    hits.sort((p, q2) => (p.label.toLowerCase().startsWith(q) ? 0 : 1) - (q2.label.toLowerCase().startsWith(q) ? 0 : 1) || q2.degree - p.degree);
    this.matches = hits;
    this.matchSet = new Set(hits);
  }

  searchGo() {
    if (this.inIntro()) this.skipIntro();
    if (this.matches && this.matches.length) this.focusNote(this.matches[0]);
  }

  // ---------- Scener ----------
  // Faste kameravinkler, som kameraet glider blødt hen til. "Tur" skifter selv
  // mellem dem, indtil man rører grafen
  makeScenes() {
    const el = this.scenesEl;
    el.empty();
    this.sceneBtns = SCENES.map((sc, i) => {
      const b = el.createEl("button", { text: i18n(sc.key), attr: { title: i18n(sc.key + "_d") } });
      b.onclick = () => {
        if (this.inIntro()) this.skipIntro();
        this.tour = sc.tour ? { i: 0, t: performance.now() } : null;
        this.goScene(sc.tour ? SCENES[0] : sc);
        this.markScene(i);
      };
      return b;
    });
  }

  markScene(i) {
    (this.sceneBtns || []).forEach((b, j) => b.toggleClass("is-on", j === i));
  }

  goScene(sc) {
    this.introCam = false;
    this.focus = null;
    this.vAz = 0;
    this.vInc = 0;
    this.camGoal = { inc: sc.inc, zoom: sc.zoom, az: sc.az };
    this.zoomT = sc.zoom;
    this.lastInput = performance.now();
    this.panelNote = undefined;
  }

  // Hver strøms bane som en svag tråd af gas i strømmens farve, så man kan se,
  // hvilke stjerner der hører sammen. Banen under musen lyser op. Zoomer man ud,
  // står mappens navn ved banen
  drawTracks(arrA, X) {
    if (this.settings.layout === "sphere") return;
    const ctx = this.ctx;
    const NP = 120;
    const P = this._TP || (this._TP = { x: 0, y: 0, k: 1, vis: 1, gx: 0, gy: 0, ga: 0, back: false });
    const xs = this._TX || (this._TX = new Float32Array(NP + 1));
    const ys = this._TY || (this._TY = new Float32Array(NP + 1));
    const vs = this._TV || (this._TV = new Float32Array(NP + 1));
    const hot = this.focus || this.hovered;
    const labA = Math.min(1, Math.max(0, (0.8 - this.zoom) / 0.3)) * arrA;
    this.trackLabels = [];
    const z = this.zoom;
    for (const g of this.groups) {
      const ci = Math.cos(g.inc);
      const si = Math.sin(g.inc);
      const cO = Math.cos(g.node);
      const sO = Math.sin(g.node);
      let best = -1;
      let bestK = 0;
      let bx = 0;
      let by = 0;
      const sel = (hot && hot.group === g) || this.hlGroup === g;
      const off = this.hlGroup && !sel ? 0.35 : 1;
      // Solsystemet: to baner pr. strøm (naboerne inderst, naboernes naboer yderst)
      for (const R of g.Rs || [g.R]) {
        best = -1;
        for (let i = 0; i <= NP; i++) {
          const th = (i / NP) * Math.PI * 2;
          const x = Math.cos(th) * R;
          const y = Math.sin(th) * R;
          const yi = y * ci;
          this.project(x * cO - yi * sO, x * sO + yi * cO, y * si, P, true);
          xs[i] = P.x;
          ys[i] = P.y;
          vs[i] = P.vis;
          if (P.vis > 0.9 && P.k > bestK && Math.hypot(P.x - this.w / 2, P.y - this.h / 2) > this.holeBase() * 1.6) {
            bestK = P.k;
            best = i;
          }
        }
        // to strøg: en bred, blød glød (på lærredet i halv opløsning) og en tynd, skarp linje
        for (const [lw, a, c] of sel ? [[5, 0.08, X], [1.4, 0.5, ctx]] : [[4, 0.035, X], [1, 0.11, ctx]]) {
          c.strokeStyle = g.color;
          c.globalAlpha = a * arrA * off;
          c.lineWidth = lw / Math.sqrt(z);
          c.beginPath();
          let pen = false;
          for (let i = 0; i <= NP; i++) {
            if (vs[i] < 0.5) {
              pen = false;
              continue;
            }
            if (pen) c.lineTo(xs[i], ys[i]);
            else c.moveTo(xs[i], ys[i]);
            pen = true;
          }
          c.stroke();
        }
        if (best >= 0) {
          bx = xs[best];
          by = ys[best];
        }
      }
      if (bestK > 0 && (labA > 0 || sel)) this.trackLabels.push({ g, x: bx, y: by, a: sel ? 1 : labA });
    }
    ctx.globalAlpha = 1;
    X.globalAlpha = 1;
  }

  // Navnene på strømmene (tegnes på skærmen, ikke i verden, så teksten er skarp)
  // Navnene ligger i HTML oven på lærrederne (med skygge), fordi lærredet kun
  // kan lægge lys til: hvid tekst forsvinder oven på den lyse skive.
  // Elementerne genbruges, og kun det, der ændrer sig, skrives
  drawTrackLabels(F) {
    const box = this.labelsEl;
    if (!box) return;
    const L = (!F && this.trackLabels) || [];
    const els = this._labEls || (this._labEls = new Map());
    const seen = this._labSeen || (this._labSeen = new Set());
    seen.clear();
    const used = [];
    for (const l of L) {
      let el = els.get(l.g);
      if (!el) {
        el = box.createDiv({ cls: "eh6-lab" });
        const dot = el.createSpan({ cls: "eh6-dot" });
        dot.style.background = l.g.color;
        el.createSpan({ cls: "eh6-lab-name", text: l.g.name });
        el.createSpan({ cls: "eh6-lab-n", text: String(l.g.nodes.length) });
        el._w = 0;
        el._t = "";
        el._o = "";
        els.set(l.g, el);
      }
      if (!el._w) el._w = el.offsetWidth || 110; // måles én gang
      const sx = Math.round(l.x * this.zoom + this.panX);
      let sy = Math.round(l.y * this.zoom + this.panY);
      // skub navnet ned, hvis det ville ligge oven i et andet
      for (let k = 0; k < 8 && used.some((u) => sx < u.x + u.w + 10 && u.x < sx + el._w + 10 && Math.abs(u.y - sy) < 16); k++) sy += 16;
      used.push({ x: sx, y: sy, w: el._w });
      const tr = `translate(${sx - 3}px, ${sy - 8}px)`;
      if (el._t !== tr) {
        el._t = tr;
        el.style.transform = tr;
      }
      const op = String(Math.round(Math.min(1, 0.92 * l.a) * 100) / 100);
      if (el._o !== op) {
        el._o = op;
        el.style.opacity = op;
      }
      if (el._hid) {
        el._hid = false;
        el.style.display = "";
      }
      seen.add(l.g);
    }
    for (const [g, el] of els) {
      if (!seen.has(g) && !el._hid) {
        el._hid = true;
        el.style.display = "none";
      }
    }
  }

  // Stjerne som ét færdigt billede: gløden (45 %) og en hvid kerne (11 % af radius),
  // lagt sammen som lys. Tegnes med stjernens lysstyrke som gennemsigtighed
  starFor(color) {
    if (!this.starCache) this.starCache = new Map();
    let c = this.starCache.get(color);
    if (!c) {
      const S = 128;
      c = document.createElement("canvas");
      c.width = c.height = S;
      const g = c.getContext("2d");
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.45;
      g.drawImage(this.glowFor(color), 0, 0, S, S);
      g.globalAlpha = 1;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(S / 2, S / 2, S * 0.055, 0, Math.PI * 2);
      g.fill();
      this.starCache.set(color, c);
    }
    return c;
  }

  // Nye noter, noter der vises igen, og tidsmaskinen: hvor meget af noten der
  // ses (lit 0-1), og hvor meget den blusser op (flash 0-1)
  lifeOf(n, now, tm) {
    const L = this._life || (this._life = { lit: 1, flash: 0 });
    L.lit = 1;
    L.flash = 0;
    if (n.born) {
      const age = now - n.born;
      if (age < 0 || age >= 2600) n.born = 0;
      else {
        L.lit = Math.min(1, age / 450);
        L.flash = 1 - age / 2600;
      }
    }
    if (n.fadeIn) {
      const k = (now - n.fadeIn) / 700;
      if (k >= 1 || k < 0) n.fadeIn = 0;
      else L.lit *= k;
    }
    if (tm && n.trank !== undefined) {
      const a = (tm.u - n.trank) / tm.fade;
      if (a <= 0) L.lit = 0;
      else if (a < 1) {
        L.lit *= a;
        L.flash = Math.max(L.flash, 1 - a);
      }
    }
    return L;
  }

  // Billedet til grafikkortets stjerner, i hvidt: r = glødens lys, g = glødens
  // dækning, b = kernen. Laves af de samme to tegninger som starFor
  starSprite() {
    const S = 128;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(this.glowFor("#ffffff"), 0, 0, S, S);
    const glow = g.getImageData(0, 0, S, S).data;
    g.clearRect(0, 0, S, S);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(S / 2, S / 2, S * 0.055, 0, Math.PI * 2);
    g.fill();
    const core = g.getImageData(0, 0, S, S).data;
    const px = new Uint8Array(S * S * 4);
    for (let i = 0; i < px.length; i += 4) {
      px[i] = Math.round((glow[i] * glow[i + 3]) / 255);
      px[i + 1] = glow[i + 3];
      px[i + 2] = core[i + 3];
      px[i + 3] = 255;
    }
    return { size: S, px };
  }

  // Grafikkortets stjernelag, når der er mange noter (ellers null: 2D som før)
  starLayer() {
    const want = this.glr && !this.sglFailed && this.nodes.length >= STAR_GL_MIN;
    if (!want) {
      if (this.sgl && this.sglDirty) {
        this.sgl.clear();
        this.sglDirty = false;
      }
      return null;
    }
    if (!this.sgl) {
      const cv = document.createElement("canvas");
      cv.className = "eh6-stars eh6-add";
      cv.style.width = this.w + "px";
      cv.style.height = this.h + "px";
      this.canvas.parentElement.insertBefore(cv, this.canvas);
      const sgl = new StarGL(cv, this.starSprite());
      if (!sgl.ok) {
        cv.remove();
        this.sglFailed = true;
        return null;
      }
      cv.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.sglFailed = true;
        this.sgl = null;
        cv.remove();
      });
      this.starCanvas = cv;
      this.sgl = sgl;
    }
    this.sglDirty = true;
    return this.sgl;
  }

  glowFor(color) {
    if (!this.glowCache) this.glowCache = new Map();
    let c = this.glowCache.get(color);
    if (!c) {
      c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      this.glowCache.set(color, c);
    }
    return c;
  }

  // Tyngdefeltet omkring den valgte stjerne: blød glød, ringe der breder sig,
  // og partikler der falder ind mod stjernen
  drawField(t) {
    const f = this.focus;
    if (!f || f.px === undefined) return;
    const ctx = this.ctx;
    const R = 90;
    const dtMs = this.paused ? 0 : this.dt || 16;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const g = ctx.createRadialGradient(f.px, f.py, 0, f.px, f.py, R * 1.6);
    g.addColorStop(0, "rgba(255, 230, 190, 0.22)");
    g.addColorStop(1, "rgba(255, 230, 190, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.px, f.py, R * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 220, 170, 1)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.0004 + i / 4) % 1;
      ctx.globalAlpha = (1 - k) * 0.25;
      ctx.beginPath();
      ctx.arc(f.px, f.py, R * (0.3 + k * 1.6), 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!this.fieldP) {
      this.fieldP = Array.from({ length: 90 }, () => ({
        a: Math.random() * Math.PI * 2,
        r: Math.random(),
        v: 0.05 + Math.random() * 0.1,
      }));
    }
    ctx.fillStyle = "#ffe6c0";
    for (const p of this.fieldP) {
      p.r -= (p.v * dtMs) / 1000;
      if (p.r <= 0.05) {
        p.r = 1;
        p.a = Math.random() * Math.PI * 2;
      }
      p.a += (dtMs * 0.0008) / (p.r + 0.1);
      const rr = R * p.r * 1.4;
      ctx.globalAlpha = 0.15 + 0.5 * (1 - p.r);
      ctx.beginPath();
      ctx.arc(f.px + Math.cos(p.a) * rr, f.py + Math.sin(p.a) * rr * 0.5, 1.2 * (1 - p.r) + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  getMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  // Skærmkoordinat -> verdenskoordinat (der hvor noderne ligger)
  toWorld(mx, my) {
    return [(mx - this.panX) / this.zoom, (my - this.panY) / this.zoom];
  }

  // Klik/tryk på en stjerne: zoom ind på den
  tapNode() {
    const n = this.pressNode;
    if (n && !this.didDrag) {
      if (!this.focus) this.zoomBack = this.zoomT; // hertil, når man forlader stjernen
      this.focus = n;
    }
  }

  // Dobbeltklik/dobbelttryk: åbn noten
  openPressed() {
    const n = this.pressNode || this.focus;
    if (n && !this.didDrag) this.app.workspace.openLinkText(n.path, "", false);
  }

  // Berøring (telefon og tablet): én finger flyver rundt eller trækker en stjerne,
  // to fingre zoomer, tryk giver fokus, og dobbelttryk åbner noten.
  // Musen bruger stadig de gamle musehændelser, så intet ændres på computeren
  bindTouch() {
    const cv = this.canvas;
    this.lastTouch = -1e9;
    this.touchPts = new Map();
    this.pinch = null;
    this.lastTap = null;
    const dist = () => {
      const p = [...this.touchPts.values()];
      return Math.max(1, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]));
    };
    // Obsidian bruger selv strøg på telefonen (fx til sidepanelerne). Inde i
    // grafen skal et strøg flyve rundt om hullet i stedet
    const stop = (e) => e.stopPropagation();
    cv.addEventListener("touchstart", stop, { passive: true });
    cv.addEventListener("touchmove", stop, { passive: true });
    cv.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      e.preventDefault();
      this.lastTouch = performance.now();
      this.sound.ensure();
      if (cv.setPointerCapture) {
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (err) {
          // fingeren er allerede sluppet
        }
      }
      this.touchPts.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.touchPts.size === 1) {
        this.touchStart = [e.clientX, e.clientY];
        this.touchMoved = false;
        this.onDown(e);
      } else if (this.touchPts.size === 2) {
        // Anden finger: stop med at flyve/trække og begynd at zoome
        this.dragNode = null;
        this.orbiting = null;
        this.vAz = 0;
        this.vInc = 0;
        this.didDrag = true; // det er ikke et tryk på en stjerne
        this.introCam = false;
        this.stopTour();
        if (this.focus) {
          this.focus = null;
          this.zoomT = this.zoom;
        }
        this.pinch = { d: dist(), z: this.zoomT };
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "touch" || !this.touchPts.has(e.pointerId)) return;
      e.preventDefault();
      this.lastTouch = performance.now();
      this.touchPts.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pinch && this.touchPts.size >= 2) {
        this.lastInput = performance.now();
        this.zoomT = Math.min(15, Math.max(ZOOM_MIN, (this.pinch.z * dist()) / this.pinch.d));
        return;
      }
      if (this.pinch) return;
      // En finger ryster altid lidt. Først efter 8 px tæller det som at trække
      if (!this.touchMoved && Math.hypot(e.clientX - this.touchStart[0], e.clientY - this.touchStart[1]) < 8) return;
      if (!this.touchMoved && this.dragNode) {
        // På en skærm er det vigtigst at kunne flyve rundt: et træk, der starter
        // på en stjerne, drejer også kameraet (et tryk på den giver stadig fokus)
        this.dragNode = null;
        if (this.focus) {
          this.focus = null;
          this.zoomT = this.zoomBack || 1;
        }
        this.camGoal = null;
        const [mx, my] = this.getMouse(e);
        this.orbiting = { x: mx, y: my, t: e.timeStamp };
      }
      this.touchMoved = true;
      this.onMove(e);
    });
    const up = (e) => {
      if (e.pointerType !== "touch" || !this.touchPts.has(e.pointerId)) return;
      this.lastTouch = performance.now();
      this.touchPts.delete(e.pointerId);
      if (this.touchPts.size > 0) return; // stadig en finger på skærmen
      const wasPinch = !!this.pinch;
      this.pinch = null;
      this.onUp(e);
      this.hovered = null;
      if (wasPinch || e.type === "pointercancel" || this.didDrag) {
        this.lastTap = null;
        return;
      }
      // Et rent tryk: fokus. To tryk på samme stjerne lige efter hinanden: åbn noten
      const lt = this.lastTap;
      if (lt && this.pressNode && lt.node === this.pressNode && e.timeStamp - lt.t < 450) {
        this.lastTap = null;
        this.openPressed();
        return;
      }
      this.tapNode();
      this.lastTap = this.pressNode ? { node: this.pressNode, t: e.timeStamp } : null;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
  }

  // Scroll zoomer ind og ud, med musen som midtpunkt
  // Scroll zoomer ind og ud mod hullet (det bliver i midten)
  onWheel(e) {
    e.preventDefault();
    this.lastInput = performance.now();
    if (this.inIntro()) {
      this.skipIntro(); // scroll under introen springer den over
      return;
    }
    this.introCam = false; // man tager selv over
    this.stopTour();
    if (this.focus) {
      this.focus = null;
      this.zoomT = this.zoom;
    }
    const f = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    this.zoomT = Math.min(15, Math.max(ZOOM_MIN, this.zoomT * f));
  }

  // Finder den stjerne, der er tættest på musen (inden for 10 px, eller r px)
  nearestNode(mx, my, r = 10) {
    let best = null;
    let bestDist = r;
    for (const n of this.nodes) {
      if (n.pl && n.pl.vis <= 0 && n.ring >= 0) continue; // skjult bag hullet
      const d = Math.hypot(n.px * this.zoom + this.panX - mx, n.py * this.zoom + this.panY - my);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  onDown(e) {
    this.lastInput = performance.now();
    if (this.filterEl) this.toggleFilters(); // et klik i rummet lukker filterpanelet
    if (this.inIntro()) {
      this.skipIntro(); // klik under introen springer den over
      this.didDrag = true; // klikket skal ikke også vælge en stjerne
      return;
    }
    this.introCam = false; // man tager selv over
    this.stopTour();
    const [mx, my] = this.getMouse(e);
    const touch = e.pointerType === "touch"; // en finger er større og mindre præcis end musen
    let node = this.nearestNode(mx, my, touch ? 24 : 10);
    // Kameraet kan dreje af sig selv, så stjernen under musen glider lidt væk.
    // Den er stadig fremhævet, så et klik tæt på den vælger den
    const hv = this.hovered;
    if (!node && hv && Math.hypot(hv.px * this.zoom + this.panX - mx, hv.py * this.zoom + this.panY - my) < 28) node = hv;
    this.didDrag = false;
    // Andet klik i et dobbeltklik: kameraet er allerede på vej hen til stjernen fra første klik,
    // så den kan være gledet væk fra musen (eller en anden stjerne kan ligge der nu).
    // Klikket tæller stadig som et klik på den første stjerne.
    // (browseren tæller selv klikkene: e.detail er 2 ved andet tryk i et dobbeltklik)
    const lp = this.lastPick;
    if (lp && (e.detail >= 2 || e.timeStamp - lp.t < 450) && Math.hypot(mx - lp.x, my - lp.y) < (touch ? 30 : 16)) {
      lp.t = e.timeStamp;
      this.pressNode = lp.node;
      return;
    }
    this.pressNode = node;
    if (!node) {
      this.lastPick = null; // et nyt tryk i tomt rum: intet dobbeltklik på en gammel stjerne
      // Træk i tomt rum: flyv rundt om hullet
      if (this.focus) {
        this.focus = null;
        this.zoomT = this.zoomBack || 1;
      }
      this.camGoal = null;
      this.vAz = 0;
      this.vInc = 0;
      this.orbiting = { x: mx, y: my, t: e.timeStamp };
      return;
    }
    this.lastPick = { t: e.timeStamp, x: mx, y: my, node };
    this.pulses.push({ x: node.px, y: node.py, born: performance.now() });
    this.dragNode = node;
    const [wx, wy] = this.toWorld(mx, my);
    node.dragX = wx;
    node.dragY = wy;
  }

  // Når musen slippes, vender stjernen tilbage til sin ring
  onUp(e) {
    this.dragNode = null;
    // Tiden måles med musens egne tidsstempler, så det også virker på en langsom pc
    if (this.orbiting && e && e.timeStamp - this.orbiting.t > 80) {
      this.vAz = 0; // musen stod stille, før den blev sluppet
      this.vInc = 0;
    }
    this.orbiting = null;
  }

  onMove(e) {
    const [mx, my] = this.getMouse(e);
    if (this.orbiting) {
      this.lastInput = performance.now();
      const o = this.orbiting;
      const now = e.timeStamp;
      const dAz = -(mx - o.x) * 0.005; // vandret: rundt om hullet
      const dInc = -(my - o.y) * 0.005; // lodret: over eller under skiven
      const dtm = Math.max(4, now - o.t);
      o.x = mx;
      o.y = my;
      o.t = now;
      this.camAz += dAz;
      this.camInc = Math.min(CAM_INC_MAX, Math.max(CAM_INC_MIN, this.camInc + dInc));
      const cap = (x) => Math.max(-0.004, Math.min(0.004, x)); // højst ca. 4 rad/s: roligt og filmisk
      this.vAz = cap(0.6 * this.vAz + (0.4 * dAz) / dtm);
      this.vInc = cap(0.6 * this.vInc + (0.4 * dInc) / dtm);
      this.didDrag = true;
      this.hovered = null;
      return;
    }
    if (this.dragNode) {
      const [wx, wy] = this.toWorld(mx, my);
      this.dragNode.dragX = wx;
      this.dragNode.dragY = wy;
      this.didDrag = true;
      this.hovered = this.dragNode;
      return;
    }
    this.hovered = this.nearestNode(mx, my);
  }
}
