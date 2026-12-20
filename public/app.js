import { initializeStartupSelector } from "./lib/startup-selector.mjs?v=20261015-routing-fix2";
import { loadCommunity, renderCommunity } from "./lib/community.mjs?v=3";
import { buildArrsFiles, targetsToRules } from "./lib/arrs.mjs";
import { displayBundleName } from "./lib/bundle-names.mjs";
import { createZip } from "./lib/zip.mjs";
import { splitCSV } from "./lib/module-package.mjs";

let startupSelector;

const RAW_BASE = "https://raw.githubusercontent.com/chikacya/anywhere-rules/main";
const EXCLUDED_MITM_PATHS = new Set(["mitm/YouTubeBlockADDualSubsArg.amrs", "mitm/YouTubeEnhanceDualSubs.amrs"]);
const isVisibleMitmPath = (path) => /^mitm\/[^/]+\.amrs$/i.test(path) && !EXCLUDED_MITM_PATHS.has(path);
const COMMON_INDEX_URL = `${RAW_BASE}/rules/common/index.json`;
const BK7_INDEX_URL = `${RAW_BASE}/rules/index.json`;
const MITM_API_URL = "https://api.github.com/repos/chikacya/anywhere-rules/contents/mitm?ref=main";
const CATALOG_URLS = { common: "./api/catalog/common", mitm: "./api/catalog/mitm" };
const METADATA_URLS = {
  common: "./resource-metadata-common.json",
  mitm: "./resource-metadata-mitm.json",
};
const METADATA_READ_BYTES = 48 * 1024;
const BK7_PAGE_SIZE = 72;
const CATALOG_REFRESH_MS = 2 * 60 * 1000;
const BK7_SELECTION_KEY = "anywhere-hub-bk7-selection";

const MODULE_ALIASES = {
  BilibiliBlockAD: ["B站", "B 站", "bilibili", "哔哩哔哩"],
  YouTubeEnhanceDualSubsFull: ["油管", "youtube", "dualsubs", "双字幕", "双语字幕"],
  AmapBlockAD: ["高德", "amap", "gaode", "地图"],
  WeiboBlockAD: ["微博", "weibo", "vvebo"],
  QQMusicBlockAD: ["QQ音乐", "qqmusic", "音乐"],
  SpotifyDualSubs: ["spotify", "声破天", "歌词", "dualsubs"],
  XiaoHongShuBlockAD: ["小红书", "rednote", "xhs", "xiaohongshu"],
  StartupAds: ["开屏", "启动广告", "startup", "合集"],
  BaiduMapBlockAD: ["百度地图", "baidumap"],
  BaiduTiebaBlockAD: ["贴吧", "tieba"],
  AliyunDriveBlockAD: ["阿里云盘", "alipan", "网盘"],
  ZhihuBlockAD: ["知乎", "zhihu"],
  KuanBlockAD: ["酷安", "coolapk"],
  MeiTuanBlockAD: ["美团", "外卖", "meituan"],
  TaobaoBlockAD: ["淘宝", "taobao", "阿里"],
  JDPrice: ["京东", "比价", "jd"],
  iRingoMapsArg: ["地图", "apple maps", "iringo"],
  iRingoWeatherKitArg: ["天气", "weather", "iringo"],
};

const KNOWN_UPSTREAMS = {
  BilibiliBlockAD: [
    { label: "kokoryh / Sparkle", url: "https://github.com/kokoryh/Sparkle" },
    { label: "kokoryh / Script", url: "https://github.com/kokoryh/Script" },
  ],
};

const els = {
  tabs: [...document.querySelectorAll("[data-tab]")],
  navBrand: document.querySelector("[data-nav-brand]"),
  panels: [...document.querySelectorAll("[data-panel]")],
  libraryTabs: [...document.querySelectorAll("[data-library]")],
  libraryPanels: [...document.querySelectorAll("[data-library-panel]")],
  commonTabCount: document.querySelector("#commonTabCount"),
  bk7TabCount: document.querySelector("#bk7TabCount"),
  toast: document.querySelector("#toast"),
  themeToggle: document.querySelector("#themeToggle"),
  themeMeta: document.querySelector('meta[name="theme-color"]'),
  installHint: document.querySelector("#installHint"),
  dismissInstallHint: document.querySelector("#dismissInstallHint"),

  refreshRules: document.querySelector("#refreshRules"),
  rulesStatus: document.querySelector("#rulesStatus"),
  rulesSearch: document.querySelector("#rulesSearch"),
  rulesSortBtns: [...document.querySelectorAll("[data-rules-sort]")],
  rulesList: document.querySelector("#rulesList"),
  importSelectedRules: document.querySelector("#importSelectedRules"),

  refreshBk7: document.querySelector("#refreshBk7"),
  bk7Status: document.querySelector("#bk7Status"),
  bk7Search: document.querySelector("#bk7Search"),
  bk7List: document.querySelector("#bk7List"),
  bk7SelectVisible: document.querySelector("#bk7SelectVisible"),
  bk7ClearSelection: document.querySelector("#bk7ClearSelection"),
  bk7LoadMore: document.querySelector("#bk7LoadMore"),
  bk7Sentinel: document.querySelector("#bk7Sentinel"),
  bk7BatchBar: document.querySelector("#bk7BatchBar"),
  bk7SelectedCount: document.querySelector("#bk7SelectedCount"),
  importSelectedBk7: document.querySelector("#importSelectedBk7"),

  floatingBar: document.querySelector("#floatingSelectionBar"),
  floatingCount: document.querySelector("#floatingSelectionCount"),
  floatingClear: document.querySelector("#floatingSelectionClear"),
  floatingImport: document.querySelector("#floatingSelectionImport"),

  startupFeatured: document.querySelector("#startupFeatured"),
  refreshMitm: document.querySelector("#refreshMitm"),
  mitmStatus: document.querySelector("#mitmStatus"),
  mitmSearch: document.querySelector("#mitmSearch"),
  communityStatus: document.querySelector("#communityStatus"),
  mitmSortBtns: [...document.querySelectorAll("[data-mitm-sort]")],
  mitmCatBtns: [...document.querySelectorAll("[data-mitm-cat]")],
  catAllCount: document.querySelector("#catAllCount"),
  catAdCount: document.querySelector("#catAdCount"),
  catEnhanceCount: document.querySelector("#catEnhanceCount"),
  catConfigCount: document.querySelector("#catConfigCount"),
  mitmList: document.querySelector("#mitmList"),

  dropzone: document.querySelector("#dropzone"),
  fileLabel: document.querySelector("#fileLabel"),
  chooseFileBtn: document.querySelector("#chooseFileBtn"),
  file: document.querySelector("#file"),
  parse: document.querySelector("#parse"),
  status: document.querySelector("#status"),
  progress: document.querySelector("#progress"),
  stats: document.querySelector("#stats"),
  conversionResults: document.querySelector("#conversionResults"),
  unresolvedPanel: document.querySelector("#unresolvedPanel"),
  apps: document.querySelector("#apps"),
  appSearch: document.querySelector("#appSearch"),
  preview: document.querySelector("#preview"),
  previewFileName: document.querySelector("#previewFileName"),
  previewFileMeta: document.querySelector("#previewFileMeta"),
  copyPreviewBtn: document.querySelector("#copyPreviewBtn"),
  unresolved: document.querySelector("#unresolved"),
  downloadSelected: document.querySelector("#downloadSelected"),
  downloadAll: document.querySelector("#downloadAll"),
  selectAll: document.querySelector("#selectAll"),
  clearSelection: document.querySelector("#clearSelection"),
  filterFake: document.querySelector("#filterFake"),
  filterPrivate: document.querySelector("#filterPrivate"),
  filterLocal: document.querySelector("#filterLocal"),
  allowShared: document.querySelector("#allowShared"),

  detailDialog: document.querySelector("#detailDialog"),
  detailSheetKind: document.querySelector("#detailSheetKind"),
  detailExpand: document.querySelector("#detailExpand"),
  detailClose: document.querySelector("#detailClose"),
  detailScrollBody: document.querySelector("#detailScrollBody"),
  detailIcon: document.querySelector("#detailIcon"),
  detailTitle: document.querySelector("#detailTitle"),
  detailFormatBadge: document.querySelector("#detailFormatBadge"),
  detailSubMeta: document.querySelector("#detailSubMeta"),
  detailSummary: document.querySelector("#detailSummary"),
  detailTabs: document.querySelector("#detailTabs"),
  detailTabPanel: document.querySelector("#detailTabPanel"),
  detailFooter: document.querySelector(".detail-footer"),
  detailCopyLink: document.querySelector("#detailCopyLink"),
  detailImportBtn: document.querySelector("#detailImportBtn"),
};

let report = null;
let selectedBundleIDs = new Set();
let activePreviewBundleID = "";
let objectUrls = [];
let rules = [];
let rulesSort = "default";
let selectedRuleUrls = new Set();
let mitmScripts = [];
let mitmCat = "all";
let mitmSort = "default";
let communityEntries;
let communityRequest;
let communityUnavailable = false;
let communityRenderedQuery;
let communityMatches = 0;
let bk7Files = [];
let bk7Groups = [];
let bk7VisibleCount = BK7_PAGE_SIZE;
let selectedBk7Urls = readStoredBk7Selection();
let expandedBk7Groups = new Set();
let toastTimer;
let ruleMetadataPromise;
let mitmMetadataPromise;
let bk7LoadPromise;
let bk7RenderFrame;
let bk7Observer;
let importCounts = {};
let importCountsLoaded = false;
let activeDetail = null;
let activeDetailTab = "overview";
let detailTrigger = null;
const embeddedMetadataPromises = new Map();
const catalogPromises = new Map();
const catalogCheckedAt = new Map();
const catalogRefreshes = new Map();
const detailSourceCache = new Map();
const detailInFlight = new Map();
const warmedDetailKinds = new Set();
const LOCAL_SNAPSHOT_FALLBACK_MS = 80;
const DETAIL_WARMUP_LIMIT = 6;

initTheme();
bindEvents();
initPwa();
activateTab(readInitialTab(), { updateHash: false });
loadRepositoryData();
void loadImportStats();
requestAnimationFrame(() => syncAllSliders(false));

function bindEvents() {
  for (const tab of els.tabs) tab.addEventListener("click", () => activateTab(tab.dataset.tab));
  for (const tab of els.libraryTabs) tab.addEventListener("click", () => activateLibrary(tab.dataset.library));
  els.navBrand?.addEventListener("click", (event) => {
    event.preventDefault();
    activateTab("library");
  });

  bindSpecularGlow(els.rulesList);
  bindSpecularGlow(els.mitmList);
  bindDetailPrefetch(els.rulesList, "rule");
  bindDetailPrefetch(els.mitmList, "mitm");
  els.startupFeatured?.addEventListener("pointerdown", () => {
    const collection = mitmScripts.find((s) => s.path === "mitm/StartupAds.amrs");
    if (collection) prefetchMitmDetail(collection);
  });

  els.themeToggle.addEventListener("click", toggleTheme);
  els.dismissInstallHint.addEventListener("click", dismissInstallHint);
  els.refreshRules.addEventListener("click", () => loadRules({ force: true }));
  els.refreshMitm.addEventListener("click", () => loadMitm({ force: true }));
  els.rulesSearch.addEventListener("input", renderRules);
  els.mitmSearch.addEventListener("input", renderMitm);
  els.importSelectedRules?.addEventListener("click", () => importSelectedRules());

  for (const btn of els.rulesSortBtns) {
    btn.addEventListener("click", () => {
      rulesSort = btn.dataset.rulesSort;
      for (const b of els.rulesSortBtns) b.classList.toggle("active", b === btn);
      syncSlider(btn.closest("[data-slider-group]"));
      renderRules();
    });
  }

  for (const btn of els.mitmSortBtns) {
    btn.addEventListener("click", () => {
      mitmSort = btn.dataset.mitmSort;
      for (const b of els.mitmSortBtns) b.classList.toggle("active", b === btn);
      syncSlider(btn.closest("[data-slider-group]"));
      renderMitm();
    });
  }

  for (const btn of els.mitmCatBtns) {
    btn.addEventListener("click", () => {
      mitmCat = btn.dataset.mitmCat;
      for (const b of els.mitmCatBtns) b.classList.toggle("active", b === btn);
      renderMitm();
    });
  }

  els.refreshBk7.addEventListener("click", () => loadBk7({ force: true }));
  els.bk7Search.addEventListener("input", scheduleRenderBk7);
  els.bk7SelectVisible.addEventListener("click", selectFilteredBk7);
  els.bk7ClearSelection.addEventListener("click", clearBk7Selection);
  els.bk7LoadMore.addEventListener("click", loadMoreBk7);
  els.importSelectedBk7?.addEventListener("click", () => importSelectedBk7());

  els.floatingClear.addEventListener("click", () => {
    if (activeLibrary() === "common") {
      selectedRuleUrls.clear();
      for (const card of els.rulesList.querySelectorAll(".res-card.is-selected")) {
        card.classList.remove("is-selected");
        const cb = card.querySelector(".row-select");
        if (cb) cb.checked = false;
      }
      updateRuleImportButtons();
    } else {
      clearBk7Selection();
    }
    updateFloatingBar();
  });
  els.floatingImport.addEventListener("click", () => {
    if (activeLibrary() === "common") importSelectedRules();
    else importSelectedBk7();
  });

  // 详情半窗交互
  els.detailClose.addEventListener("click", closeDetailDialog);
  els.detailExpand.addEventListener("click", () => setDetailExpanded(!els.detailDialog.hasAttribute("data-expanded")));
  els.detailTabs.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-detail-tab]");
    if (btn) switchDetailTab(btn.dataset.detailTab, true);
  });
  els.detailTabs.addEventListener("keydown", (event) => {
    const dir = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    event.preventDefault();
    const btns = [...els.detailTabs.querySelectorAll("[data-detail-tab]")];
    const idx = btns.findIndex((b) => b.dataset.detailTab === activeDetailTab);
    const next = btns[(idx + dir + btns.length) % btns.length];
    if (next) switchDetailTab(next.dataset.detailTab, true);
  });
  els.detailCopyLink.addEventListener("click", () => {
    if (!activeDetail?.subscribeUrl) return;
    copyWithFeedback(els.detailCopyLink, activeDetail.subscribeUrl, "复制订阅");
  });
  els.detailImportBtn.addEventListener("click", () => {
    if (!activeDetail) return;
    if (activeDetail.kind === "mitm") {
      const script = activeDetail.item;
      if (script.path === "mitm/StartupAds.amrs" && startupSelector) {
        closeDetailDialog();
        startupSelector.open(els.detailImportBtn, els.mitmSearch.value.trim());
        return;
      }
      void openModuleImport(script, els.detailImportBtn);
    } else {
      const rule = activeDetail.item;
      openRuleSetImport([rule.rawUrl], [rule.path]);
    }
  });
  els.detailDialog.addEventListener("click", (event) => {
    if (event.target === els.detailDialog) closeDetailDialog();
  });
  els.detailDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    activeDetail = null;
    if (detailTrigger?.isConnected) detailTrigger.focus({ preventScroll: true });
    detailTrigger = null;
  });

  // 隐私报告拖放与操作
  els.chooseFileBtn?.addEventListener("click", (event) => {
    event.stopPropagation();
    els.file.click();
  });
  els.dropzone?.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    els.file.click();
  });
  els.dropzone?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      els.file.click();
    }
  });
  els.dropzone?.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.dropzone.classList.add("is-dragover");
  });
  els.dropzone?.addEventListener("dragleave", () => els.dropzone.classList.remove("is-dragover"));
  els.dropzone?.addEventListener("drop", (event) => {
    event.preventDefault();
    els.dropzone.classList.remove("is-dragover");
    const dropped = event.dataTransfer?.files?.[0];
    if (!dropped) return;
    const transfer = new DataTransfer();
    transfer.items.add(dropped);
    els.file.files = transfer.files;
    updateSelectedFileLabel(dropped);
  });
  els.file.addEventListener("change", () => {
    const file = els.file.files?.[0];
    if (file) updateSelectedFileLabel(file);
  });

  els.parse.addEventListener("click", parseSelectedFile);
  els.downloadSelected.addEventListener("click", () => downloadArtifact([...selectedBundleIDs]));
  els.downloadAll.addEventListener("click", () => downloadArtifact(report?.apps.map((app) => app.bundleID) || []));
  els.copyPreviewBtn?.addEventListener("click", () => {
    if (!els.preview.value) return;
    copyWithFeedback(els.copyPreviewBtn, els.preview.value, "复制规则");
  });
  els.selectAll.addEventListener("click", () => {
    for (const app of getFilteredApps()) selectedBundleIDs.add(app.bundleID);
    renderApps();
  });
  els.clearSelection.addEventListener("click", () => {
    selectedBundleIDs.clear();
    renderApps();
  });
  els.appSearch.addEventListener("input", renderApps);

  // 全局快捷聚焦 `/`
  window.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    const tab = readInitialTab();
    if (tab === "library") (activeLibrary() === "common" ? els.rulesSearch : els.bk7Search).focus();
    else if (tab === "mitm") els.mitmSearch.focus();
    else if (tab === "privacy" && !els.conversionResults.hidden) els.appSearch.focus();
  });

  window.addEventListener("resize", () => syncAllSliders(false));
  window.addEventListener("hashchange", () => activateTab(readInitialTab(), { updateHash: false }));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void refreshActiveCatalog();
  });
  window.addEventListener("pageshow", () => void refreshActiveCatalog());
  window.setInterval(() => void refreshActiveCatalog(), 30 * 1000);
}

function updateSelectedFileLabel(file) {
  if (els.fileLabel) {
    els.fileLabel.innerHTML = `已选择：<code>${escapeHtml(file.name)}</code>（${(file.size / 1024).toFixed(1)} KB）`;
  }
  setStatus("文件已就绪，点击「开始解析」在当前设备本地处理。");
}

function syncSlider(group, animate = true) {
  if (!group) return;
  const thumb = group.querySelector(".slider-thumb");
  const active = group.querySelector(".active");
  if (!thumb || !active || active.offsetWidth === 0) return;
  if (!animate) thumb.style.transition = "none";
  thumb.style.width = `${active.offsetWidth}px`;
  thumb.style.transform = `translateX(${active.offsetLeft}px)`;
  thumb.classList.add("ready");
  if (!animate) {
    thumb.getBoundingClientRect();
    thumb.style.transition = "";
  }
}

function syncAllSliders(animate = true) {
  for (const group of document.querySelectorAll("[data-slider-group]")) syncSlider(group, animate);
}

function bindSpecularGlow(container) {
  if (!container || !window.matchMedia("(hover: hover)").matches) return;
  container.addEventListener("pointermove", (event) => {
    const card = event.target.closest(".res-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${(event.clientX - rect.left).toFixed(1)}px`);
    card.style.setProperty("--my", `${(event.clientY - rect.top).toFixed(1)}px`);
  });
}

function bindDetailPrefetch(container, kind) {
  if (!container) return;
  let hoverTimer = null;
  let lastPath = "";
  const triggerForCard = (card) => {
    const path = card?.dataset?.path;
    if (!path || detailSourceCache.has(path)) return;
    if (kind === "mitm") {
      const script = mitmScripts.find((s) => s.path === path);
      if (script) prefetchMitmDetail(script);
    } else {
      const rule = rules.find((r) => r.path === path);
      if (rule) prefetchRuleDetail(rule);
    }
  };

  // 移动端/点击按下瞬间抢跑预取（抢占手指抬起 + 弹层入场动画的 ~350ms 黄金窗口）
  container.addEventListener("pointerdown", (event) => {
    const card = event.target.closest(".res-card");
    if (card) triggerForCard(card);
  }, { passive: true });

  // 桌面端悬停 60ms 自动静默预取（点击时已就绪，体感 0ms 秒开）
  if (window.matchMedia("(hover: hover)").matches) {
    container.addEventListener("pointerover", (event) => {
      const card = event.target.closest(".res-card");
      const path = card?.dataset?.path || "";
      if (!path || path === lastPath) return;
      lastPath = path;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => triggerForCard(card), 60);
    }, { passive: true });
    container.addEventListener("pointerleave", () => {
      lastPath = "";
      clearTimeout(hoverTimer);
    }, { passive: true });
  }
}

function prefetchMitmDetail(script) {
  if (!script || detailSourceCache.has(script.path) || detailInFlight.has(script.path)) return;
  void fetchAndParseMitmSource(script);
}

function prefetchRuleDetail(rule) {
  if (!rule || detailSourceCache.has(rule.path) || detailInFlight.has(rule.path)) return;
  void fetchAndParseRuleSource(rule);
}

function scheduleDetailWarmup(kind) {
  if (warmedDetailKinds.has(kind) || navigator.connection?.saveData) return;
  const list = kind === "mitm"
    ? mitmScripts.filter((s) => s.path !== "mitm/StartupAds.amrs").slice(0, DETAIL_WARMUP_LIMIT)
    : rules.slice(0, DETAIL_WARMUP_LIMIT);
  if (!list.length) return;
  warmedDetailKinds.add(kind);
  const run = () => {
    void mapWithConcurrency(
      list,
      (item) => (kind === "mitm" ? fetchAndParseMitmSource(item) : fetchAndParseRuleSource(item)),
      2
    );
  };
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 1400 });
  } else {
    setTimeout(run, 900);
  }
}

function readInitialTab() {
  const hash = window.location.hash.slice(1);
  return ["library", "privacy", "mitm"].includes(hash) ? hash : "library";
}

function activateTab(name, { updateHash = true } = {}) {
  for (const tab of els.tabs) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  for (const panel of els.panels) {
    const active = panel.dataset.panel === name;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  }
  if (updateHash && window.location.hash !== `#${name}`) history.replaceState(null, "", `#${name}`);
  window.scrollTo(0, 0);
  if (name === "library") {
    void hydrateRuleMetadata(rules);
    if (activeLibrary() === "common") scheduleDetailWarmup("rule");
    if (activeLibrary() === "bk7") void loadBk7();
  }
  if (name === "mitm") {
    if (communityEntries === undefined) void refreshCommunity();
    void hydrateMitmMetadata(mitmScripts);
    scheduleDetailWarmup("mitm");
  }
  updateFloatingBar();
  requestAnimationFrame(() => syncAllSliders(true));
  void refreshActiveCatalog();
}

function activeLibrary() {
  return els.libraryTabs.find((tab) => tab.classList.contains("active"))?.dataset.library || "common";
}

function activateLibrary(name) {
  for (const tab of els.libraryTabs) {
    const active = tab.dataset.library === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  for (const panel of els.libraryPanels) {
    const active = panel.dataset.libraryPanel === name;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  }
  window.scrollTo(0, 0);
  if (name === "common") void hydrateRuleMetadata(rules);
  if (name === "bk7") void loadBk7();
  if (name === "common") void refreshActiveCatalog();
  updateFloatingBar();
  requestAnimationFrame(() => syncAllSliders(true));
}

async function loadRepositoryData() {
  await Promise.allSettled([loadRules(), loadMitm()]);
}

async function loadRules({ force = false } = {}) {
  setLoading(els.refreshRules, true, "同步中…");
  els.rulesStatus.textContent = "正在同步 GitHub main/rules/common...";
  try {
    // 并发拉取：索引与本地/远程图标元数据同时起飞，避免串行两跳等待
    const localSnapshotPromise = getLocalSnapshotMetadata("common");
    const remoteCatalogPromise = getRemoteCatalog("common", force);
    const data = await fetchJson(`${COMMON_INDEX_URL}${force ? `?t=${Date.now()}` : ""}`, { force, cache: "default" });
    // 优先采用已返回的远程目录，否则先用毫秒级本地快照立即填满全部图标
    const remoteFast = await Promise.race([
      remoteCatalogPromise,
      new Promise((resolve) => setTimeout(() => resolve(null), LOCAL_SNAPSHOT_FALLBACK_MS)),
    ]);
    const initialMeta = remoteFast?.resources || (await localSnapshotPromise) || {};

    rules = (data.files || [])
      .filter((item) => item.output_path?.startsWith("common/") && item.output_path.endsWith(".arrs"))
      .map((item) => {
        const path = `rules/${item.output_path}`;
        const meta = initialMeta[path];
        return {
          name: item.name,
          title: meta?.title || item.name,
          description: item.description || "Anywhere Routing Rule Set",
          ruleCount: item.rule_count ?? 0,
          skippedCount: item.skipped_count ?? 0,
          path,
          rawUrl: `${RAW_BASE}/${path}`,
          iconUrl: meta?.icon ? `data:image/png;base64,${meta.icon}` : "",
          updated: meta?.updated || "",
          metadataLoaded: Boolean(meta),
        };
      });
    selectedRuleUrls = new Set([...selectedRuleUrls].filter((url) => rules.some((rule) => rule.rawUrl === url)));
    ruleMetadataPromise = undefined;
    if (els.commonTabCount) els.commonTabCount.textContent = String(rules.length);
    renderRules();
    if (readInitialTab() === "library" && activeLibrary() === "common") scheduleDetailWarmup("rule");
    els.rulesStatus.textContent = `已同步 ${rules.length} 个常用规则集 · 点击卡片可查看详情与原版规则`;
    // 若刚才用了本地快照，后台继续静默合入远程目录最新图标与日期
    if (!remoteFast) void hydrateRuleMetadata(rules, force);
  } catch (error) {
    els.rulesStatus.textContent = `同步失败：${error.message}`;
    showToast("规则集同步失败，请稍后重试");
  } finally {
    setLoading(els.refreshRules, false, "同步远程");
  }
}

function renderRules() {
  const query = els.rulesSearch.value.trim().toLowerCase();
  let filtered = rules.filter((rule) => `${rule.title} ${rule.name} ${rule.description} ${rule.path}`.toLowerCase().includes(query));
  if (rulesSort === "popular") {
    filtered = filtered.slice().sort((a, b) => (importCounts[b.path] || 0) - (importCounts[a.path] || 0) || a.title.localeCompare(b.title, "zh-CN"));
  } else if (rulesSort === "recent") {
    filtered = filtered.slice().sort((a, b) => (b.updated || "").localeCompare(a.updated || "") || a.title.localeCompare(b.title, "zh-CN"));
  }

  if (rules.length) {
    els.rulesStatus.textContent = query
      ? `匹配 ${filtered.length} / ${rules.length} 个常用规则`
      : `已同步 ${rules.length} 个常用规则集 · 点击卡片可查看详情与原版规则`;
  }

  const fragment = document.createDocumentFragment();
  for (const rule of filtered) {
    const checked = selectedRuleUrls.has(rule.rawUrl);
    const card = document.createElement("article");
    card.className = `res-card${checked ? " is-selected" : ""}`;
    card.dataset.path = rule.path;
    card.innerHTML = `
      <div class="res-head">
        ${resourceIcon("globe", rule.iconUrl)}
        <div class="res-title-wrap">
          <h3 class="res-title" title="${escapeHtml(rule.title)}">${escapeHtml(rule.title)}</h3>
          <div class="res-sub">${rule.ruleCount.toLocaleString()} 条规则${rule.skippedCount ? ` · 跳过 ${rule.skippedCount}` : ""}</div>
        </div>
        <label class="card-check" aria-label="选择 ${escapeHtml(rule.title)}">
          <input class="row-select" type="checkbox" ${checked ? "checked" : ""} />
        </label>
      </div>
      <p class="res-desc">${escapeHtml(rule.description)}</p>
      <div class="res-foot">
        <div class="res-meta-left">
          ${rule.updated ? `<time datetime="${escapeHtml(rule.updated)}">${escapeHtml(rule.updated)}</time>` : ""}
          <span data-import-path="${escapeHtml(rule.path)}">${importCountText(rule.path)}</span>
        </div>
        <div class="res-card-btns">
          <button type="button" class="btn ghost-detail" data-detail>详情</button>
          <button class="btn tint" type="button" data-import aria-label="导入 ${escapeHtml(rule.title)}">一键导入</button>
        </div>
      </div>
    `;

    const checkWrap = card.querySelector(".card-check");
    const checkbox = card.querySelector(".row-select");
    checkWrap.addEventListener("click", (event) => event.stopPropagation());
    checkbox.addEventListener("change", (event) => {
      const isChecked = event.currentTarget.checked;
      if (isChecked) selectedRuleUrls.add(rule.rawUrl);
      else selectedRuleUrls.delete(rule.rawUrl);
      card.classList.toggle("is-selected", isChecked);
      updateRuleImportButtons();
      updateFloatingBar();
    });

    card.querySelector("[data-detail]").addEventListener("click", (event) => {
      event.stopPropagation();
      openRuleDetail(rule, event.currentTarget);
    });
    card.querySelector("[data-import]").addEventListener("click", (event) => {
      event.stopPropagation();
      openRuleSetImport([rule.rawUrl], [rule.path]);
    });
    card.addEventListener("click", () => openRuleDetail(rule, card));
    hydrateResourceIcon(card);
    fragment.append(card);
  }
  if (!filtered.length && rules.length) {
    fragment.append(emptyState("没有匹配的规则集", "清空搜索", () => {
      els.rulesSearch.value = "";
      renderRules();
      els.rulesSearch.focus();
    }));
  } else if (!filtered.length) {
    fragment.append(emptyState("正在加载常用规则集…"));
  }
  els.rulesList.replaceChildren(fragment);
  updateRuleImportButtons();
  updateFloatingBar();
}

function updateRuleImportButtons() {
  if (!els.importSelectedRules) return;
  els.importSelectedRules.disabled = selectedRuleUrls.size === 0;
  els.importSelectedRules.textContent = selectedRuleUrls.size ? `导入所选 ${selectedRuleUrls.size}` : "导入所选";
}

function importSelectedRules() {
  const selected = rules.filter((rule) => selectedRuleUrls.has(rule.rawUrl));
  openRuleSetImport(selected.map((rule) => rule.rawUrl), selected.map((rule) => rule.path));
}

async function loadBk7({ force = false } = {}) {
  if (bk7LoadPromise && !force) return bk7LoadPromise;
  setLoading(els.refreshBk7, true, "同步中…");
  els.bk7Status.textContent = "正在读取 Blackmatrix7 目录索引...";
  bk7LoadPromise = fetchJson(`${BK7_INDEX_URL}${force ? `?t=${Date.now()}` : ""}`, { force })
    .then((data) => {
      bk7Files = (data.files || []).map((item) => ({
        name: item.name,
        sourcePath: item.source_path,
        outputFile: item.output_path.split("/").pop(),
        path: `rules/${item.output_path}`,
        rawUrl: `${RAW_BASE}/rules/${item.output_path}`,
        ruleCount: item.rule_count ?? 0,
        skippedCount: item.skipped_count ?? 0,
      }));
      const availableUrls = new Set(bk7Files.map((file) => file.rawUrl));
      selectedBk7Urls = new Set([...selectedBk7Urls].filter((url) => availableUrls.has(url)));
      bk7Groups = groupBk7Files(bk7Files);
      bk7VisibleCount = BK7_PAGE_SIZE;
      if (els.bk7TabCount) els.bk7TabCount.textContent = String(bk7Groups.length);
      els.bk7Status.textContent = `已同步 ${bk7Files.length.toLocaleString()} 个文件，${bk7Groups.length.toLocaleString()} 个目录`;
      renderBk7();
      observeBk7Sentinel();
    })
    .catch((error) => {
      els.bk7Status.textContent = `目录同步失败：${error.message}`;
      showToast("BK7 目录同步失败，请稍后重试");
    })
    .finally(() => {
      setLoading(els.refreshBk7, false, "同步目录");
      bk7LoadPromise = undefined;
    });
  return bk7LoadPromise;
}

function groupBk7Files(files) {
  const groups = new Map();
  for (const file of files) {
    const [, , directory = file.name] = file.path.split("/");
    if (!groups.has(directory)) groups.set(directory, { key: directory, files: [] });
    groups.get(directory).files.push(file);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      files: group.files.sort((a, b) => a.path.localeCompare(b.path)),
      ruleCount: group.files.reduce((total, file) => total + file.ruleCount, 0),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function filteredBk7Groups() {
  const query = els.bk7Search.value.trim().toLowerCase();
  if (!query) return bk7Groups;
  return bk7Groups.filter((group) => {
    const searchable = `${group.key} ${group.files.map((file) => `${file.name} ${file.path} ${file.sourcePath}`).join(" ")}`.toLowerCase();
    return searchable.includes(query);
  });
}

function scheduleRenderBk7() {
  bk7VisibleCount = BK7_PAGE_SIZE;
  cancelAnimationFrame(bk7RenderFrame);
  bk7RenderFrame = requestAnimationFrame(renderBk7);
}

function renderBk7() {
  const filtered = filteredBk7Groups();
  const visibleGroups = filtered.slice(0, bk7VisibleCount);
  const fragment = document.createDocumentFragment();
  for (const group of visibleGroups) fragment.append(createBk7Group(group));
  if (!visibleGroups.length) fragment.append(emptyState(bk7Groups.length ? "没有匹配的 BK7 规则集" : "目录加载后将在这里显示"));
  els.bk7List.replaceChildren(fragment);
  els.bk7LoadMore.hidden = visibleGroups.length >= filtered.length;
  updateBk7Controls(filtered.length);
  updateFloatingBar();
}

function createBk7Group(group) {
  const selectedCount = group.files.filter((file) => selectedBk7Urls.has(file.rawUrl)).length;
  const expanded = expandedBk7Groups.has(group.key);
  const groupElement = document.createElement("article");
  groupElement.className = `bk7-group${selectedCount ? " is-selected" : ""}`;
  groupElement.innerHTML = `
    <div class="bk7-row">
      <label class="bk7-check" aria-label="选择 ${escapeHtml(group.key)} 的全部 ${group.files.length} 个规则文件">
        <input type="checkbox" ${selectedCount === group.files.length ? "checked" : ""} />
      </label>
      <button class="bk7-trigger" type="button" aria-expanded="${expanded}" aria-label="${expanded ? "收起" : "展开"} ${escapeHtml(group.key)}">
        <svg class="bk7-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        <span class="bk7-name-wrap">
          <strong>${escapeHtml(group.key)}</strong>
          <span>${group.files.length} 个变体${selectedCount ? ` · 已选 ${selectedCount}` : ""}</span>
        </span>
      </button>
      <span class="bk7-count">${formatRuleCount(group.ruleCount)} 条</span>
      <a class="btn secondary btn-sm" href="${escapeHtml(group.files[0].rawUrl)}" target="_blank" rel="noreferrer">Raw</a>
    </div>
  `;
  const checkbox = groupElement.querySelector("input");
  checkbox.indeterminate = selectedCount > 0 && selectedCount < group.files.length;
  checkbox.addEventListener("change", () => toggleBk7Group(group, checkbox.checked));
  groupElement.querySelector(".bk7-trigger").addEventListener("click", () => {
    if (expandedBk7Groups.has(group.key)) expandedBk7Groups.delete(group.key);
    else expandedBk7Groups.add(group.key);
    renderBk7();
  });
  if (expanded) groupElement.append(createBk7Variants(group));
  return groupElement;
}

function createBk7Variants(group) {
  const variants = document.createElement("div");
  variants.className = "bk7-variants";
  variants.innerHTML = `<p class="bk7-variants-note">每项均可单独导入：上方为 Anywhere 导入文件名，下方为 Blackmatrix7 上游来源。</p>`;
  for (const file of group.files) {
    const tags = describeBk7VariantTags(file);
    const variant = document.createElement("div");
    variant.className = "bk7-variant";
    variant.innerHTML = `
      <input type="checkbox" aria-label="选择 ${escapeHtml(file.outputFile)}" ${selectedBk7Urls.has(file.rawUrl) ? "checked" : ""} />
      <div class="bk7-variant-copy">
        <div class="bk7-variant-head">
          <strong>${escapeHtml(file.outputFile)}</strong>
          ${tags.map((tag) => `<span class="variant-pill">${escapeHtml(tag)}</span>`).join("")}
        </div>
        <span class="bk7-variant-meta">${formatRuleCount(file.ruleCount)} 条规则${file.skippedCount ? ` · 跳过 ${file.skippedCount}` : ""} · 来源：${escapeHtml(file.sourcePath)}</span>
      </div>
      <a class="btn-link" href="${escapeHtml(file.rawUrl)}" target="_blank" rel="noreferrer">Raw</a>
    `;
    variant.querySelector("input").addEventListener("change", (event) => toggleBk7File(file, event.currentTarget.checked));
    variants.append(variant);
  }
  return variants;
}

function describeBk7VariantTags(file) {
  const name = file.outputFile.replace(/\.arrs$/i, "").toLowerCase();
  const tags = [];
  if (/(^|_)all(?:_|$)/.test(name)) tags.push("全量组合");
  if (/(^|_)no_resolve(?:_|$)/.test(name)) tags.push("不解析 DNS");
  else if (/(^|_)resolve(?:_|$)/.test(name)) tags.push("启用 DNS");
  if (/(^|_)domain(?:_|$)/.test(name)) tags.push("仅域名");
  if (/(^|_)(?:ip|cidr)(?:_|$)/.test(name)) tags.push("IP / CIDR");
  if (/(^|_)reject(?:_|$)/.test(name)) tags.push("拦截策略");
  return tags.length ? tags : ["标准变体"];
}

function toggleBk7Group(group, checked) {
  for (const file of group.files) {
    if (checked) selectedBk7Urls.add(file.rawUrl);
    else selectedBk7Urls.delete(file.rawUrl);
  }
  persistBk7Selection();
  renderBk7();
}

function toggleBk7File(file, checked) {
  if (checked) selectedBk7Urls.add(file.rawUrl);
  else selectedBk7Urls.delete(file.rawUrl);
  persistBk7Selection();
  renderBk7();
}

function selectFilteredBk7() {
  for (const group of filteredBk7Groups()) for (const file of group.files) selectedBk7Urls.add(file.rawUrl);
  persistBk7Selection();
  renderBk7();
}

function clearBk7Selection() {
  selectedBk7Urls.clear();
  persistBk7Selection();
  renderBk7();
}

function loadMoreBk7() {
  bk7VisibleCount += BK7_PAGE_SIZE;
  renderBk7();
}

function updateBk7Controls(filteredCount = filteredBk7Groups().length) {
  const hasSelection = selectedBk7Urls.size > 0;
  els.bk7SelectVisible.disabled = filteredCount === 0;
  els.bk7ClearSelection.disabled = !hasSelection;
  if (els.importSelectedBk7) els.importSelectedBk7.disabled = !hasSelection;
  if (els.bk7SelectedCount) els.bk7SelectedCount.textContent = `已选 ${selectedBk7Urls.size.toLocaleString()} 项`;
}

function importSelectedBk7() {
  const selected = bk7Files.filter((file) => selectedBk7Urls.has(file.rawUrl));
  if (!selected.length) return;
  openRuleSetImport(selected.map((file) => file.rawUrl));
}

function updateFloatingBar() {
  if (readInitialTab() !== "library") {
    els.floatingBar.hidden = true;
    return;
  }
  const count = activeLibrary() === "common" ? selectedRuleUrls.size : selectedBk7Urls.size;
  els.floatingBar.hidden = count === 0;
  els.floatingCount.textContent = `已选 ${count.toLocaleString()} 项`;
  els.floatingImport.textContent = count > 1 ? `逐项导入 ${count} 项到 Anywhere` : "导入所选到 Anywhere";
}

function observeBk7Sentinel() {
  if (!("IntersectionObserver" in window) || bk7Observer) return;
  bk7Observer = new IntersectionObserver((entries) => {
    const [entry] = entries;
    if (!entry.isIntersecting || activeLibrary() !== "bk7") return;
    const count = filteredBk7Groups().length;
    if (bk7VisibleCount < count) loadMoreBk7();
  }, { rootMargin: "520px 0px" });
  bk7Observer.observe(els.bk7Sentinel);
}

// =========================================================================
// MITM 模块列表与开屏焦点横幅
// =========================================================================
function mapMitmCatalogEntries(resources) {
  return Object.entries(resources)
    .filter(([path]) => isVisibleMitmPath(path))
    .map(([path, metadata]) => ({
      name: path.split("/").pop().replace(/\.amrs$/i, ""),
      title: metadata.title || path.split("/").pop().replace(/\.amrs$/i, ""),
      filename: path.split("/").pop(),
      path,
      rawUrl: `${RAW_BASE}/${path}`,
      reject: metadata.reject ? { rawUrl: `${RAW_BASE}/${metadata.reject}`, path: metadata.reject } : null,
      iconUrl: metadata.icon ? `data:image/png;base64,${metadata.icon}` : "",
      updated: metadata.updated || "",
      sourceVersion: metadata.version || "",
      version: metadata.moduleVersion || metadata.version || "",
      versionKind: metadata.moduleVersion ? "module-v1" : undefined,
      module: metadata.module || "",
      description: metadata.description || "",
      hosts: metadata.hosts,
      metadataLoaded: true,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
}

async function loadMitm({ force = false } = {}) {
  if (force) void refreshCommunity();
  setLoading(els.refreshMitm, true, "同步中…");
  els.mitmStatus.textContent = "正在同步 GitHub main/mitm...";
  const hasRealMitm = () => mitmScripts.some((s) => !s.synthetic);
  try {
    const startupRefresh = startupSelector && (force || !hasRealMitm()) ? startupSelector.refresh() : Promise.resolve();
    const remoteCatalogPromise = getRemoteCatalog("mitm", force);

    // 首次渲染时若远程目录超过 80ms 未返，先用同域本地快照秒出全部图标与模块列表
    if (!force && !hasRealMitm()) {
      const fast = await Promise.race([
        remoteCatalogPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), LOCAL_SNAPSHOT_FALLBACK_MS)),
      ]);
      if (!fast) {
        const snapshot = await getLocalSnapshotMetadata("mitm");
        if (snapshot && Object.keys(snapshot).length && !hasRealMitm()) {
          mitmScripts = mapMitmCatalogEntries(snapshot);
          renderMitm();
        }
      }
    }

    const [, catalog] = await Promise.all([startupRefresh, remoteCatalogPromise]);
    if (catalog) {
      if (!hasRealMitm() || catalogHasChanges("mitm", catalog)) {
        mitmScripts = mapMitmCatalogEntries(catalog.resources);
        renderMitm();
      }
    } else if (!hasRealMitm()) {
      const data = await fetchJson(`${MITM_API_URL}${force ? `&t=${Date.now()}` : ""}`, { force });
      const mitmFiles = data.filter((item) => item.type === "file");
      const rejectFiles = new Map(mitmFiles.filter((item) => item.name.endsWith(".arrs")).map((item) => [item.name.toLowerCase(), item]));
      mitmScripts = mitmFiles
        .filter((item) => isVisibleMitmPath(`mitm/${item.name}`))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((item) => ({
          name: item.name.replace(/\.amrs$/i, ""),
          title: item.name.replace(/\.amrs$/i, ""),
          filename: item.name,
          path: item.path,
          rawUrl: `${RAW_BASE}/${item.path}`,
          reject: findRejectForMitm(item, rejectFiles),
          iconUrl: "",
        }));
      renderMitm();
      if (readInitialTab() === "mitm") void hydrateMitmMetadata(mitmScripts, force);
    }
    mitmMetadataPromise = undefined;
  } catch (error) {
    if (!mitmScripts.length) {
      els.mitmStatus.textContent = `同步失败：${error.message}`;
      showToast("MITM 模块同步失败，请稍后重试");
    }
  } finally {
    setLoading(els.refreshMitm, false, "同步远程");
  }
}

function parseMitmDescription(description = "") {
  const parts = description.split(/\s*｜\s*/).filter(Boolean);
  const source = parts
    .filter((part) => /^(来源|作者)[：:]/.test(part))
    .map((part) => part.replace(/^(来源|作者)[：:]\s*/, ""))
    .join(" · ");
  const nonSource = parts.filter((part) => !/^(来源|作者)[：:]/.test(part));
  const sentences = (nonSource[0] || "")
    .match(/[^。！？]+[。！？]?/g)
    ?.map((s) => s.trim())
    .filter(Boolean) || [];
  return {
    source,
    summary: sentences[0] || "请求与响应改写模块。",
    features: sentences.length ? sentences : ["请求与响应改写模块。"],
    maintenance: nonSource.slice(1).join(" "),
  };
}

function isAdBlockScript(script) {
  return /去广告|广告|净化|开屏/.test(`${script.title} ${script.description || ""}`);
}

function isConfigurableScript(script) {
  const cached = detailSourceCache.get(script.path);
  if (cached?.parameters?.length) return true;
  return /可配置|参数|Arg/i.test(`${script.title} ${script.name} ${script.description || ""}`);
}

function renderStartupFeatured(collection, query = "") {
  if (!collection) {
    els.startupFeatured.hidden = true;
    return;
  }
  els.startupFeatured.hidden = false;
  const catalogApps = startupSelector?.catalog?.apps || [];
  const availableCount = catalogApps.filter((a) => a.available).length;
  const selectedIds = startupSelector?.ids || [];
  const selectedApps = catalogApps.filter((a) => selectedIds.includes(a.id));
  const ruleCount = selectedApps.reduce((sum, a) => sum + (a.rules || 0), 0);
  const hostCount = new Set(selectedApps.flatMap((a) => a.hosts || [])).size;
  const matchedApps = query
    ? catalogApps.filter((a) => `${a.label} ${a.id}`.toLowerCase().includes(query))
    : [];

  const previewPills = selectedApps
    .slice(0, 5)
    .map((a) => `<span class="mini-app-pill">${escapeHtml(a.label)}</span>`)
    .join("");
  const extraCount = selectedApps.length > 5 ? `<span class="mini-app-pill">+${selectedApps.length - 5}</span>` : "";

  els.startupFeatured.innerHTML = `
    <div class="spotlight-left">
      ${resourceIcon("anywhere", collection.iconUrl || "./icons/startup-ads.png")}
      <div class="spotlight-copy">
        <div class="spotlight-title-row">
          <h2>${escapeHtml(collection.title)}</h2>
          <span class="spotlight-tag">按需自选组合</span>
          ${matchedApps.length ? `<span class="spotlight-tag">命中 ${matchedApps.length} 款应用</span>` : ""}
        </div>
        <p>按常用应用自由勾选，实时生成单一可刷新订阅模块 <code>StartupAds.amod</code>，避免默认接管全量应用。</p>
        <div class="spotlight-preview-chips">
          ${
            selectedApps.length
              ? `${previewPills}${extraCount}<span class="mini-app-pill is-stat">${ruleCount} 条规则 · ${hostCount} 个域名</span>`
              : `<span class="mini-app-pill is-stat">${availableCount ? `收录 ${availableCount} 款可用应用 · 尚未选择` : "支持按应用自由组合订阅"}</span>`
          }
          <span class="mini-app-pill is-stat" data-import-path="${escapeHtml(collection.path)}">${importCountText(collection.path)}</span>
        </div>
      </div>
    </div>
    <div class="spotlight-right">
      <button type="button" class="btn secondary" id="startupDetailBtn">详情</button>
      <button type="button" class="btn primary" id="openStartupBtn">
        ${selectedApps.length ? `调整组合 (${selectedApps.length})` : "选择应用"}
      </button>
    </div>
  `;

  hydrateResourceIcon(els.startupFeatured);
  els.startupFeatured.querySelector("#startupDetailBtn")?.addEventListener("click", (event) => {
    openMitmDetail(collection, event.currentTarget);
  });
  els.startupFeatured.querySelector("#openStartupBtn")?.addEventListener("click", (event) => {
    if (startupSelector) startupSelector.open(event.currentTarget, els.mitmSearch.value.trim());
    else showToast("开屏应用目录正在加载，请稍候");
  });
}

function matchMitmScript(script, query) {
  if (!query) return { matched: true, reason: "" };
  const parsed = parseMitmDescription(script.description);
  const aliases = MODULE_ALIASES[script.name] || [];
  const hosts = script.hosts ?? detailSourceCache.get(script.path)?.hosts ?? [];
  const titleHit = `${script.title} ${script.name} ${script.filename}`.toLowerCase().includes(query);
  const hostHit = hosts.find((h) => h.toLowerCase().includes(query));
  const aliasHit = aliases.find((a) => a.toLowerCase().includes(query));
  const sourceHit = parsed.source.toLowerCase().includes(query);
  const descHit = (script.description || "").toLowerCase().includes(query);

  if (!titleHit && !hostHit && !aliasHit && !sourceHit && !descHit) return { matched: false, reason: "" };
  if (hostHit) return { matched: true, reason: `域名命中 · ${hostHit}` };
  if (!titleHit && aliasHit) return { matched: true, reason: `别名命中 · ${aliasHit}` };
  if (!titleHit && sourceHit) return { matched: true, reason: `署名命中 · ${parsed.source}` };
  return { matched: true, reason: "" };
}

function refreshCommunity() {
  if (communityRequest) return communityRequest;
  communityRequest = loadCommunity(fetch)
    .then((entries) => {
      communityEntries = entries;
      communityUnavailable = false;
      communityRenderedQuery = undefined;
      renderMitm();
    })
    .catch(() => {
      if (communityEntries === undefined) {
        communityUnavailable = true;
        els.communityStatus.textContent = "社区目录暂不可用，请稍后同步重试";
        renderMitm();
      }
    })
    .finally(() => { communityRequest = undefined; });
  return communityRequest;
}

function renderMitm() {
  let collection = mitmScripts.find((s) => s.path === "mitm/StartupAds.amrs");
  if (startupSelector) {
    if (!collection) {
      collection = {
        path: "mitm/StartupAds.amrs",
        title: "应用开屏去广告",
        name: "StartupAds",
        filename: "StartupAds.amrs",
        rawUrl: `${RAW_BASE}/mitm/StartupAds.amrs`,
        iconUrl: "./icons/startup-ads.png",
        updated: startupSelector.catalog.updated,
        description: "来源：@ddgksf2013 ｜ 组合常用应用，按需去开屏。",
        synthetic: true,
      };
      mitmScripts.unshift(collection);
    } else {
      const pos = mitmScripts.indexOf(collection);
      if (pos > 0) {
        mitmScripts.splice(pos, 1);
        mitmScripts.unshift(collection);
      }
      collection.synthetic = !collection.metadataLoaded;
      collection.description ||= "来源：@ddgksf2013 ｜ 组合常用应用，按需去开屏。";
    }
    collection.scope = startupSelector.ids;
    collection.version = startupSelector.revisionFor(collection.scope);
    collection.versionKind = "startup-scope-v1";
  }

  const query = els.mitmSearch.value.trim().toLowerCase();
  renderStartupFeatured(collection, query);
  if (communityEntries !== undefined && communityRenderedQuery !== query) {
    communityMatches = renderCommunity(document, communityEntries, query);
    communityRenderedQuery = query;
  }

  const regularScripts = mitmScripts.filter((s) => s.path !== "mitm/StartupAds.amrs");
  els.catAllCount.textContent = String(regularScripts.length);
  els.catAdCount.textContent = String(regularScripts.filter(isAdBlockScript).length);
  els.catEnhanceCount.textContent = String(regularScripts.filter((s) => !isAdBlockScript(s)).length);
  els.catConfigCount.textContent = String(regularScripts.filter(isConfigurableScript).length);

  let results = [];
  for (const script of regularScripts) {
    if (mitmCat === "adblock" && !isAdBlockScript(script)) continue;
    if (mitmCat === "enhance" && isAdBlockScript(script)) continue;
    if (mitmCat === "configurable" && !isConfigurableScript(script)) continue;
    const hit = matchMitmScript(script, query);
    if (hit.matched) results.push({ script, reason: hit.reason });
  }

  if (mitmSort === "popular") {
    results.sort((a, b) => (importCounts[b.script.path] || 0) - (importCounts[a.script.path] || 0) || a.script.title.localeCompare(b.script.title, "zh-CN"));
  } else if (mitmSort === "recent") {
    results.sort((a, b) => (b.script.updated || "").localeCompare(a.script.updated || "") || a.script.title.localeCompare(b.script.title, "zh-CN"));
  }

  if (regularScripts.length) {
    els.mitmStatus.textContent = query || mitmCat !== "all"
      ? `显示 ${results.length} / ${regularScripts.length} 个独立模块`
      : `${regularScripts.length} 个独立模块`;
  }

  const fragment = document.createDocumentFragment();
  for (const { script, reason } of results) {
    const parsed = parseMitmDescription(script.description);
    const configurable = isConfigurableScript(script);
    const hasModule = Boolean(publishedModuleURL(script));
    const card = document.createElement("article");
    card.className = "res-card";
    card.dataset.path = script.path;
    card.innerHTML = `
      <div class="res-head">
        ${resourceIcon("anywhere", script.iconUrl)}
        <div class="res-title-wrap">
          <h3 class="res-title" title="${escapeHtml(script.title)}">${escapeHtml(script.title)}</h3>
          <div class="res-sub" title="${escapeHtml(parsed.source || script.filename)}">${escapeHtml(parsed.source || script.filename)}</div>
        </div>
      </div>
      <p class="res-desc">${escapeHtml(parsed.summary)}</p>
      ${reason ? `<span class="match-reason">${escapeHtml(reason)}</span>` : ""}
      <div class="res-foot">
        <div class="res-meta-left">
          ${script.updated ? `<time datetime="${escapeHtml(script.updated)}">${escapeHtml(script.updated)}</time>` : ""}
          ${configurable ? '<span class="meta-pill-arg">可配置</span>' : ""}
          <span data-import-path="${escapeHtml(script.path)}">${importCountText(script.path)}</span>
        </div>
        <div class="res-card-btns">
          <button type="button" class="btn ghost-detail" data-detail>详情</button>
          <button type="button" class="btn tint" data-import ${hasModule ? "" : 'disabled title="上游尚未提供正式 .amod 文件"'}>
            ${hasModule ? "一键导入" : "待发布"}
          </button>
        </div>
      </div>
    `;

    card.querySelector("[data-detail]").addEventListener("click", (event) => {
      event.stopPropagation();
      openMitmDetail(script, event.currentTarget);
    });
    card.querySelector("[data-import]").addEventListener("click", (event) => {
      event.stopPropagation();
      void openModuleImport(script, event.currentTarget);
    });
    card.addEventListener("click", () => openMitmDetail(script, card));
    hydrateResourceIcon(card);
    fragment.append(card);
  }

  const startupMatch = query && collection && (
    matchMitmScript(collection, query).matched ||
    startupSelector?.catalog.apps.some(app => `${app.label} ${app.id}`.toLowerCase().includes(query))
  );
  const hasOtherMatches = communityMatches || startupMatch;
  const communitySettled = communityEntries !== undefined || communityUnavailable;
  if (!results.length && regularScripts.length && !hasOtherMatches && (!query || communitySettled)) {
    const message = query && !communityUnavailable ? "没有匹配的模块" : "没有匹配的独立模块";
    fragment.append(emptyState(message, "重置筛选", () => {
      mitmCat = "all";
      els.mitmSearch.value = "";
      for (const b of els.mitmCatBtns) b.classList.toggle("active", b.dataset.mitmCat === "all");
      renderMitm();
    }));
  } else if (!results.length && !regularScripts.length && !hasOtherMatches) {
    fragment.append(emptyState("正在加载 MITM 模块…"));
  }

  els.mitmList.replaceChildren(fragment);
  if (regularScripts.length && readInitialTab() === "mitm") scheduleDetailWarmup("mitm");
}

// =========================================================================
// 按需加载的多标签可展开详情半窗
// =========================================================================
function setDetailExpanded(expanded) {
  els.detailDialog.toggleAttribute("data-expanded", expanded);
  const label = expanded ? "收起至半屏" : "展开详情";
  els.detailExpand.title = label;
  els.detailExpand.setAttribute("aria-label", label);
  els.detailExpand.setAttribute("aria-expanded", String(expanded));
  els.detailExpand.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${expanded ? "m6 9 6 6 6-6" : "m6 15 6-6 6 6"}" /></svg>`;
}

function closeDetailDialog() {
  if (els.detailDialog.open) els.detailDialog.close();
}

function openMitmDetail(script, trigger) {
  detailTrigger = trigger;
  const isStartup = script.path === "mitm/StartupAds.amrs";
  const parsed = parseMitmDescription(script.description);
  const subscribeUrl = publishedModuleURL(script) || script.rawUrl;
  const cached = detailSourceCache.get(script.path);

  activeDetail = {
    kind: "mitm",
    item: script,
    parsed,
    isStartup,
    subscribeUrl,
    loading: !cached,
    sourceData: cached || null,
    tabs: [
      { id: "overview", label: "功能" },
      { id: "source", label: "来源与适配" },
      { id: "hosts", label: "主机范围", count: cached ? cached.hosts.length : null },
      { id: "raw", label: "原版源码" },
    ],
  };

  setDetailExpanded(false);
  els.detailSheetKind.textContent = "模块详情";
  els.detailIcon.innerHTML = resourceIcon("anywhere", script.iconUrl || (isStartup ? "./icons/startup-ads.png" : ""));
  hydrateResourceIcon(els.detailIcon);
  els.detailTitle.textContent = script.title;
  els.detailFormatBadge.textContent = ".amod";
  const countStr = importCountText(script.path);
  els.detailSubMeta.textContent = [script.updated || "", countStr].filter(Boolean).join(" · ") || script.filename;
  els.detailSummary.textContent = parsed.summary;

  els.detailCopyLink.hidden = isStartup;
  els.detailFooter.classList.toggle("single-action", isStartup);
  els.detailImportBtn.disabled = !isStartup && !publishedModuleURL(script);
  els.detailImportBtn.textContent = isStartup
    ? (startupSelector?.count ? `调整应用组合 (${startupSelector.count})` : "选择应用")
    : publishedModuleURL(script)
      ? "一键导入"
      : "正式模块待发布";

  switchDetailTab("overview", false);
  document.body.classList.add("modal-open");
  if (!els.detailDialog.open) els.detailDialog.showModal();
  els.detailScrollBody.scrollTop = 0;

  if (!cached) {
    void fetchAndParseMitmSource(script).then((data) => {
      if (!activeDetail || activeDetail.item.path !== script.path) return;
      activeDetail.loading = false;
      activeDetail.sourceData = data;
      const hostsTab = activeDetail.tabs.find((t) => t.id === "hosts");
      if (hostsTab && data) hostsTab.count = data.hosts.length;
      switchDetailTab(activeDetailTab, false, false);
    });
  }
}

function openRuleDetail(rule, trigger) {
  detailTrigger = trigger;
  const cached = detailSourceCache.get(rule.path);

  activeDetail = {
    kind: "rule",
    item: rule,
    subscribeUrl: rule.rawUrl,
    loading: !cached,
    sourceData: cached || null,
    tabs: [
      { id: "overview", label: "规则概览" },
      { id: "source", label: "来源与文件" },
      { id: "raw", label: "原版规则" },
    ],
  };

  setDetailExpanded(false);
  els.detailSheetKind.textContent = "规则集详情";
  els.detailIcon.innerHTML = resourceIcon("globe", rule.iconUrl);
  hydrateResourceIcon(els.detailIcon);
  els.detailTitle.textContent = rule.title;
  els.detailFormatBadge.textContent = ".arrs";
  const countStr = importCountText(rule.path);
  els.detailSubMeta.textContent = [rule.updated || "", `${rule.ruleCount.toLocaleString()} 条规则`, countStr].filter(Boolean).join(" · ");
  els.detailSummary.textContent = rule.description;

  els.detailCopyLink.hidden = false;
  els.detailFooter.classList.remove("single-action");
  els.detailImportBtn.disabled = false;
  els.detailImportBtn.textContent = "一键导入";

  switchDetailTab("overview", false);
  document.body.classList.add("modal-open");
  if (!els.detailDialog.open) els.detailDialog.showModal();
  els.detailScrollBody.scrollTop = 0;

  if (!cached) {
    void fetchAndParseRuleSource(rule).then((data) => {
      if (!activeDetail || activeDetail.item.path !== rule.path) return;
      activeDetail.loading = false;
      activeDetail.sourceData = data;
      switchDetailTab(activeDetailTab, false, false);
    });
  }
}

async function fetchAndParseMitmSource(script) {
  if (detailSourceCache.has(script.path)) return detailSourceCache.get(script.path);
  if (detailInFlight.has(script.path)) return detailInFlight.get(script.path);

  const url = publishedModuleURL(script) || script.rawUrl;
  const task = (async () => {
    try {
      const response = await fetch(url, { cache: "default" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.text();
      const hostsRaw = raw.match(/^hostname\s*=\s*(.*)$/m)?.[1] || "";
      const hosts = [...new Set(hostsRaw.split(",").map((s) => s.trim()).filter(Boolean))];

      let section = "rule";
      const parameters = [];
      const seenParams = new Set();
      for (const line of raw.split(/\r?\n/)) {
        if (/^\[/.test(line)) {
          section = line.toLowerCase().includes("param") ? "parameter" : "rule";
          continue;
        }
        if (section === "parameter" && /^[01],/.test(line)) {
          const fields = splitCSV(line);
          const label = (fields[3] || fields[2] || "").trim();
          const note = (fields[4] || "").trim();
          const defaultValue = (fields[5] || "").trim();
          if (label && !seenParams.has(label)) {
            seenParams.add(label);
            parameters.push({ label, note, defaultValue });
          }
        }
      }

      const headText = raw.split(/\r?\n/).slice(0, 80).join("\n");
      const upstreamsMap = new Map();
      for (const preset of KNOWN_UPSTREAMS[script.name] || []) upstreamsMap.set(preset.url, preset);
      const urlMatches = headText.match(/https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/g) || [];
      for (const rawUrl of urlMatches) {
        const clean = rawUrl.replace(/[.,;)]+$/, "");
        if (/chikacya\/anywhere-rules/i.test(clean)) continue;
        const parts = clean.replace("https://github.com/", "").split("/");
        if (parts.length >= 2) {
          const repoUrl = `https://github.com/${parts[0]}/${parts[1]}`;
          if (!upstreamsMap.has(repoUrl)) upstreamsMap.set(repoUrl, { label: `${parts[0]} / ${parts[1]}`, url: repoUrl });
        }
      }

      const result = {
        hosts,
        parameters,
        upstreams: [...upstreamsMap.values()],
        sourcePreview: formatRawPreview(raw, url.split("/").pop(), 120),
      };
      detailSourceCache.set(script.path, result);
      return result;
    } catch (error) {
      return { hosts: [], parameters: [], upstreams: KNOWN_UPSTREAMS[script.name] || [], sourcePreview: null, error: error.message };
    } finally {
      detailInFlight.delete(script.path);
    }
  })();

  detailInFlight.set(script.path, task);
  return task;
}

async function fetchAndParseRuleSource(rule) {
  if (detailSourceCache.has(rule.path)) return detailSourceCache.get(rule.path);
  if (detailInFlight.has(rule.path)) return detailInFlight.get(rule.path);

  const task = (async () => {
    try {
      const response = await fetch(rule.rawUrl, { cache: "default" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.text();
      const sources = [];
      let inSources = false;
      for (const line of raw.split(/\r?\n/).slice(0, 40)) {
        if (/^#\s*SOURCES:/i.test(line)) {
          inSources = true;
          continue;
        }
        if (inSources) {
          const m = line.match(/^#\s*-\s*(.+)$/);
          if (m) sources.push(m[1].trim());
          else inSources = false;
        }
      }
      const result = {
        sources,
        sourcePreview: formatRawPreview(raw, `${rule.name}.arrs`, 100),
      };
      detailSourceCache.set(rule.path, result);
      return result;
    } catch (error) {
      return { sources: [], sourcePreview: null, error: error.message };
    } finally {
      detailInFlight.delete(rule.path);
    }
  })();

  detailInFlight.set(rule.path, task);
  return task;
}

function formatRawPreview(raw, filename, maxLines = 110) {
  const bytes = new Blob([raw]).size;
  const allLines = raw.split(/\r?\n/);
  const totalLines = allLines.length;
  const shown = [];
  for (let i = 0; i < Math.min(totalLines, maxLines); i++) {
    let line = allLines[i];
    const iconMatch = line.match(/^(\s*icon-(?:light|dark)\s*=\s*)([A-Za-z0-9+/=]{120,})\s*$/i);
    if (iconMatch) {
      const kb = (iconMatch[2].length / 1024).toFixed(1);
      line = `${iconMatch[1]}<Base64 PNG · ${kb} KB，完整数据见 Raw>`;
    } else if (line.length > 260) {
      line = `${line.slice(0, 240)} … <本行共 ${line.length.toLocaleString()} 字符，完整见 Raw>`;
    }
    shown.push(line);
  }
  return { filename, bytes, totalLines, truncated: totalLines > maxLines, text: shown.join("\n") };
}

function switchDetailTab(tabId, focusTab = false, animate = true) {
  if (!activeDetail) return;
  activeDetailTab = tabId;

  els.detailTabs.innerHTML = activeDetail.tabs
    .map(
      (t) =>
        `<button type="button" class="detail-tab-btn" role="tab" data-detail-tab="${t.id}" aria-selected="${t.id === tabId}" tabindex="${t.id === tabId ? 0 : -1}">${escapeHtml(t.label)}${
          typeof t.count === "number" ? `<span class="detail-tab-count">${t.count}</span>` : ""
        }</button>`
    )
    .join("");

  const panel = els.detailTabPanel;
  if (animate) {
    panel.style.animation = "none";
    panel.getBoundingClientRect();
    panel.style.animation = "";
  }

  if (activeDetail.kind === "mitm") renderMitmDetailTab(activeDetail, tabId, panel);
  else renderRuleDetailTab(activeDetail, tabId, panel);

  if (focusTab) els.detailTabs.querySelector(`[data-detail-tab="${tabId}"]`)?.focus();
}

function renderMitmDetailTab(detail, tabId, panel) {
  const { item: script, parsed, sourceData, loading, isStartup } = detail;

  if (tabId === "overview") {
    const features = isStartup
      ? [
          "按应用自由选择需要的开屏规则，不默认接管全部应用。",
          "将所选脚本与配套路由打包为单一动态模块订阅（StartupAds.amod）。",
          "组合范围固定，在 Anywhere 中刷新可同步所选应用的最新规则。",
        ]
      : parsed.features;
    const featuresHtml = features.map((f) => `<li>${escapeHtml(f)}</li>`).join("");
    const params = sourceData?.parameters || [];
    const paramsHtml = loading
      ? `<p class="status-meta">正在读取模块配置参数…</p>`
      : params.length
        ? `
          <section>
            <h3 class="detail-section-title">可在 Anywhere 配置（${params.length} 项）</h3>
            <div class="param-grid">
              ${params
                .map(
                  (p) => `
                  <div class="param-card">
                    <div class="param-card-head">
                      <span class="param-card-title"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10m4 0h2M14 5v4M4 17h4m4 0h8M8 15v4"/></svg>${escapeHtml(p.label)}</span>
                      ${p.defaultValue ? `<span class="param-default" title="默认值：${escapeHtml(p.defaultValue)}">${escapeHtml(p.defaultValue)}</span>` : ""}
                    </div>
                    ${p.note ? `<p class="param-note">${escapeHtml(p.note)}</p>` : ""}
                  </div>
                `
                )
                .join("")}
            </div>
          </section>
        `
        : "";
    const maintHtml = parsed.maintenance
      ? `<section><h3 class="detail-section-title">维护与适配说明</h3><div class="maintenance-card">${escapeHtml(parsed.maintenance)}</div></section>`
      : "";

    panel.innerHTML = `<section><h3 class="detail-section-title">功能范围</h3><ul class="feature-list">${featuresHtml}</ul></section>${paramsHtml}${maintHtml}`;
    return;
  }

  if (tabId === "source") {
    const upstreams = sourceData?.upstreams || KNOWN_UPSTREAMS[script.name] || [];
    const upstreamLinks = upstreams.length
      ? `<div class="source-links-wrap">${upstreams.map((u) => `<a class="source-link" href="${escapeHtml(u.url)}" target="_blank" rel="noreferrer">${escapeHtml(u.label)} ↗</a>`).join("")}</div>`
      : "";
    const mergedSourceHtml = `<div class="source-merged">${
      parsed.source ? `<span>${escapeHtml(parsed.source)}</span>` : !upstreams.length ? `<span style="color:var(--ink-tertiary)">待维护清单补充</span>` : ""
    }${upstreamLinks}</div>`;

    const modUrl = publishedModuleURL(script);
    const fileLinks = [
      modUrl ? `<a class="source-link" href="${escapeHtml(modUrl)}" target="_blank" rel="noreferrer">${escapeHtml(script.name)}.amod ↗</a>` : "",
      `<a class="source-link" href="${escapeHtml(script.rawUrl)}" target="_blank" rel="noreferrer">${escapeHtml(script.filename)} ↗</a>`,
      script.reject?.rawUrl ? `<a class="source-link" href="${escapeHtml(script.reject.rawUrl)}" target="_blank" rel="noreferrer">${escapeHtml(script.reject.rawUrl.split("/").pop())} ↗</a>` : "",
    ]
      .filter(Boolean)
      .join("");

    panel.innerHTML = `
      <dl class="source-dl">
        <div><dt>来源与署名</dt><dd>${mergedSourceHtml}</dd></div>
        <div><dt>适配发布</dt><dd><a class="source-link" href="https://github.com/chikacya/anywhere-rules" target="_blank" rel="noreferrer">chikacya / anywhere-rules ↗</a></dd></div>
        <div><dt>模块源码</dt><dd><div class="source-links-wrap">${fileLinks}</div></dd></div>
        ${parsed.maintenance ? `<div><dt>适配记录</dt><dd>${escapeHtml(parsed.maintenance)}</dd></div>` : ""}
      </dl>
    `;
    return;
  }

  if (tabId === "raw") {
    if (loading) {
      panel.innerHTML = `<div class="raw-loading">正在从仓库读取原版模块源码…</div>`;
      return;
    }
    renderRawSourceViewer(panel, sourceData?.sourcePreview, publishedModuleURL(script) || script.rawUrl);
    return;
  }

  // Tab 3: 主机范围
  if (loading) {
    panel.innerHTML = `<div class="raw-loading">正在读取模块声明的 hostname 主机列表…</div>`;
    return;
  }
  const hosts = sourceData?.hosts || [];
  const introText = isStartup ? "以下为全量声明主机，实际组合按所选应用生成。" : "来自模块声明的 hostname 字段";
  panel.innerHTML = `
    <div class="hosts-intro">
      <span>${escapeHtml(introText)}</span>
      ${hosts.length ? `<button type="button" class="btn-link" id="copyAllHostsBtn">复制全部 (${hosts.length})</button>` : ""}
    </div>
    ${
      hosts.length > 6
        ? `<label class="search-field search-field-sm"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="5.8"/><path d="m15.2 15.2 4.2 4.2"/></svg><input id="detailHostFilter" type="search" placeholder="筛选此模块的 ${hosts.length} 个主机域名…" /></label>`
        : ""
    }
    <ul id="detailHostList" class="host-list"></ul>
  `;

  const listEl = panel.querySelector("#detailHostList");
  const renderHosts = (filterText = "") => {
    const q = filterText.trim().toLowerCase();
    const visible = hosts.filter((h) => !q || h.toLowerCase().includes(q));
    if (!visible.length) {
      listEl.innerHTML = `<li class="host-row"><span class="host-name" style="color:var(--ink-tertiary)">${
        hosts.length ? "没有匹配的主机域名" : "当前模块未声明 MITM hostname"
      }</span></li>`;
      return;
    }
    listEl.innerHTML = visible
      .map(
        (host) => `
        <li class="host-row">
          <code class="host-name">${escapeHtml(host)}</code>
          <span class="host-row-actions">
            <button type="button" class="host-copy-btn" data-copy-host="${escapeHtml(host)}" aria-label="复制 ${escapeHtml(host)}" title="复制域名">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </span>
        </li>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-copy-host]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await copyText(btn.dataset.copyHost, `已复制 ${btn.dataset.copyHost}`);
        btn.classList.add("is-copied");
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>';
        setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        }, 1300);
      });
    });
  };
  renderHosts();
  panel.querySelector("#detailHostFilter")?.addEventListener("input", (event) => renderHosts(event.currentTarget.value));
  panel.querySelector("#copyAllHostsBtn")?.addEventListener("click", () => copyText(hosts.join(", "), `已复制全部 ${hosts.length} 个主机域名`));
}

function renderRuleDetailTab(detail, tabId, panel) {
  const { item: rule, sourceData, loading } = detail;
  if (tabId === "overview") {
    panel.innerHTML = `
      <section>
        <h3 class="detail-section-title">规则集说明</h3>
        <ul class="feature-list">
          <li>${escapeHtml(rule.description)}</li>
          <li>共包含 <strong>${rule.ruleCount.toLocaleString()}</strong> 条有效匹配规则${rule.skippedCount ? `（转换时已跳过 ${rule.skippedCount} 条不兼容规则）` : ""}。</li>
          <li>纯网络层域名 / IP 分流规则，无需开启 MITM 证书解密，可在 Anywhere 中自由分配直连、代理或拦截策略。</li>
        </ul>
      </section>
    `;
    return;
  }

  if (tabId === "raw") {
    if (loading) {
      panel.innerHTML = `<div class="raw-loading">正在从仓库读取原版规则文件…</div>`;
      return;
    }
    renderRawSourceViewer(panel, sourceData?.sourcePreview, rule.rawUrl);
    return;
  }

  const sources = sourceData?.sources || [];
  const sourcesRow = sources.length
    ? `<div><dt>上游规则源</dt><dd><div class="source-merged">${sources
        .map((src) =>
          /^https?:\/\//.test(src)
            ? `<a class="source-link" href="${escapeHtml(src)}" target="_blank" rel="noreferrer">${escapeHtml(src.replace(/^https?:\/\//, ""))} ↗</a>`
            : `<code>${escapeHtml(src)}</code>`
        )
        .join("")}</div></dd></div>`
    : "";

  panel.innerHTML = `
    <dl class="source-dl">
      <div><dt>仓库路径</dt><dd><code>${escapeHtml(rule.path)}</code></dd></div>
      <div><dt>文件格式</dt><dd>Anywhere Routing Rule Set (<code>.arrs</code>)</dd></div>
      ${rule.updated ? `<div><dt>更新时间</dt><dd>${escapeHtml(rule.updated)}</dd></div>` : ""}
      ${sourcesRow}
      <div><dt>发布仓库</dt><dd><a class="source-link" href="https://github.com/chikacya/anywhere-rules" target="_blank" rel="noreferrer">chikacya / anywhere-rules ↗</a></dd></div>
      <div><dt>Raw 源码</dt><dd><a class="source-link" href="${escapeHtml(rule.rawUrl)}" target="_blank" rel="noreferrer">${escapeHtml(rule.name)}.arrs ↗</a></dd></div>
    </dl>
  `;
}

function renderRawSourceViewer(panel, preview, rawUrl) {
  if (!preview || !preview.text) {
    panel.innerHTML = `<div class="maintenance-card">暂时无法读取原版预览，可直接打开 <a class="source-link" href="${escapeHtml(rawUrl)}" target="_blank" rel="noreferrer">GitHub Raw ↗</a> 查看原版文件。</div>`;
    return;
  }
  const sizeLabel = preview.bytes >= 1024 ? `${(preview.bytes / 1024).toFixed(1)} KB` : `${preview.bytes} B`;
  const lines = preview.text.split("\n");
  const linesHtml = lines
    .map((line, i) => {
      const trimmed = line.trim();
      let cls = "";
      if (trimmed.startsWith("#")) cls = "is-comment";
      else if (/^\[[^\]]+\]$/.test(trimmed)) cls = "is-section";
      else if (/^[A-Za-z0-9_-]+\s*=/.test(trimmed)) cls = "is-kv";
      return `<div class="code-line"><span class="code-ln">${i + 1}</span><span class="code-txt ${cls}">${escapeHtml(line || " ")}</span></div>`;
    })
    .join("");

  panel.innerHTML = `
    <div class="raw-viewer">
      <div class="raw-viewer-bar">
        <div class="raw-viewer-meta">
          <strong>${escapeHtml(preview.filename)}</strong>
          <span>${preview.totalLines.toLocaleString()} 行 · ${sizeLabel}</span>
        </div>
        <div class="raw-viewer-actions">
          <button type="button" class="btn secondary btn-sm" id="rawCopyBtn">复制预览</button>
          <a class="btn secondary btn-sm" href="${escapeHtml(rawUrl)}" target="_blank" rel="noreferrer">完整 Raw ↗</a>
        </div>
      </div>
      <div class="raw-code-scroll">${linesHtml}</div>
      ${
        preview.truncated
          ? `<div class="raw-truncated-foot"><span>已展示前 ${lines.length} 行（全文件共 ${preview.totalLines.toLocaleString()} 行）</span><a class="source-link" href="${escapeHtml(rawUrl)}" target="_blank" rel="noreferrer">打开完整文件 ↗</a></div>`
          : ""
      }
    </div>
  `;
  panel.querySelector("#rawCopyBtn")?.addEventListener("click", (event) => {
    copyWithFeedback(event.currentTarget, preview.text, "复制预览");
  });
}

// =========================================================================
// 隐私报告本地解析工作台
// =========================================================================
async function parseSelectedFile() {
  const file = els.file.files?.[0];
  if (!file) {
    setStatus("请选择 iOS App 隐私报告 .ndjson 文件。");
    els.file.click();
    return;
  }
  setBusy(true);
  setStatus("正在本地解析报告...");
  els.progress.value = 0;
  els.preview.value = "";
  els.stats.innerHTML = "";
  els.apps.innerHTML = "";
  els.unresolved.innerHTML = "";
  els.appSearch.value = "";
  els.conversionResults.hidden = true;
  els.unresolvedPanel.hidden = true;
  selectedBundleIDs.clear();
  activePreviewBundleID = "";

  const worker = new Worker("./report-worker.js", { type: "module" });
  worker.onmessage = (event) => {
    const { type, progress, report: nextReport, message } = event.data || {};
    if (type === "progress") {
      els.progress.value = Math.min(95, Math.floor(progress.lineCount / 1000));
      setStatus(`已读取 ${progress.lineCount.toLocaleString()} 行，网络记录 ${progress.networkCount.toLocaleString()} 条，代理容器目标 ${progress.proxyTargetCount.toLocaleString()} 个。`);
    }
    if (type === "done") {
      worker.terminate();
      report = nextReport;
      selectedBundleIDs = new Set(report.apps.slice(0, 1).map((app) => app.bundleID));
      activePreviewBundleID = report.apps[0]?.bundleID || "";
      els.progress.value = 100;
      setBusy(false);
      renderReport();
    }
    if (type === "error") {
      worker.terminate();
      setBusy(false);
      setStatus(`解析失败：${message}`);
    }
  };
  worker.onerror = (event) => {
    worker.terminate();
    setBusy(false);
    setStatus(`解析失败：${event.message || "Worker 运行异常"}`);
  };
  worker.postMessage({
    file,
    options: {
      filters: { fakeIp: els.filterFake.checked, privateIp: els.filterPrivate.checked, localIp: els.filterLocal.checked },
      attribution: { allowSharedExact: els.allowShared.checked },
    },
  });
}

function renderReport() {
  if (!report) return;
  const summary = report.attributionSummary;
  setStatus(`完成：${report.networkCount.toLocaleString()} 条网络记录，${report.apps.length.toLocaleString()} 个应用，${summary.unresolvedCount.toLocaleString()} 个代理容器目标待确认。`);
  els.stats.innerHTML = `
    <div><strong>${report.networkCount.toLocaleString()}</strong><span>网络记录</span></div>
    <div><strong>${report.apps.length.toLocaleString()}</strong><span>识别应用</span></div>
    <div><strong>${(report.proxyTargets?.length || 0).toLocaleString()}</strong><span>代理容器目标</span></div>
    <div><strong>${summary.unresolvedCount.toLocaleString()}</strong><span>待确认目标</span></div>
  `;
  els.conversionResults.hidden = false;
  els.unresolvedPanel.hidden = !report.unresolvedProxyTargets?.length;
  renderApps();
  renderUnresolved();
}

function renderApps() {
  if (!report) return;
  const apps = getFilteredApps();
  const fragment = document.createDocumentFragment();
  for (const app of apps) {
    const row = document.createElement("label");
    row.className = `app-row${activePreviewBundleID === app.bundleID ? " is-active" : ""}`;
    row.innerHTML = `<input type="checkbox" ${selectedBundleIDs.has(app.bundleID) ? "checked" : ""}><span class="app-main"><span class="app-name">${escapeHtml(displayBundleName(app.bundleID))}</span><span class="app-meta">${app.count.toLocaleString()} 条规则候选 · hits ${app.hits.toLocaleString()}</span></span><button type="button" class="btn-link">预览</button>`;
    const checkbox = row.querySelector("input");
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selectedBundleIDs.add(app.bundleID);
      else selectedBundleIDs.delete(app.bundleID);
      updateDownloadButtons();
    });
    row.querySelector("button").addEventListener("click", (event) => {
      event.preventDefault();
      activePreviewBundleID = app.bundleID;
      showPreview(app.bundleID);
      renderApps();
    });
    fragment.append(row);
  }
  if (!apps.length) fragment.append(emptyState("没有匹配的应用"));
  els.apps.replaceChildren(fragment);
  updateDownloadButtons();
  const target = apps.find((a) => a.bundleID === activePreviewBundleID) || apps[0];
  if (target) showPreview(target.bundleID);
  else {
    els.preview.value = "";
    if (els.copyPreviewBtn) els.copyPreviewBtn.disabled = true;
  }
}

function renderUnresolved() {
  if (!report) return;
  els.unresolved.innerHTML = (report.unresolvedProxyTargets || []).slice(0, 80).map((target) => {
    const candidates = target.candidateApps?.length ? `候选：${target.candidateApps.slice(0, 3).join(", ")}` : "未找到可靠候选";
    return `<li><code>${escapeHtml(target.value)}</code><span>${target.hits.toLocaleString()} hits · ${escapeHtml(target.attribution)} · ${escapeHtml(candidates)}</span></li>`;
  }).join("");
}

function showPreview(bundleID) {
  const app = report?.apps.find((item) => item.bundleID === bundleID);
  if (!app) return;
  const generated = buildFilesForApp(app)[0];
  if (els.previewFileName) els.previewFileName.textContent = generated?.filename || `${readableRuleSetName(app)}.arrs`;
  if (els.previewFileMeta) els.previewFileMeta.textContent = `${app.bundleID} · ${app.count.toLocaleString()} 条候选规则 · hits ${app.hits.toLocaleString()}`;
  els.preview.value = generated?.content.split("\n").slice(0, 180).join("\n") || "";
  if (els.copyPreviewBtn) els.copyPreviewBtn.disabled = !els.preview.value;
}

function downloadArtifact(bundleIDs) {
  if (!report || !bundleIDs.length) return;
  revokeUrls();
  const files = buildFilesForBundles(bundleIDs);
  if (!files.length) return;
  const singleFile = files.length === 1;
  const blob = singleFile ? new Blob([files[0].content], { type: "text/plain;charset=utf-8" }) : createZip(files);
  const url = URL.createObjectURL(blob);
  objectUrls.push(url);
  const link = document.createElement("a");
  link.href = url;
  link.download = singleFile ? files[0].filename : "anywhere-app-rules.zip";
  link.click();
}

function buildFilesForBundles(bundleIDs) {
  return bundleIDs.flatMap((bundleID) => {
    const app = report.apps.find((item) => item.bundleID === bundleID);
    return app ? buildFilesForApp(app) : [];
  });
}

function buildFilesForApp(app) {
  return buildArrsFiles(readableRuleSetName(app), targetsToRules(app.targets), {
    bundleID: app.bundleID,
    generatedAt: new Date().toISOString(),
    note: "Generated locally in browser; proxy-container traffic is attributed conservatively.",
  });
}

function readableRuleSetName(app) {
  const label = displayBundleName(app.bundleID);
  const name = label.includes("(") ? label.slice(0, label.lastIndexOf("(")).trim() : label;
  return name || app.bundleID;
}

function getFilteredApps() {
  if (!report) return [];
  const query = els.appSearch.value.trim().toLowerCase();
  return report.apps.filter((app) => !query || `${displayBundleName(app.bundleID)} ${app.bundleID}`.toLowerCase().includes(query));
}

function updateDownloadButtons() {
  const hasSelection = selectedBundleIDs.size > 0;
  els.downloadSelected.disabled = !hasSelection;
  els.downloadAll.disabled = !report?.apps.length;
  if (!report) return;
  const selectedCount = buildFilesForBundles([...selectedBundleIDs]).length;
  const totalCount = buildFilesForBundles(report.apps.map((app) => app.bundleID)).length;
  els.downloadSelected.textContent = selectedCount === 1 ? "下载所选 .arrs" : "下载所选 ZIP";
  els.downloadAll.textContent = totalCount === 1 ? "下载全部 .arrs" : "下载全部 ZIP";
}

function findRejectForMitm(item, rejectFiles) {
  const baseName = item.name.replace(/\.amrs$/i, "");
  const candidates = [`${baseName}Reject.arrs`, `${baseName.replace(/(?:BlockAD|PriceUnlock|Unlock)$/i, "")}Reject.arrs`];
  const reject = candidates.map((name) => rejectFiles.get(name.toLowerCase())).find(Boolean);
  return reject ? { rawUrl: `${RAW_BASE}/${reject.path}` } : null;
}

// =========================================================================
// 目录元数据水合与定时刷新（保持 catalogHasChanges 合同）
// =========================================================================
function hydrateRuleMetadata(ruleSets, force = false) {
  if (ruleMetadataPromise || !ruleSets.length) return ruleMetadataPromise;
  ruleMetadataPromise = hydrateResourceMetadata(ruleSets, "common", force).finally(() => {
    if (rules === ruleSets) ruleMetadataPromise = undefined;
  });
  return ruleMetadataPromise;
}

function hydrateMitmMetadata(scripts, force = false) {
  if (mitmMetadataPromise || !scripts.length || scripts.every((script) => script.metadataLoaded)) return mitmMetadataPromise;
  mitmMetadataPromise = hydrateResourceMetadata(scripts, "mitm", force).finally(() => {
    if (mitmScripts === scripts) mitmMetadataPromise = undefined;
  });
  return mitmMetadataPromise;
}

async function hydrateResourceMetadata(resources, type, force) {
  const metadataByPath = await getEmbeddedResourceMetadata(type, force);
  const current = type === "common" ? () => rules : () => mitmScripts;
  if (current() !== resources) return;
  let changed = false;
  for (let index = 0; index < resources.length; index += 1) {
    const metadata = metadataByPath[resources[index].path];
    if (!metadata) continue;
    const prev = resources[index];
    const nextTitle = metadata.title || prev.title;
    const nextIcon = metadata.icon ? `data:image/png;base64,${metadata.icon}` : prev.iconUrl;
    const nextUpdated = metadata.updated || "";
    const nextSourceVersion = metadata.version || "";
    const nextVersion = metadata.moduleVersion || metadata.version || "";
    const nextVersionKind = metadata.moduleVersion ? "module-v1" : undefined;
    const nextModule = metadata.module || "";
    const nextDesc = metadata.description || prev.description || "";
    const nextHosts = metadata.hosts ?? prev.hosts;
    const isDiff =
      prev.title !== nextTitle ||
      prev.iconUrl !== nextIcon ||
      (prev.updated || "") !== nextUpdated ||
      (prev.sourceVersion || "") !== nextSourceVersion ||
      (prev.version || "") !== nextVersion ||
      (prev.module || "") !== nextModule ||
      (prev.description || "") !== nextDesc ||
      JSON.stringify(prev.hosts) !== JSON.stringify(nextHosts) ||
      !prev.metadataLoaded;
    if (!isDiff) continue;
    resources[index] = {
      ...prev,
      title: nextTitle,
      iconUrl: nextIcon,
      updated: nextUpdated,
      sourceVersion: nextSourceVersion,
      version: nextVersion,
      versionKind: nextVersionKind,
      module: nextModule,
      description: nextDesc,
      hosts: nextHosts,
      metadataLoaded: true,
    };
    changed = true;
  }
  if (changed) type === "common" ? renderRules() : renderMitm();
  const pending = resources.map((resource, index) => ({ resource, index })).filter(({ resource }) => !resource.metadataLoaded);
  await mapWithConcurrency(pending, async ({ resource, index }) => {
    const metadata = await fetchRuleSetMetadata(resource.rawUrl, resource, force);
    if (current() !== resources) return;
    resources[index] = { ...resources[index], ...metadata, metadataLoaded: true };
    type === "common" ? renderRules() : renderMitm();
  }, 2);
}

async function fetchRuleSetMetadata(rawUrl, fallback, force) {
  try {
    const response = await fetch(`${rawUrl}${force ? `?t=${Date.now()}` : ""}`, {
      cache: force ? "no-store" : "force-cache",
      headers: { Range: `bytes=0-${METADATA_READ_BYTES - 1}` },
    });
    if (!response.ok) return fallback;
    return { ...fallback, ...readRuleSetMetadata(await response.text()) };
  } catch {
    return fallback;
  }
}

function readRuleSetMetadata(source) {
  const title = source.match(/^\s*name\s*=\s*(.+?)\s*$/im)?.[1] || source.match(/^\s*#\s*NAME\s*:\s*(.+?)\s*$/im)?.[1] || "";
  const icon = source.match(/^\s*icon-light\s*=\s*([A-Za-z0-9+/=]+)\s*$/im)?.[1] || "";
  return { ...(title ? { title } : {}), ...(icon ? { iconUrl: `data:image/png;base64,${icon}` } : {}) };
}

async function getRemoteCatalog(type, force = false) {
  if (force) catalogPromises.delete(type);
  if (!catalogPromises.has(type)) {
    catalogCheckedAt.set(type, Date.now());
    const url = `${CATALOG_URLS[type]}${force ? `?t=${Date.now()}` : ""}`;
    catalogPromises.set(
      type,
      fetchJson(url, { force, cache: "default" })
        .then((data) => (data?.resources && Object.keys(data.resources).length ? data : null))
        .catch(() => null)
    );
  }
  return catalogPromises.get(type);
}

function catalogHasChanges(type, catalog) {
  const resources = (type === "common" ? rules : mitmScripts).filter((resource) => !resource.synthetic);
  const entries = Object.entries(catalog.resources)
    .filter(([path]) => (type === "common" ? /^rules\/common\/[^/]+\.arrs$/i.test(path) : isVisibleMitmPath(path)));
  if (entries.length !== resources.length) return true;
  const current = new Map(resources.map((resource) => [resource.path, resource]));
  return entries.some(([path, metadata]) => {
    const resource = current.get(path);
    return (
      !resource ||
      resource.title !== (metadata.title || resource.name) ||
      resource.updated !== (metadata.updated || "") ||
      resource.iconUrl !== (metadata.icon ? `data:image/png;base64,${metadata.icon}` : "") ||
      (type === "mitm" &&
        ((resource.sourceVersion || "") !== (metadata.version || "") ||
          (resource.module || "") !== (metadata.module || "") ||
          (resource.description || "") !== (metadata.description || "") ||
          JSON.stringify(resource.hosts) !== JSON.stringify(metadata.hosts) ||
          (resource.path !== "mitm/StartupAds.amrs" && resource.version !== (metadata.moduleVersion || metadata.version || "")) ||
          (resource.reject?.rawUrl || "") !== (metadata.reject ? `${RAW_BASE}/${metadata.reject}` : "")))
    );
  });
}

function refreshActiveCatalog() {
  if (document.hidden) return;
  const type = readInitialTab() === "mitm" ? "mitm" : readInitialTab() === "library" && activeLibrary() === "common" ? "common" : "";
  if (!type || !(type === "common" ? rules : mitmScripts).length || Date.now() - (catalogCheckedAt.get(type) || 0) < CATALOG_REFRESH_MS) return;
  if (catalogRefreshes.has(type)) return catalogRefreshes.get(type);
  const refresh = (async () => {
    if (type === "mitm" && startupSelector) await startupSelector.refresh();
    const catalog = await getRemoteCatalog(type, true);
    if (!catalog || !catalogHasChanges(type, catalog)) return;
    if (type === "mitm") await loadMitm();
    else await loadRules();
  })().finally(() => catalogRefreshes.delete(type));
  catalogRefreshes.set(type, refresh);
  return refresh;
}

async function getLocalSnapshotMetadata(type) {
  if (!embeddedMetadataPromises.has(type)) {
    embeddedMetadataPromises.set(
      type,
      fetch(METADATA_URLS[type], { cache: "force-cache" })
        .then((response) => (response.ok ? response.json() : {}))
        .then((data) => data.resources || {})
        .catch(() => ({}))
    );
  }
  return embeddedMetadataPromises.get(type);
}

async function getEmbeddedResourceMetadata(type, force = false) {
  const catalog = await getRemoteCatalog(type, force);
  if (catalog) return catalog.resources;
  return getLocalSnapshotMetadata(type);
}

async function mapWithConcurrency(items, mapper, limit = 4) {
  let nextIndex = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        await mapper(items[index]);
      }
    })
  );
}

function resourceIcon(fallback, iconUrl = "") {
  const fallbackMarkup =
    fallback === "globe"
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.8 12h16.4M12 3.5c2.1 2.4 3.1 5.2 3.1 8.5s-1 6.1-3.1 8.5c-2.1-2.4-3.1-5.2-3.1-8.5s1-6.1 3.1-8.5Z"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 18.5 12 4l7 14.5-3.6-1.8H8.6L5 18.5Z"/><path d="M9.2 14.2h5.6"/></svg>`;
  if (!iconUrl) return `<span class="resource-icon fallback-icon ${fallback}" aria-hidden="true">${fallbackMarkup}</span>`;
  // data: Base64 图标直接标记 ready，跳过 opacity:0 -> load 闪烁
  const immediate = iconUrl.startsWith("data:");
  return `<span class="resource-icon app-icon"><img class="${immediate ? "ready" : ""}" src="${iconUrl}" alt="" width="44" height="44" decoding="async"><span class="fallback-icon ${fallback}" aria-hidden="true">${fallbackMarkup}</span></span>`;
}

function hydrateResourceIcon(container) {
  const image = container.querySelector(".app-icon img");
  if (!image) return;
  const reveal = () => image.classList.add("ready");
  image.addEventListener("load", reveal, { once: true });
  image.addEventListener("error", () => {
    image.hidden = true;
  });
  if (image.complete && image.naturalWidth > 0) reveal();
}

async function fetchJson(url, { force = false, cache = "no-cache" } = {}) {
  const response = await fetch(url, { cache: force ? "no-store" : cache, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function loadImportStats() {
  try {
    const data = await fetchJson("./api/import-stats");
    importCounts = data.counts || {};
    importCountsLoaded = true;
    refreshImportCountLabels();
  } catch {
    importCountsLoaded = false;
  }
}

function importCountText(path) {
  return importCountsLoaded ? `↓ ${formatRuleCount(importCounts[path] || 0)}` : "";
}

function refreshImportCountLabels() {
  for (const label of document.querySelectorAll("[data-import-path]")) {
    label.textContent = importCountText(label.dataset.importPath);
  }
}

function recordImport(paths) {
  if (!paths.length) return;
  const body = new Blob([JSON.stringify({ paths })], { type: "application/json" });
  if (navigator.sendBeacon?.("./api/import-stats", body)) return;
  void fetch("./api/import-stats", { method: "POST", body, keepalive: true }).catch(() => {});
}

// =========================================================================
// 核心导入合同函数（严格保持 tests/import-contracts.mjs 切片顺序与接口）
// =========================================================================
function publishedModuleURL(script) {
  return /^modules\/[A-Za-z0-9_-]+\.amod$/.test(script.module || "") ? `${RAW_BASE}/${script.module}` : "";
}

function openRuleSetImport(links, paths = []) {
  const validLinks = links.filter(Boolean);
  if (!validLinks.length) return;
  if (validLinks.length > 1) return openRoutingQueue(validLinks, paths);
  recordImport(paths);
  window.location.href = `anywhere://add-rule-set?link=${encodeURIComponent(validLinks[0])}`;
  showToast("正在打开 Anywhere 导入路由规则");
}

function openRoutingQueue(links, paths) {
  const key = JSON.stringify([links, paths]);
  let state = openRoutingQueue.state;
  if (!state || state.key !== key) {
    state?.dialog.remove();
    const dialog = document.createElement("dialog");
    dialog.className = "routing-import-queue";
    dialog.setAttribute("aria-labelledby", "routingQueueTitle");
    dialog.innerHTML = '<h2 id="routingQueueTitle">逐项导入路由</h2><p class="queue-note">Anywhere 每次接收一项，请完成后返回继续。</p><p data-progress role="status"></p><p data-filename></p><button class="button quiet" data-retry hidden>重试上一项</button><div class="queue-actions"><button class="button secondary" data-close>稍后继续</button><button class="button primary" data-next>导入此项</button></div>';
    document.body.append(dialog);
    state = { key, dialog, index: 0, last: -1 };
    openRoutingQueue.state = state;
    const progress = dialog.querySelector("[data-progress]");
    const filename = dialog.querySelector("[data-filename]");
    const next = dialog.querySelector("[data-next]");
    state.render = () => {
      const complete = state.index >= links.length;
      progress.textContent = complete ? `${links.length} 项均已交给 Anywhere，请在 App 内确认结果。` : `下一项 ${state.index + 1} / ${links.length}`;
      filename.textContent = complete ? "" : decodeURIComponent(new URL(links[state.index]).pathname.split("/").pop());
      next.textContent = complete ? "完成" : "导入此项";
      dialog.querySelector("[data-retry]").hidden = state.last < 0;
    };
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-retry]").onclick = () => openRuleSetImport([links[state.last]], paths[state.last] ? [paths[state.last]] : []);
    next.onclick = () => {
      if (state.index >= links.length) {
        dialog.close();
        dialog.remove();
        openRoutingQueue.state = null;
        return;
      }
      const index = state.index;
      openRuleSetImport([links[index]], paths[index] ? [paths[index]] : []);
      state.last = index;
      state.index++;
      state.render();
    };
    state.render();
  }
  if (!state.dialog.open) state.dialog.showModal();
}

async function openModuleImport(script, button) {
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = "正在打开";
  try {
    const moduleURL = publishedModuleURL(script);
    if (!moduleURL) throw Error("此脚本尚无正式模块，请稍后同步目录");
    const response = await fetch(moduleURL);
    if (!response.ok) {
      const value = await response.json().catch(() => ({}));
      throw Error(value.error || "模块生成失败");
    }
    recordImport([script.path]);
    window.location.href = `anywhere://add-module?link=${encodeURIComponent(moduleURL)}`;
    showToast("正在打开 Anywhere 导入模块");
  } catch (error) {
    showToast(error.message);
  } finally {
    button.disabled = false;
    button.textContent = "一键导入";
  }
}

function setBusy(busy) {
  els.parse.disabled = busy;
  els.file.disabled = busy;
  els.parse.textContent = busy ? "正在解析" : "开始解析";
}

function setLoading(button, loading, text) {
  if (!button) return;
  button.disabled = loading;
  const label = button.querySelector("span") || button;
  label.textContent = text;
}

function setStatus(text) {
  els.status.textContent = text;
}
function revokeUrls() {
  for (const url of objectUrls) URL.revokeObjectURL(url);
  objectUrls = [];
}
function emptyState(text, actionLabel, onAction) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.innerHTML = `<p>${escapeHtml(text)}</p>`;
  if (actionLabel && onAction) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn secondary btn-sm";
    btn.textContent = actionLabel;
    btn.addEventListener("click", onAction);
    empty.append(btn);
  }
  return empty;
}
function formatRuleCount(value) {
  return Number(value || 0).toLocaleString();
}
function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function copyWithFeedback(button, text, originalLabel) {
  await copyText(text, "已复制到剪贴板");
  const labelTarget = button.querySelector("span") || button;
  button.classList.add("is-copied");
  labelTarget.textContent = "已复制 ✓";
  clearTimeout(button._copyTimer);
  button._copyTimer = setTimeout(() => {
    button.classList.remove("is-copied");
    labelTarget.textContent = originalLabel;
  }, 1500);
}

async function copyText(text, toastMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(toastMessage);
  } catch {
    showToast("当前环境限制自动复制，请手动选择复制");
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2400);
}

function readStoredBk7Selection() {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(BK7_SELECTION_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function persistBk7Selection() {
  sessionStorage.setItem(BK7_SELECTION_KEY, JSON.stringify([...selectedBk7Urls]));
}

function initTheme() {
  const saved = localStorage.getItem("theme");
  const preferred = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(preferred);
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", next);
  applyTheme(next);
}

function applyTheme(theme) {
  const normalized = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = normalized;
  if (els.themeMeta) els.themeMeta.content = normalized === "dark" ? "#080b10" : "#edf0f5";
  els.themeToggle.setAttribute("aria-label", normalized === "dark" ? "切换浅色模式" : "切换深色模式");
  els.themeToggle.setAttribute("aria-pressed", String(normalized === "dark"));
}

function initPwa() {
  if ("serviceWorker" in navigator && ["https:", "http:"].includes(window.location.protocol)) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isIos && !standalone && !localStorage.getItem("anywhere-hub-install-hint-dismissed")) els.installHint.hidden = false;
}

function dismissInstallHint() {
  localStorage.setItem("anywhere-hub-install-hint-dismissed", "1");
  els.installHint.hidden = true;
}

initializeStartupSelector({
  onChange: () => {
    renderMitm();
  },
  onImport: () => recordImport(["mitm/StartupAds.amrs"]),
})
  .then((value) => {
    startupSelector = value;
    renderMitm();
  })
  .catch((error) => showToast("开屏选择加载失败：" + error.message));
