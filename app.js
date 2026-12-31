(() => {
  "use strict";

  const config = window.LEMON_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const state = { projects: [], activeProject: null, toastTimer: null };

  const icons = {
    terminal: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M5 7h30v26H5z" stroke="currentColor" stroke-width="1.6"/><path d="m10 14 6 5-6 5M19 25h10" stroke="currentColor" stroke-width="2"/><path d="M5 11h30" stroke="currentColor" stroke-width="1.6"/></svg>',
    cube: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="m20 4 14 8v16l-14 8-14-8V12l14-8Z" stroke="currentColor" stroke-width="1.6"/><path d="m6 12 14 8 14-8M20 20v16M13 8l14 8" stroke="currentColor" stroke-width="1.6"/><path d="m15 25 5 3 5-3" stroke="currentColor" stroke-width="1.6"/></svg>',
    play: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="15" stroke="currentColor" stroke-width="1.6"/><path d="m16 12 13 8-13 8V12Z" stroke="currentColor" stroke-width="1.8"/><path d="M4 20h4M32 20h4M20 4v4M20 32v4" stroke="currentColor" stroke-width="1.4"/></svg>',
    bolt: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M23 3 8 22h11l-2 15 15-20H21l2-14Z" stroke="currentColor" stroke-width="1.8"/><path d="M5 9h7M28 32h7M32 6l3-3M5 34l3-3" stroke="currentColor" stroke-width="1.4"/></svg>',
    layers: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="m20 4 16 8-16 8L4 12l16-8Z" stroke="currentColor" stroke-width="1.6"/><path d="m5 20 15 8 15-8M5 28 15 36l15-8" stroke="currentColor" stroke-width="1.6"/></svg>',
    send: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="m4 5 32 15L4 35l5-15L4 5Z" stroke="currentColor" stroke-width="1.6"/><path d="M9 20h27M22 10l-5 10 5 10" stroke="currentColor" stroke-width="1.6"/></svg>'
  };

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
  }

  function safeExternalUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  }

  function iconFor(project) {
    if (project.icon && icons[project.icon]) return project.icon;
    const text = `${project.name} ${project.language || ""} ${(project.topics || []).join(" ")}`.toLowerCase();
    if (/play|media|video|music|learn/.test(text)) return "play";
    if (/transfer|send|share|download/.test(text)) return "send";
    if (/cli|terminal|shell|code|javascript|typescript|python/.test(text)) return "terminal";
    if (/note|docs|layer|vue|react/.test(text)) return "layers";
    if (/launcher|fast|quick|calc|rust/.test(text)) return "bolt";
    return "cube";
  }

  function iconMarkup(project) { return icons[iconFor(project)]; }

  function formatNumber(value) {
    return new Intl.NumberFormat("zh-CN", { notation: value >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value || 0);
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "SOURCE";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`;
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("visible"), 3600);
  }

  async function githubFetch(url) {
    const response = await fetch(url, { headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } });
    if (!response.ok) throw new Error(`GitHub API ${response.status}`);
    return response.json();
  }

  async function fetchStaticData() {
    const response = await fetch("data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`data.json ${response.status}`);
    const rows = await response.json();
    return rows.map((row) => ({
      id: row.fullName,
      name: row.name,
      fullName: row.fullName,
      language: row.language,
      topics: row.topics,
      description: row.description,
      stars: row.stars,
      forks: row.forks,
      license: row.license,
      updatedAt: row.updatedAt,
      url: row.url,
      defaultBranch: row.defaultBranch,
      version: row.version,
      releaseUrl: row.releaseUrl,
      assets: row.assets || []
    }));
  }

  async function fetchRepositories(username) {
    const excluded = new Set((config.excludedRepos || []).map((name) => name.toLowerCase()));
    const repositories = [];
    for (let page = 1; page <= 10; page += 1) {
      const batch = await githubFetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&per_page=100&page=${page}`);
      repositories.push(...batch);
      if (batch.length < 100) break;
    }
    return repositories.filter((repo) => !repo.fork && !excluded.has(repo.name.toLowerCase()));
  }

  function projectFromRepository(repo) {
    const override = (config.projectOverrides || {})[repo.name] || {};
    const description = repo.description || "这个项目暂未填写简介，可进入详情查看 README 与仓库信息。";
    return {
      id: String(repo.id), name: repo.name,
      subtitle: override.subtitle || `${repo.language || "OPEN SOURCE"} / GITHUB PROJECT`,
      description: override.description || description,
      longDescription: override.longDescription || description,
      features: override.features || [],
      language: repo.language || "Open Source", topics: repo.topics || [], icon: override.icon || "",
      version: "MAIN", stars: repo.stargazers_count, forks: repo.forks_count,
      license: repo.license?.spdx_id || "详见仓库", updatedAt: repo.updated_at,
      url: repo.html_url, homepage: repo.homepage || "", releaseUrl: `${repo.html_url}/releases/latest`,
      fullName: repo.full_name, defaultBranch: repo.default_branch, release: null, assets: []
    };
  }

  async function hydrateRelease(project) {
    try {
      const release = await githubFetch(`https://api.github.com/repos/${project.fullName}/releases/latest`);
      project.release = release;
      project.version = release.tag_name || release.name || "LATEST";
      project.releaseUrl = release.html_url || project.releaseUrl;
      project.assets = (release.assets || []).map((asset) => ({ name: asset.name, size: asset.size, url: asset.browser_download_url }));
      if (!project.assets.length && release.tag_name) {
        project.assets = [{ name: `${project.name}-${release.tag_name}-source.zip`, size: 0, url: `https://github.com/${project.fullName}/archive/refs/tags/${encodeURIComponent(release.tag_name)}.zip` }];
      }
    } catch {
      project.version = "MAIN";
      project.assets = [];
    }
    return project;
  }

  async function hydrateReleases(projects) {
    const queue = [...projects];
    const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
      while (queue.length) {
        const project = queue.shift();
        await hydrateRelease(project);
        renderStats();
      }
    });
    await Promise.all(workers);
    renderProjects();
    renderDownloads();
  }

  function renderProjects() {
    const grid = $("#project-grid");
    if (!state.projects.length) {
      grid.innerHTML = '<div class="empty-state"><strong>暂未发现公开项目</strong>请检查 GitHub 账号下的仓库可见性，或将仓库设置为 Public。</div>';
    } else {
      grid.innerHTML = state.projects.map((project, index) => {
        const topics = (project.topics || []).slice(0, 3);
        const repoLink = safeExternalUrl(project.url);
        return `<article class="project-card">
          <div class="card-top"><div class="project-icon">${iconMarkup(project)}</div><span class="card-number">LMN—${String(index + 1).padStart(3, "0")}</span></div>
          <div class="card-title-row"><h3 title="${escapeHTML(project.name)}">${escapeHTML(project.name)}</h3><span class="version-badge">${escapeHTML(project.version)}</span></div>
          <p class="card-subtitle">${escapeHTML(project.subtitle)}</p>
          <p class="card-description">${escapeHTML(project.description)}</p>
          <div class="card-tags">${topics.length ? topics.map((topic) => `<span>#${escapeHTML(topic)}</span>`).join("") : "<span>#opensource</span>"}</div>
          <div class="card-footer"><span class="card-language"><i></i>${escapeHTML(project.language)}${repoLink ? ` / <a href="${escapeHTML(repoLink)}" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>` : ""}</span><button class="details-button" type="button" data-project-id="${escapeHTML(project.id)}" aria-label="查看 ${escapeHTML(project.name)} 详情">查看详情 <span>↗</span></button></div>
        </article>`;
      }).join("");
    }
    $("#project-index-count").textContent = `${String(state.projects.length).padStart(2, "0")} PROJECTS`;
  }

  function renderStats() {
    const releaseCount = state.projects.filter((project) => project.release).length;
    const assetCount = state.projects.reduce((sum, project) => sum + (project.assets?.length || 0), 0);
    $("#repo-count").textContent = String(state.projects.length).padStart(2, "0");
    $("#release-count").textContent = String(releaseCount).padStart(2, "0");
    $("#asset-count").textContent = String(assetCount).padStart(2, "0");
  }

  function proxyDownloadUrl(url) {
    const safe = safeExternalUrl(url);
    if (!safe) return "";
    const proxy = config.downloadProxy === undefined ? "https://gh-proxy.com/" : String(config.downloadProxy || "");
    return proxy ? `${proxy}${safe}` : safe;
  }

  function platformInfo(name = "") {
    const file = String(name).toLowerCase();
    if (file.endsWith(".apk")) return { label: "Android", kind: "android" };
    if (file.includes("apple-silicon") || file.includes("arm64") || file.includes("aarch64")) return { label: "macOS · Apple 芯片", kind: "macos" };
    if (file.includes("macos-intel") || file.includes("macos-x64") || file.includes("x86_64-apple")) return { label: "macOS · Intel", kind: "macos" };
    if (file.endsWith(".dmg") || file.includes("macos") || file.includes("darwin")) return { label: "macOS", kind: "macos" };
    if (file.endsWith(".exe") || file.endsWith(".msi") || file.includes("windows") || /(^|[-_.])win(32|64)?([-_.]|$)/.test(file)) return { label: "Windows", kind: "windows" };
    if (file.endsWith(".appimage") || file.endsWith(".deb") || file.endsWith(".rpm") || file.includes("linux")) return { label: "Linux", kind: "linux" };
    if (file.endsWith(".zip") || file.endsWith(".tar.gz") || file.endsWith(".tgz") || file.endsWith(".7z")) return { label: "压缩包 · 源码 / 通用", kind: "archive" };
    return { label: "其他文件", kind: "other" };
  }

  function renderDownloads() {
    const entries = state.projects.flatMap((project) => (project.assets || []).map((asset) => ({ project, asset })));
    const list = $("#download-list");
    if (!entries.length) {
      list.innerHTML = '<div class="empty-state"><strong>暂无 Release 安装包</strong>公开仓库发布 Release 后，最新版下载链接会自动出现在这里。</div>';
      return;
    }
    list.innerHTML = entries.map(({ project, asset }, index) => {
      const direct = safeExternalUrl(asset.url);
      const proxy = proxyDownloadUrl(asset.url);
      const platform = platformInfo(asset.name);
      return `<div class="download-row">
        <div class="download-project"><div class="project-icon">${iconMarkup(project)}</div><div><strong>${escapeHTML(project.name)}</strong><small>LMN / ${String(index + 1).padStart(3, "0")}</small></div></div>
        <div class="download-version">${escapeHTML(project.version)}</div>
        <div class="download-package"><span class="platform-chip" data-kind="${platform.kind}">${escapeHTML(platform.label)}</span><strong title="${escapeHTML(asset.name)}">${escapeHTML(asset.name)}</strong><small>${formatBytes(asset.size)} / LATEST RELEASE</small></div>
        <div class="download-actions">
          <a class="download-button proxy" href="${escapeHTML(proxy)}" target="_blank" rel="noopener noreferrer">代理下载 ↓</a>
          <a class="download-button direct" href="${escapeHTML(direct)}" target="_blank" rel="noopener noreferrer">GitHub 直连 ↗</a>
        </div>
      </div>`;
    }).join("");
  }

  function projectFacts(project) {
    const facts = [
      ["主要语言 / LANGUAGE", project.language || "—"],
      ["最近更新 / UPDATED", formatDate(project.updatedAt)],
      ["开源协议 / LICENSE", project.license || "详见仓库"],
      ["STARS / FORKS", `${formatNumber(project.stars)} / ${formatNumber(project.forks)}`]
    ];
    const platforms = [...new Set((project.assets || []).map((asset) => platformInfo(asset.name).label))];
    if (platforms.length) facts.unshift(["支持平台 / PLATFORMS", platforms.join(" · ")]);
    return facts;
  }

  async function loadReadme(project) {
    const target = $("#readme-content");
    target.innerHTML = '<span class="loading-line">正在从 GitHub 读取 README...</span>';
    const branch = String(project.defaultBranch || "main").split("/").map(encodeURIComponent).join("/");
    const readmeUrl = `https://raw.githubusercontent.com/${project.fullName}/${branch}/README.md`;
    try {
      const response = await fetch(readmeUrl);
      if (!response.ok) throw new Error("README unavailable");
      const text = (await response.text()).replace(/<!--[\s\S]*?-->/g, "").trim();
      if (state.activeProject?.id !== project.id) return;
      target.textContent = text ? text.slice(0, 16000) : "README 暂无内容。";
    } catch {
      if (state.activeProject?.id !== project.id) return;
      target.textContent = "该仓库暂未提供 README.md。你仍可通过下方「GitHub 仓库」按钮查看完整源码、提交记录与历史版本。";
    }
  }

  function openProject(projectId) {
    const project = state.projects.find((item) => item.id === String(projectId));
    if (!project) return;
    state.activeProject = project;
    const index = state.projects.indexOf(project);
    $("#dialog-index").textContent = `PROJECT / ${String(index + 1).padStart(3, "0")}`;
    $("#dialog-icon").innerHTML = iconMarkup(project);
    $("#dialog-title").textContent = project.name;
    $("#dialog-subtitle").textContent = project.subtitle;
    $("#dialog-version").textContent = project.version;
    $("#dialog-description").textContent = project.longDescription || project.description;
    $("#dialog-tags").innerHTML = (project.topics || []).slice(0, 4).map((topic) => `<span>#${escapeHTML(topic)}</span>`).join("");
    $("#dialog-features").innerHTML = (project.features || []).map((feature) => `<div>${escapeHTML(feature)}</div>`).join("");
    $("#dialog-meta").innerHTML = projectFacts(project).map(([label, value]) => `<div class="meta-item"><small>${escapeHTML(label)}</small><strong>${escapeHTML(value)}</strong></div>`).join("");
    $("#dialog-release").href = safeExternalUrl(project.releaseUrl) || safeExternalUrl(project.url) || "#";
    $("#dialog-repository").href = safeExternalUrl(project.url) || "#";
    $("#project-dialog").showModal();
    document.body.classList.add("modal-open");
    loadReadme(project);
  }

  function closeProject() {
    $("#project-dialog").close();
    document.body.classList.remove("modal-open");
    state.activeProject = null;
  }

  function bindDialog() {
    $("#dialog-close").addEventListener("click", closeProject);
    $("#project-dialog").addEventListener("click", (event) => {
      if (event.target === $("#project-dialog")) closeProject();
    });
    $("#project-dialog").addEventListener("close", () => {
      document.body.classList.remove("modal-open");
      state.activeProject = null;
    });
  }

  function bindGlobalActions() {
    $("#project-grid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-project-id]");
      if (button) openProject(button.dataset.projectId);
    });
    $("#current-year").textContent = new Date().getFullYear();
  }

  function bindCodeRain() {
    const canvas = $("#matrix-canvas");
    const context = canvas.getContext("2d");
    const interfaceLayer = $("#matrix-interface");
    const progress = $("#space-progress");
    const characters = "柠檬集团LEMON01アイウエオカキクケコサシスセソ{}[]<>/\\+-*=NEXTFUTURE";
    let presses = 0;
    let lastPress = 0;
    let progressTimer;
    let animationId;
    let lastFrame = 0;
    let drops = [];
    let fontSize = 18;
    let active = false;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      fontSize = window.innerWidth < 600 ? 15 : 18;
      drops = Array.from({ length: Math.ceil(window.innerWidth / fontSize) }, () => Math.random() * -60);
      context.fillStyle = "#010402";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }

    function draw(timestamp) {
      if (!active) return;
      animationId = requestAnimationFrame(draw);
      if (timestamp - lastFrame < 48) return;
      lastFrame = timestamp;
      context.fillStyle = "rgba(1, 4, 2, 0.12)";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
      context.font = `${fontSize}px "JetBrains Mono", monospace`;
      drops.forEach((drop, index) => {
        const char = characters[Math.floor(Math.random() * characters.length)];
        const x = index * fontSize;
        const y = drop * fontSize;
        context.fillStyle = Math.random() > .94 ? "#efffd1" : Math.random() > .86 ? "#5de4ff" : "#a8ef24";
        context.shadowColor = context.fillStyle;
        context.shadowBlur = Math.random() > .9 ? 9 : 0;
        context.fillText(char, x, y);
        context.shadowBlur = 0;
        if (y > window.innerHeight && Math.random() > .965) drops[index] = Math.random() * -15;
        else drops[index] += .8 + Math.random() * .35;
      });
    }

    function stop() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(animationId);
      canvas.classList.remove("active");
      interfaceLayer.classList.remove("active");
      interfaceLayer.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      window.removeEventListener("resize", resize);
      presses = 0;
      progress.classList.remove("visible");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }

    function start() {
      if (active) return;
      active = true;
      resize();
      canvas.classList.add("active");
      interfaceLayer.classList.add("active");
      interfaceLayer.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.addEventListener("resize", resize);
      animationId = requestAnimationFrame(draw);
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      $("#matrix-exit").focus();
    }

    document.addEventListener("keydown", (event) => {
      if (event.code === "Escape" && active) { stop(); return; }
      if (event.code !== "Space" || event.repeat || active || $("#project-dialog").open) return;
      if (event.target.closest("input, textarea, select, [contenteditable='true']")) return;
      const now = performance.now();
      presses = now - lastPress < 1100 ? presses + 1 : 1;
      lastPress = now;
      progress.querySelector("b").textContent = `${presses} / 5`;
      progress.classList.add("visible");
      clearTimeout(progressTimer);
      progressTimer = setTimeout(() => { progress.classList.remove("visible"); presses = 0; }, 1500);
      if (presses >= 5) {
        event.preventDefault();
        clearTimeout(progressTimer);
        start();
      }
    });
    $("#matrix-exit").addEventListener("click", stop);
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && active) stop();
    });
    $("#egg-hint").addEventListener("click", () => showToast("连续按下 5 次空格，唤醒全屏代码雨；按 ESC 退出。"));
  }

  function applyOverrides(projects) {
    return projects.map((project) => {
      const override = (config.projectOverrides || {})[project.name] || {};
      return {
        ...project,
        subtitle: override.subtitle || `${project.language || "OPEN SOURCE"} / GITHUB PROJECT`,
        description: override.description || project.description || "这个项目暂未填写简介，可进入详情查看 README 与仓库信息。",
        longDescription: override.longDescription || project.description || "这个项目暂未填写独立介绍，以下详细说明来自仓库 README。",
        features: override.features || [],
        icon: override.icon || ""
      };
    });
  }

  async function initialize() {
    bindGlobalActions();
    bindDialog();
    bindCodeRain();
    const username = String(config.githubUser || "").trim();
    const profileUrl = username ? `https://github.com/${encodeURIComponent(username)}` : "#";
    $("#github-nav-link").href = profileUrl;
    $("#project-grid").innerHTML = '<div class="empty-state"><strong>正在加载项目</strong>读取本地项目数据...</div>';
    try {
      const rows = await fetchStaticData();
      state.projects = applyOverrides(rows);
      renderProjects();
      renderStats();
      renderDownloads();
    } catch (error) {
      console.error("Project data load failed:", error);
      $("#project-grid").innerHTML = `<div class="empty-state"><strong>暂时无法读取项目数据</strong>可能是网络问题，请稍后刷新；也可直接前往 <a href="${profileUrl}" target="_blank" rel="noopener noreferrer">GitHub 主页</a> 查看全部项目。</div>`;
      $("#download-list").innerHTML = '<div class="empty-state"><strong>下载列表暂不可用</strong>请稍后刷新页面重试。</div>';
    }
  }

  initialize();
})();
