(function () {
  "use strict";

  var RECENTS_KEY = "ob-chat-recents";
  var DICTATION_UNAVAILABLE = "Dictation isn't available in this runtime. Voice readout still works.";

  var history = [];
  var busy = false;
  var agents = [];
  var allowedIds = [];
  var checkedIds = new Set();
  var folderCache = [];
  var chats = [];
  var activeChatId = null;
  var dictating = false;

  var $ = function (id) { return document.getElementById(id); };
  var input = $("input");
  var sendBtn = $("send");
  var statusEl = $("status");
  var messages = $("messages");
  var home = $("home");
  var main = $("main");
  var modelSel = $("model");
  var providerSel = $("provider");
  var modelLabel = $("model-label");
  var providerLabel = $("provider-label");
  var modeLabel = $("mode-label");
  var providerLogo = $("provider-logo");
  var modeLogo = $("mode-logo");
  var recentList = $("recent-list");
  var recentPinned = $("recent-pinned");
  var stage = $("stage");
  var composer = $("composer-box");
  var sidebar = $("sidebar");
  var btnOpenSb = $("btn-open-sb");
  var permPanel = $("perm-pop");
  var voiceBtn = $("btn-voice");
  var micBtn = $("btn-mic");
  var speakReplies = false;
  var recog = null;
  var permBtn = $("btn-perm");
  var permLabel = $("perm-label");

  function bridge() {
    return window.OpenbenttChatBridge || null;
  }

  function setStatus(text, isErr) {
    statusEl.textContent = text || "";
    statusEl.className = "status" + (isErr ? " err" : " muted");
  }

  function errText(err) {
    if (!err) return "Chat failed";
    if (err.message) return String(err.message);
    return String(err);
  }

  function truncate(s, n) {
    s = (s || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  function modelShort(value) {
    var s = String(value || "");
    var i = s.indexOf("/");
    return i >= 0 ? s.slice(i + 1) : s;
  }

  function logoFor(id) {
    return "chrome://zotero/skin/agents/" + id + ".svg";
  }

  function setSidebarOpen(open) {
    sidebar.classList.toggle("collapsed", !open);
    btnOpenSb.hidden = open;
    try {
      localStorage.setItem("ob-chat-sidebar", open ? "1" : "0");
    } catch (e) {}
  }

  function ensureChatting() {
    if (main.classList.contains("chatting")) return;
    main.classList.add("chatting");
    home.hidden = true;
    messages.hidden = false;
    if (composer.parentNode !== stage) stage.appendChild(composer);
  }

  function showHomeShell() {
    messages.innerHTML = "";
    messages.hidden = true;
    home.hidden = false;
    main.classList.remove("chatting");
    if (composer.parentNode !== home) {
      var sug = home.querySelector(".suggestions");
      home.insertBefore(composer, sug);
    }
  }

  function resetToHome() {
    history = [];
    activeChatId = null;
    input.value = "";
    setStatus("");
    showHomeShell();
    clearChatPermissions();
    renderRecents();
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function inlineMd(escaped) {
    return escaped
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  }

  /** Lightweight markdown → safe HTML for assistant bubbles. */
  function renderMarkdown(src) {
    var text = String(src || "").replace(/\r\n/g, "\n");
    var lines = text.split("\n");
    var html = [];
    var inCode = false;
    var codeBuf = [];
    var listType = null;
    var para = [];

    function flushPara() {
      if (!para.length) return;
      html.push("<p>" + inlineMd(escapeHtml(para.join("\n"))) + "</p>");
      para = [];
    }
    function flushList() {
      if (!listType) return;
      html.push(listType === "ol" ? "</ol>" : "</ul>");
      listType = null;
    }
    function flushCode() {
      html.push("<pre><code>" + escapeHtml(codeBuf.join("\n")) + "</code></pre>");
      codeBuf = [];
      inCode = false;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var fence = line.match(/^```/);
      if (fence) {
        flushPara();
        flushList();
        if (inCode) flushCode();
        else {
          inCode = true;
          codeBuf = [];
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }
      if (/^\s*$/.test(line)) {
        flushPara();
        flushList();
        continue;
      }
      var heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        flushPara();
        flushList();
        var level = heading[1].length;
        html.push("<h" + level + ">" + inlineMd(escapeHtml(heading[2])) + "</h" + level + ">");
        continue;
      }
      var quote = line.match(/^>\s?(.*)$/);
      if (quote) {
        flushPara();
        flushList();
        html.push("<blockquote><p>" + inlineMd(escapeHtml(quote[1])) + "</p></blockquote>");
        continue;
      }
      var ul = line.match(/^\s*[-*]\s+(.+)$/);
      if (ul) {
        flushPara();
        if (listType !== "ul") {
          flushList();
          listType = "ul";
          html.push("<ul>");
        }
        html.push("<li>" + inlineMd(escapeHtml(ul[1])) + "</li>");
        continue;
      }
      var ol = line.match(/^\s*\d+\.\s+(.+)$/);
      if (ol) {
        flushPara();
        if (listType !== "ol") {
          flushList();
          listType = "ol";
          html.push("<ol>");
        }
        html.push("<li>" + inlineMd(escapeHtml(ol[1])) + "</li>");
        continue;
      }
      flushList();
      para.push(line);
    }
    if (inCode) flushCode();
    flushPara();
    flushList();
    return html.join("") || "<p></p>";
  }

  function scrollMessages() {
    messages.scrollTop = messages.scrollHeight;
  }

  function thinkingMarkup() {
    return (
      '<span class="ob-thinking" role="status" aria-live="polite" aria-label="Generating response">' +
      '<span class="ob-thinking-dots" aria-hidden="true"><span></span><span></span><span></span></span>' +
      '<span class="ob-shimmer" data-text="Thinking">Thinking</span>' +
      "</span>"
    );
  }

  function setBubbleThinking(bubble, on) {
    if (!bubble) return;
    if (on) {
      bubble.classList.add("is-thinking", "is-streaming");
      bubble.classList.remove("is-plain", "is-error", "msg-md");
      bubble.innerHTML = thinkingMarkup();
    } else {
      bubble.classList.remove("is-thinking");
    }
  }

  function setBubbleStreaming(bubble, text, done) {
    if (!bubble) return;
    bubble.classList.remove("is-thinking");
    bubble.classList.add("msg-md", "is-streaming");
    bubble.classList.remove("is-plain");
    var body = renderMarkdown(text);
    if (!done) body += '<span class="ob-stream-cursor" aria-hidden="true"></span>';
    bubble.innerHTML = body;
    if (done) bubble.classList.remove("is-streaming");
    scrollMessages();
  }

  function setBubbleError(bubble, text) {
    if (!bubble) return;
    bubble.classList.remove("is-thinking", "is-streaming", "msg-md");
    bubble.classList.add("is-error", "is-plain");
    bubble.textContent = text;
    scrollMessages();
  }

  function revealText(bubble, fullText) {
    return new Promise(function (resolve) {
      var text = String(fullText || "");
      if (!text) {
        setBubbleStreaming(bubble, "(empty)", true);
        resolve();
        return;
      }
      // Short replies: soft fade-in without chunking delay.
      if (text.length < 80) {
        setBubbleStreaming(bubble, text, true);
        resolve();
        return;
      }
      var i = 0;
      var len = text.length;
      var step = Math.max(12, Math.min(48, Math.floor(len / 40)));
      function tick() {
        i = Math.min(len, i + step);
        // Prefer breaking on whitespace so words don't pop mid-glyph.
        if (i < len) {
          var slice = text.slice(0, i);
          var sp = slice.lastIndexOf(" ");
          if (sp > i - step) i = sp + 1;
        }
        setBubbleStreaming(bubble, text.slice(0, i), i >= len);
        if (i >= len) {
          resolve();
          return;
        }
        setTimeout(tick, 16);
      }
      tick();
    });
  }

  function addActivity(agentName) {
    var wrap = document.createElement("div");
    wrap.className = "ob-activity";
    wrap.setAttribute("aria-live", "polite");
    wrap.innerHTML =
      '<div class="ob-activity-head">' +
      "<span>◇ Agent activity</span>" +
      '<span class="muted">' +
      escapeHtml(agentName || "local") +
      "</span>" +
      "</div>" +
      '<div class="ob-activity-body"><span class="live-line">Waiting for reply…</span></div>';
    messages.appendChild(wrap);
    scrollMessages();
    return wrap;
  }

  function addBubble(role, text, opts) {
    ensureChatting();
    opts = opts || {};
    var wrap = document.createElement("div");
    wrap.className = "msg " + role;
    var roleEl = document.createElement("div");
    roleEl.className = "msg-role";
    roleEl.textContent = role === "user" ? "You" : "Assistant";
    var bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    if (role === "assistant" && opts.thinking) {
      setBubbleThinking(bubble, true);
    } else if (role === "assistant" && text) {
      bubble.classList.add("msg-md");
      bubble.innerHTML = renderMarkdown(text);
    } else {
      if (role === "assistant") bubble.classList.add("is-plain");
      bubble.textContent = text || "";
    }
    wrap.appendChild(roleEl);
    wrap.appendChild(bubble);
    messages.appendChild(wrap);
    scrollMessages();
    return bubble;
  }

  function loadChats() {
    chats = [];
    try {
      var raw = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
      if (!Array.isArray(raw)) return;
      raw.forEach(function (c) {
        if (!c || !c.id || !c.title) return;
        if (c.id === "recent-new") return;
        chats.push({
          id: String(c.id).slice(0, 40),
          title: String(c.title).slice(0, 80),
          pinned: !!c.pinned,
          lastUser: String(c.lastUser || "").slice(0, 2000),
        });
      });
      if (chats.length > 40) chats = chats.slice(0, 40);
    } catch (e) {
      chats = [];
    }
  }

  function saveChats() {
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(chats.slice(0, 40).map(function (c) {
        return { id: c.id, title: c.title, pinned: !!c.pinned, lastUser: c.lastUser || "" };
      })));
    } catch (e) {}
  }

  function strokeIcon(d, size) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", String(size || 14));
    svg.setAttribute("height", String(size || 14));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
    return svg;
  }

  function recentRow(c) {
    var row = document.createElement("div");
    row.className = "sb-recent-item" + (c.pinned ? " pinned" : "") + (c.id === activeChatId ? " active" : "");
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    row.dataset.id = c.id;

    var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("width", "16");
    icon.setAttribute("height", "16");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "currentColor");
    var ip = document.createElementNS("http://www.w3.org/2000/svg", "path");
    ip.setAttribute("d", "M4 5a3 3 0 013-3h10a3 3 0 013 3v8a3 3 0 01-3 3H10l-4 4v-4H7a3 3 0 01-3-3V5z");
    icon.appendChild(ip);

    var title = document.createElement("span");
    title.className = "sb-recent-title";
    title.textContent = truncate(c.title, 28);

    var pinMark = document.createElement("span");
    pinMark.className = "sb-pin-mark";
    pinMark.title = "Pinned";
    pinMark.appendChild(strokeIcon("M9 4h6v7l2 8H7l2-8z", 12));

    var actions = document.createElement("span");
    actions.className = "sb-recent-actions";
    var pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = "sb-mini";
    pinBtn.dataset.act = "pin";
    pinBtn.title = c.pinned ? "Unpin" : "Pin";
    pinBtn.setAttribute("aria-label", pinBtn.title);
    pinBtn.appendChild(strokeIcon("M9 4h6v7l2 8H7l2-8z", 14));
    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "sb-mini danger";
    delBtn.dataset.act = "del";
    delBtn.title = "Delete chat";
    delBtn.setAttribute("aria-label", "Delete chat");
    delBtn.appendChild(strokeIcon("M6 6l12 12M18 6L6 18", 14));
    actions.appendChild(pinBtn);
    actions.appendChild(delBtn);

    row.appendChild(icon);
    row.appendChild(title);
    row.appendChild(pinMark);
    row.appendChild(actions);
    return row;
  }

  function renderRecents() {
    if (!recentPinned || !recentList) return;
    recentPinned.innerHTML = "";
    recentList.innerHTML = "";
    chats.forEach(function (c) {
      (c.pinned ? recentPinned : recentList).appendChild(recentRow(c));
    });
    var fresh = $("recent-new");
    if (fresh) fresh.classList.toggle("active", !activeChatId);
  }

  function pushRecent(title) {
    var chat = {
      id: "ob" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      title: truncate(title, 48),
      pinned: false,
      lastUser: title,
    };
    chats.unshift(chat);
    if (chats.length > 40) chats = chats.slice(0, 40);
    activeChatId = chat.id;
    saveChats();
    renderRecents();
  }

  function rememberLastUser(text) {
    var c = chats.find(function (x) { return x.id === activeChatId; });
    if (!c) {
      pushRecent(text);
      return;
    }
    c.lastUser = text;
    saveChats();
  }

  function selectChat(id) {
    if (busy) return;
    var c = chats.find(function (x) { return x.id === id; });
    if (!c || c.id === activeChatId) return;
    activeChatId = c.id;
    history = [];
    input.value = "";
    setStatus("");
    clearChatPermissions();
    if (c.lastUser) {
      showHomeShell();
      history.push({ role: "user", content: c.lastUser });
      addBubble("user", c.lastUser);
    } else {
      showHomeShell();
    }
    renderRecents();
  }

  function togglePin(id) {
    var idx = chats.findIndex(function (c) { return c.id === id; });
    if (idx < 0) return;
    var c = chats[idx];
    c.pinned = !c.pinned;
    chats.splice(idx, 1);
    chats.unshift(c);
    saveChats();
    renderRecents();
  }

  function deleteChat(id) {
    if (id === "recent-new") return;
    if (busy && id === activeChatId) return;
    var was = id === activeChatId;
    chats = chats.filter(function (c) { return c.id !== id; });
    saveChats();
    if (was) resetToHome();
    else renderRecents();
  }

  function onRecentClick(e) {
    var act = e.target.closest("[data-act]");
    var row = e.target.closest(".sb-recent-item");
    if (!row || !row.dataset.id || row.id === "recent-new") return;
    if (act) {
      e.preventDefault();
      if (act.getAttribute("data-act") === "pin") togglePin(row.dataset.id);
      else deleteChat(row.dataset.id);
      return;
    }
    selectChat(row.dataset.id);
  }

  function onRecentKey(e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("[data-act]")) return;
    var row = e.target.closest(".sb-recent-item");
    if (!row || !row.dataset.id || row.id === "recent-new") return;
    e.preventDefault();
    selectChat(row.dataset.id);
  }

  function availableAgents() {
    return agents.filter(function (a) { return a.available; });
  }

  function currentAgent() {
    return agents.find(function (a) { return a.id === providerSel.value; }) || null;
  }

  function syncChips() {
    var a = currentAgent();
    var id = a ? a.id : providerSel.value;
    var name = a ? a.name : id;
    providerLabel.textContent = name;
    providerLogo.src = logoFor(id);
    modeLogo.src = logoFor(id);
    modeLabel.textContent = name + " · chat";

    var prevModel = modelSel.value;
    modelSel.innerHTML = "";
    if (a && a.models && a.models.length) {
      a.models.forEach(function (m) {
        var o = document.createElement("option");
        o.value = m;
        o.textContent = m;
        modelSel.appendChild(o);
      });
      if (prevModel && [].some.call(modelSel.options, function (o) { return o.value === prevModel; })) {
        modelSel.value = prevModel;
      }
      modelLabel.textContent = truncate(modelShort(modelSel.value), 22);
      $("model-chip").title = modelSel.value;
    } else if (a && a.id === "opencode" && a.available) {
      var none = document.createElement("option");
      none.value = "";
      none.textContent = "no model";
      modelSel.appendChild(none);
      modelLabel.textContent = "no model";
      $("model-chip").title = "OpenCode has no selectable model";
    } else if (a && a.available) {
      var o = document.createElement("option");
      o.value = "default";
      o.textContent = "default";
      modelSel.appendChild(o);
      modelLabel.textContent = "local";
      $("model-chip").title = "Agent default";
    } else {
      var miss = document.createElement("option");
      miss.value = "";
      miss.textContent = "not installed";
      modelSel.appendChild(miss);
      modelLabel.textContent = "missing";
      $("model-chip").title = "Agent is not installed";
    }
  }

  function rebuildProviderSelect() {
    providerSel.innerHTML = "";
    var avail = availableAgents();
    var source = avail.length ? avail : agents;
    source.forEach(function (a) {
      var o = document.createElement("option");
      o.value = a.id;
      o.textContent = a.name + (a.available ? "" : " (missing)");
      providerSel.appendChild(o);
    });
    if (avail.length) {
      providerSel.value = avail[0].id;
    }
    syncChips();
  }

  async function refreshAgents() {
    var b = bridge();
    if (!b || !b.detectAgents) {
      setStatus("Agent bridge not ready yet…", true);
      return;
    }
    setStatus("Detecting local agents…");
    try {
      agents = await b.detectAgents();
      rebuildProviderSelect();
      var names = availableAgents().map(function (a) { return a.name; });
      setStatus(
        names.length
          ? "Local agents: " + names.join(", ")
          : "No local agents found. Install OpenCode, Claude Code, Codex, or Ollama.",
        !names.length
      );
    } catch (e) {
      setStatus("Agent detect failed: " + errText(e), true);
    }
  }

  function applyProjectName(name) {
    name = (name || "My research").trim() || "My research";
    var initial = name.charAt(0).toUpperCase() || "M";
    var pn = $("perm-project-name");
    if (pn) pn.textContent = name;
    document.querySelectorAll(".sb-project-title").forEach(function (el) {
      el.textContent = name;
    });
    document.querySelectorAll(".sb-project-mark").forEach(function (el) {
      el.textContent = initial;
    });
  }

  function renderFolders() {
    var list = $("folder-list");
    if (!list) return;
    list.innerHTML = "";
    var rows = folderCache.filter(function (f) {
      return f && String(f.id || "").indexOf("c:") === 0;
    });
    if (!rows.length) {
      var empty = document.createElement("div");
      empty.className = "perm-empty";
      empty.textContent = "No folders in this project.";
      list.appendChild(empty);
      return;
    }
    rows.forEach(function (f) {
      var id = String(f.id);
      var label = document.createElement("label");
      label.className = "folder-row";
      var depth = Math.max(0, Number(f.depth) || 0);
      label.style.paddingLeft = (8 + depth * 14) + "px";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checkedIds.has(id);
      cb.addEventListener("change", function () {
        if (cb.checked) checkedIds.add(id);
        else checkedIds.delete(id);
        syncPermUI();
      });
      var name = document.createElement("span");
      name.className = "folder-name";
      name.textContent = f.name || "Untitled";
      var count = document.createElement("span");
      count.className = "folder-count";
      count.textContent = String(Number(f.count) || 0);
      label.appendChild(cb);
      label.appendChild(name);
      label.appendChild(count);
      list.appendChild(label);
    });
  }

  function syncPermUI() {
    var granted = allowedIds.length > 0;
    permBtn.classList.toggle("locked", !granted);
    permBtn.classList.toggle("open", granted);
    permLabel.textContent = granted ? "Allowed · " + allowedIds.length : "Permissions";
    $("btn-perm-revoke").disabled = !granted;
    $("btn-perm-allow").disabled = checkedIds.size === 0;
    var g = $("perm-granted");
    g.hidden = !granted;
    g.textContent = granted
      ? "Allowed " + allowedIds.length + " folder" + (allowedIds.length === 1 ? "" : "s") + " for this chat. Titles only."
      : "";
  }

  function clearChatPermissions() {
    allowedIds = [];
    checkedIds = new Set();
    renderFolders();
    syncPermUI();
  }

  function loadFolders() {
    var b = bridge();
    var data = { project: "My research", folders: [] };
    try {
      if (b && b.listFolders) data = b.listFolders() || data;
    } catch (e) {}
    applyProjectName(data.project);
    folderCache = Array.isArray(data.folders) ? data.folders : [];
    renderFolders();
    syncPermUI();
  }

  function openPermissions() {
    checkedIds = new Set(allowedIds);
    permPanel.hidden = false;
    loadFolders();
  }

  async function send() {
    var text = (input.value || "").trim();
    if (!text || busy) return;

    if (!agents.length) await refreshAgents();
    var agent = currentAgent();
    if (!agent || !agent.available) {
      setStatus("Pick an installed local agent (cycle the chip).", true);
      return;
    }

    var b = bridge();
    if (!b || !b.askAgent) {
      setStatus("Chat host bridge missing.", true);
      return;
    }

    if (!activeChatId) pushRecent(text);
    else rememberLastUser(text);
    input.value = "";
    history.push({ role: "user", content: text });
    addBubble("user", text);
    var assistantBubble = addBubble("assistant", "", { thinking: true });
    var activity = addActivity(agent.name);
    busy = true;
    sendBtn.disabled = true;
    setStatus("Talking to " + agent.name + "…");

    var ids = allowedIds.filter(function (id) { return String(id).indexOf("c:") === 0; });
    try {
      var result = await b.askAgent(agent.id, text, ids, modelSel.value || "");
      if (activity && activity.parentNode) activity.parentNode.removeChild(activity);
      assistantBubble.classList.remove("is-error");
      await revealText(assistantBubble, result.text || "(empty)");
      history.push({ role: "assistant", content: result.text || "" });
      if (speakReplies) speak(result.text || "");
      setStatus(
        "via " +
          (result.agent || agent.name) +
          (result.model ? " · " + result.model : "") +
          (ids.length ? " · " + ids.length + " allowed folder(s)" : " · no library shared")
      );
    } catch (err) {
      if (activity && activity.parentNode) activity.parentNode.removeChild(activity);
      var msg = errText(err);
      if (msg.length > 4000) msg = msg.slice(0, 4000) + "…";
      setBubbleError(assistantBubble, msg);
      setStatus(msg, true);
    }
    busy = false;
    sendBtn.disabled = false;
  }

  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });

  $("btn-new-chat").addEventListener("click", resetToHome);
  $("recent-new").addEventListener("click", resetToHome);

  var recentRoot = document.querySelector(".sb-recent");
  if (recentRoot) {
    recentRoot.addEventListener("click", onRecentClick);
    recentRoot.addEventListener("keydown", onRecentKey);
  }

  $("btn-toggle-sb").addEventListener("click", function () {
    setSidebarOpen(false);
  });
  btnOpenSb.addEventListener("click", function () {
    setSidebarOpen(true);
  });

  permBtn.addEventListener("click", function () {
    if (permPanel.hidden) openPermissions();
    else permPanel.hidden = true;
  });
  $("btn-perm-allow").addEventListener("click", function () {
    allowedIds = Array.from(checkedIds).filter(function (id) {
      return String(id).indexOf("c:") === 0;
    });
    syncPermUI();
    setStatus(
      "Allowed " +
        allowedIds.length +
        " folder" +
        (allowedIds.length === 1 ? "" : "s") +
        " for this chat. Titles only.",
      false
    );
  });
  $("btn-perm-revoke").addEventListener("click", function () {
    clearChatPermissions();
    setStatus("Library access revoked for this chat.", false);
  });

  $("btn-attach").addEventListener("click", function () {
    openPermissions();
    setStatus("Choose folders, then allow them for this chat.", false);
  });

  var chipMenu = $("chip-menu");
  var chipMenuAnchor = null;

  function closeChipMenu() {
    if (!chipMenu) return;
    chipMenu.hidden = true;
    chipMenu.innerHTML = "";
    if (chipMenuAnchor) chipMenuAnchor.setAttribute("aria-expanded", "false");
    chipMenuAnchor = null;
  }

  function openChipMenu(anchor, items, current, onPick) {
    if (!chipMenu || !anchor) return;
    if (chipMenuAnchor === anchor && !chipMenu.hidden) {
      closeChipMenu();
      return;
    }
    closeChipMenu();
    chipMenuAnchor = anchor;
    anchor.setAttribute("aria-expanded", "true");
    if (!items.length) {
      var empty = document.createElement("div");
      empty.className = "chip-menu-empty";
      empty.textContent = "Nothing to choose yet";
      chipMenu.appendChild(empty);
    }
    items.forEach(function (item) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitemradio");
      b.textContent = item.label;
      b.title = item.title || item.label;
      if (item.value === current) b.className = "is-current";
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        onPick(item.value);
        closeChipMenu();
      });
      chipMenu.appendChild(b);
    });
    chipMenu.hidden = false;
    var rect = anchor.getBoundingClientRect();
    var left = Math.max(8, rect.left);
    var top = rect.bottom + 6;
    chipMenu.style.left = left + "px";
    chipMenu.style.top = top + "px";
    var menuH = chipMenu.offsetHeight;
    var menuW = chipMenu.offsetWidth;
    if (top + menuH > window.innerHeight - 8) {
      chipMenu.style.top = Math.max(8, rect.top - menuH - 6) + "px";
    }
    if (left + menuW > window.innerWidth - 8) {
      chipMenu.style.left = Math.max(8, window.innerWidth - menuW - 8) + "px";
    }
  }

  document.addEventListener("click", function (e) {
    if (!chipMenu || chipMenu.hidden) return;
    if (e.target.closest && (e.target.closest("#chip-menu") || e.target.closest("#provider-chip") || e.target.closest("#model-chip"))) return;
    closeChipMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeChipMenu();
  });

  $("provider-chip").addEventListener("click", function (e) {
    e.stopPropagation();
    var avail = availableAgents();
    var list = avail.length ? avail : agents;
    if (!list.length) {
      list = [].map.call(providerSel.options, function (o) {
        return { id: o.value, name: o.textContent, available: true };
      });
    }
    openChipMenu(
      $("provider-chip"),
      list.map(function (a) {
        return {
          value: a.id,
          label: a.name + (a.available ? "" : " (missing)"),
          title: a.name,
        };
      }),
      providerSel.value,
      function (id) {
        providerSel.value = id;
        syncChips();
      }
    );
  });

  $("model-chip").addEventListener("click", function (e) {
    e.stopPropagation();
    var items = [].map.call(modelSel.options, function (o) {
      var shortName = modelShort(o.value || o.textContent);
      return {
        value: o.value,
        label: shortName || o.textContent || "model",
        title: o.value || o.textContent,
      };
    });
    openChipMenu($("model-chip"), items, modelSel.value, function (value) {
      modelSel.value = value;
      modelLabel.textContent = truncate(modelShort(value || "model"), 22);
      $("model-chip").title = value || "";
    });
  });

  document.querySelectorAll(".sug").forEach(function (btn) {
    btn.addEventListener("click", function () {
      input.value = btn.getAttribute("data-prompt") || "";
      input.focus();
    });
  });

  document.querySelectorAll(".sb-nav-item:not(.is-soon)").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".sb-nav-item").forEach(function (b) {
        b.classList.remove("active");
      });
      btn.classList.add("active");
    });
  });

  function speechCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function speak(text) {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(text).slice(0, 1200));
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }

  function sayDictation(msg) {
    if (!msg) msg = DICTATION_UNAVAILABLE;
    if (msg.indexOf("Voice readout") === -1) msg += " Voice readout still works.";
    if (msg.length > 240) msg = msg.slice(0, 239) + "…";
    micBtn.title = msg;
    micBtn.setAttribute("aria-label", msg);
    setStatus(msg, true);
    input.placeholder = msg;
    setTimeout(function () {
      if (input.placeholder === msg) input.placeholder = "Ask anything...";
    }, 7000);
  }

  function dictationReady() {
    var b = bridge();
    try {
      return !!(b && b.findDictation && b.findDictation());
    } catch (e) {
      return false;
    }
  }

  function applyMicHint() {
    if (speechCtor()) return;
    if (!dictationReady()) {
      micBtn.title = DICTATION_UNAVAILABLE;
      micBtn.setAttribute("aria-label", DICTATION_UNAVAILABLE);
    }
  }

  function stopMic() {
    try { if (recog) recog.stop(); } catch (e) {}
    recog = null;
    micBtn.classList.remove("live");
  }

  async function startLocalDictation() {
    if (dictating) return;
    var b = bridge();
    if (!b || !b.dictateOnce) {
      sayDictation();
      return;
    }
    dictating = true;
    micBtn.classList.add("live");
    setStatus("Listening locally…");
    try {
      var text = String((await b.dictateOnce()) || "").trim();
      if (text) {
        input.value = text;
        input.dispatchEvent(new Event("input"));
        setStatus("Dictation added to the composer.", false);
      } else {
        sayDictation("No speech heard.");
      }
    } catch (e) {
      sayDictation(errText(e));
    }
    dictating = false;
    micBtn.classList.remove("live");
  }

  function toggleMic() {
    var Ctor = speechCtor();
    if (Ctor) {
      if (recog) {
        stopMic();
        setStatus("");
        return;
      }
      var r = new Ctor();
      r.lang = navigator.language || "en-US";
      r.interimResults = true;
      r.continuous = false;
      r.onresult = function (e) {
        var t = "";
        for (var i = 0; i < e.results.length; i++) {
          t += e.results[i][0].transcript;
        }
        input.value = t.trim();
      };
      r.onerror = function () {
        stopMic();
        setStatus("Microphone blocked or unavailable.", true);
      };
      r.onend = function () {
        recog = null;
        micBtn.classList.remove("live");
      };
      recog = r;
      micBtn.classList.add("live");
      setStatus("Listening…");
      try { r.start(); } catch (e) {
        stopMic();
        setStatus("Could not start the microphone.", true);
      }
      return;
    }
    if (!dictationReady()) {
      sayDictation();
      return;
    }
    startLocalDictation();
  }

  micBtn.addEventListener("click", toggleMic);
  voiceBtn.addEventListener("click", function () {
    speakReplies = !speakReplies;
    voiceBtn.classList.toggle("on", speakReplies);
    if (!speakReplies && window.speechSynthesis) window.speechSynthesis.cancel();
    setStatus(speakReplies ? "Voice on — replies are read aloud." : "Voice off.", false);
  });

  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 200) + "px";
  });

  try {
    if (localStorage.getItem("ob-chat-sidebar") === "0") setSidebarOpen(false);
    else setSidebarOpen(true);
  } catch (e) {
    setSidebarOpen(true);
  }

  var booted = false;
  function boot() {
    if (booted || !bridge()) return;
    booted = true;
    loadChats();
    renderRecents();
    refreshAgents();
    loadFolders();
    applyMicHint();
    input.focus();
  }

  window.addEventListener("openbentt-bridge-ready", boot);
  var tries = 0;
  var waitBridge = setInterval(function () {
    tries++;
    if (bridge()) {
      clearInterval(waitBridge);
      boot();
    } else if (tries > 200) {
      clearInterval(waitBridge);
      setStatus("Chat host is still starting. Close this tab and open Chat again.", true);
    }
  }, 150);
  boot();
})();
