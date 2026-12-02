/**
 * Openbentt Chat — Gecko host: tab mount, agent detect/run, permissioned library peek.
 *
 * Security: library metadata/files are NEVER sent unless the user explicitly
 * allows specific selected item ids for the current chat.
 */
var OpenbenttChat = {
	TAB_TYPE: "openbentt-chat",
	_tabID: null,
	OLLAMA: "http://127.0.0.1:11434",

	AGENT_DEFS: [
		{
			id: "opencode",
			name: "OpenCode",
			bins: ["opencode"],
			extra: (h) => [
				h + "/.opencode/bin/opencode",
				h + "/.local/bin/opencode",
				"/usr/local/bin/opencode",
			],
		},
		{
			id: "claude",
			name: "Claude Code",
			bins: ["claude"],
			extra: (h) => [
				h + "/.local/bin/claude",
				h + "/.claude/bin/claude",
				h + "/.local/share/mise/command-wrappers/bin/claude",
				"/usr/local/bin/claude",
			],
		},
		{
			id: "codex",
			name: "Codex",
			bins: ["codex"],
			extra: (h) => [
				h + "/.local/bin/codex",
				h + "/.codex/bin/codex",
				h + "/.local/share/mise/installs/codex/latest/bin/codex",
				h + "/.local/share/mise/command-wrappers/bin/codex",
				"/usr/local/bin/codex",
			],
		},
		{
			id: "cursor-agent",
			name: "Cursor Agent",
			bins: ["cursor-agent"],
			extra: (h) => [
				h + "/.local/bin/cursor-agent",
				h + "/.local/share/mise/installs/cursor-agent/latest/bin/cursor-agent",
				h + "/.cursor/bin/cursor-agent",
			],
		},
		{
			id: "gemini",
			name: "Gemini CLI",
			bins: ["gemini"],
			extra: (h) => [h + "/.local/bin/gemini", "/usr/local/bin/gemini"],
		},
		{
			id: "aider",
			name: "Aider",
			bins: ["aider"],
			extra: (h) => [h + "/.local/bin/aider", "/usr/local/bin/aider"],
		},
		{ id: "ollama", name: "Ollama", bins: ["ollama"], extra: (h) => ["/usr/bin/ollama", h + "/.local/bin/ollama"] },
	],

	_home() {
		try {
			return Cc["@mozilla.org/file/directory_service;1"]
				.getService(Ci.nsIProperties)
				.get("Home", Ci.nsIFile).path;
		} catch (e) {
			return "";
		}
	},

	_pathDirs() {
		const dirs = [];
		try {
			const env = Cc["@mozilla.org/process/environment;1"].getService(
				Ci.nsIEnvironment
			);
			const path = env.exists("PATH") ? env.get("PATH") : "";
			path.split(":").forEach((d) => {
				if (d) dirs.push(d);
			});
		} catch (e) {}
		return dirs;
	},

	_fileExists(p) {
		try {
			const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
			f.initWithPath(p);
			return f.exists() && f.isFile();
		} catch (e) {
			return false;
		}
	},

	_which(bin) {
		for (const dir of this._pathDirs()) {
			const full = dir.replace(/\/$/, "") + "/" + bin;
			if (this._fileExists(full)) return full;
		}
		return null;
	},

	_dataDir() {
		try {
			if (Zotero.DataDirectory && Zotero.DataDirectory.dir) {
				return Zotero.DataDirectory.dir;
			}
		} catch (e) {}
		try {
			return Zotero.Prefs.get("dataDir") || "";
		} catch (e2) {
			return "";
		}
	},

	_askSandbox() {
		const dir = Cc["@mozilla.org/file/directory_service;1"]
			.getService(Ci.nsIProperties)
			.get("TmpD", Ci.nsIFile);
		dir.append("openbentt-ask");
		if (!dir.exists()) {
			dir.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
		}
		return dir.path;
	},

	_peekSelectedItems() {
		const out = [];
		try {
			const zp = Zotero.getActiveZoteroPane && Zotero.getActiveZoteroPane();
			if (!zp) return out;
			const items = zp.getSelectedItems() || [];
			for (const item of items.slice(0, 50)) {
				if (item.isAttachment && item.isAttachment()) continue;
				out.push({
					id: String(item.id),
					title: item.getDisplayTitle ? item.getDisplayTitle() : "(untitled)",
					type: item.itemType || "",
					year: item.getField
						? item.getField("year") || item.getField("date") || ""
						: "",
				});
			}
		} catch (e) {
			Zotero.debug("OpenbenttChat peek: " + e);
		}
		return out;
	},

	_itemLine(item) {
		if (!item || (item.isAttachment && item.isAttachment())) return "";
		const title = item.getDisplayTitle ? item.getDisplayTitle() : "";
		const type = item.itemType || "";
		const year = item.getField
			? item.getField("year") || item.getField("date") || ""
			: "";
		return `- [${type}] ${title}${year ? " (" + year + ")" : ""}`;
	},

	/** Folders in the user library. Names and counts only — never a filesystem path. */
	listFolders() {
		let project = "My research";
		try {
			const lib = Zotero.Libraries.userLibrary;
			if (lib && lib.name) project = lib.name;
		} catch (e) {}
		const folders = [];
		try {
			const libID = Zotero.Libraries.userLibraryID;
			const cols = Zotero.Collections.getByLibrary(libID) || [];
			const byParent = new Map();
			for (const c of cols) {
				const parent = c.parentID || 0;
				if (!byParent.has(parent)) byParent.set(parent, []);
				byParent.get(parent).push(c);
			}
			const walk = (parent, depth) => {
				const kids = (byParent.get(parent) || [])
					.slice()
					.sort((a, b) => String(a.name).localeCompare(String(b.name)));
				for (const c of kids) {
					let count = 0;
					try {
						count = (c.getChildItems(false) || []).filter(
							(it) => !(it.isAttachment && it.isAttachment())
						).length;
					} catch (e) {}
					folders.push({
						id: "c:" + c.id,
						name: c.name,
						depth,
						count,
					});
					walk(c.id, depth + 1);
				}
			};
			walk(0, 0);
		} catch (e) {
			Zotero.debug("OpenbenttChat folders: " + e);
		}
		return { project, folders };
	},

	_contextForAllowedIds(allowedIds) {
		if (!allowedIds || !allowedIds.length) return "";
		const lines = [];
		let n = 0;
		try {
			for (const raw of allowedIds) {
				const id = String(raw);
				if (!id.startsWith("c:")) continue;
				const col = Zotero.Collections.get(parseInt(id.slice(2), 10));
				if (!col) continue;
				lines.push("# " + col.name);
				const items = col.getChildItems(false) || [];
				for (const item of items) {
					if (n >= 40) break;
					const line = this._itemLine(item);
					if (!line) continue;
					lines.push(line);
					n++;
				}
				if (n >= 40) break;
			}
		} catch (e) {
			Zotero.debug("OpenbenttChat allow context: " + e);
		}
		return lines.join("\n");
	},

	async _probeOllama() {
		try {
			const res = await fetch(this.OLLAMA + "/api/tags");
			if (!res.ok) return { ok: false, models: [] };
			const data = await res.json();
			const models = ((data && data.models) || []).map((m) => m.name);
			return { ok: true, models };
		} catch (e) {
			return { ok: false, models: [] };
		}
	},

	_isProviderModel(id) {
		return /^[A-Za-z0-9][A-Za-z0-9._~:-]*\/\S+$/.test(String(id || ""));
	},

	/** Top-level "model" from OpenCode config. Never returns other fields. */
	_opencodeConfigModel() {
		const home = this._home();
		if (!home) return "";
		const raw = this._readTextFile(home + "/.config/opencode/opencode.json", 32000);
		if (!raw) return "";
		try {
			const data = JSON.parse(raw);
			let m = "";
			if (data && typeof data.model === "string") m = data.model.trim();
			else if (data && data.model && typeof data.model === "object") {
				const p = data.model.providerID || data.model.provider || "";
				const id = data.model.id || data.model.model || "";
				if (p && id) m = String(p) + "/" + String(id);
			}
			return this._isProviderModel(m) ? m : "";
		} catch (e) {
			return "";
		}
	},

	/**
	 * Non-OpenRouter models first. An explicit OpenCode config model is kept
	 * (and preferred when it is not OpenRouter). The OpenRouter catalog is not
	 * listed when a non-OpenRouter model exists, so the chip cannot silently
	 * fall through to OpenCode's OpenRouter default.
	 */
	_orderOpenCodeModels(models, configModel) {
		const seen = Object.create(null);
		const clean = [];
		for (const m of models || []) {
			if (!m || seen[m] || !this._isProviderModel(m)) continue;
			seen[m] = true;
			clean.push(m);
		}
		const cfg = this._isProviderModel(configModel) ? configModel : "";
		const cfgOpenRouter = cfg.indexOf("openrouter/") === 0;
		const ordered = [];
		const push = (m) => {
			if (m && ordered.indexOf(m) < 0) ordered.push(m);
		};
		if (cfg && !cfgOpenRouter) push(cfg);
		for (const m of clean) {
			if (m.indexOf("openrouter/") !== 0) push(m);
		}
		if (cfg && cfgOpenRouter) push(cfg);
		if (!ordered.length) {
			if (cfg) push(cfg);
			for (const m of clean.slice(0, 12)) push(m);
		}
		return ordered;
	},

	async _listOpenCodeModels(bin) {
		const now = Date.now();
		const cache = this._ocModelCache;
		if (cache && cache.bin === bin && now - cache.at < (cache.ok ? 60000 : 5000)) {
			return cache.models;
		}
		let found = [];
		let ok = false;
		try {
			const result = await this._runSubprocessSimple(
				bin,
				["models", "--standalone"],
				this._askSandbox(),
				20000
			);
			const text = (result.stdout || "") + "\n" + (result.stderr || "");
			for (const line of text.split(/\r?\n/)) {
				const t = line.trim();
				if (this._isProviderModel(t)) found.push(t);
			}
			ok = found.length > 0;
		} catch (e) {
			found = [];
		}
		const models = this._orderOpenCodeModels(found, this._opencodeConfigModel());
		this._ocModelCache = { bin, at: now, ok, models };
		return models;
	},

	_pickOpenCodeModel(models, requested) {
		const list = (models || []).filter((m) => this._isProviderModel(m));
		const want = String(requested || "").trim();
		if (want && want !== "default" && want !== "local" && list.indexOf(want) >= 0) {
			return want;
		}
		const preferred = list.find((m) => m.indexOf("openrouter/") !== 0);
		if (preferred) return preferred;
		if (list.length) return list[0];
		throw new Error(
			"OpenCode has no model selected. This chat does not fall through to OpenRouter. Connect the OpenCode provider, or set \"model\" in the OpenCode config to provider/model."
		);
	},

	_explainAgentError(agentName, model, result) {
		const stdout = this._stripAnsi(result.stdout || "");
		const stderr = this._stripAnsi(result.stderr || "");
		const raw = this._redact([stderr, stdout].filter(Boolean).join("\n"));
		const budget = /workspace lifetime budget|openrouter\.ai\/workspaces/i.test(raw);
		if (!budget) return raw;
		const provider =
			(model || "").indexOf("openrouter/") === 0 || /openrouter/i.test(raw)
				? "OpenRouter"
				: (model || "").split("/")[0] || agentName;
		let detail = raw.replace(/^error:\s*/i, "");
		const m = detail.match(/Workspace lifetime budget[\s\S]*?settings#budgets\.?/i);
		if (m) detail = m[0].trim();
		return provider + (model ? " (" + model + ")" : "") + ": " + detail;
	},

	async detectAgents() {
		const home = this._home();
		const list = [];
		for (const def of this.AGENT_DEFS) {
			let found = null;
			const candidates = [...(def.extra ? def.extra(home) : []), ...def.bins];
			for (const c of candidates) {
				if (c.indexOf("/") >= 0) {
					if (this._fileExists(c)) {
						found = c;
						break;
					}
				} else {
					const w = this._which(c);
					if (w) {
						found = w;
						break;
					}
				}
			}
			let available = Boolean(found);
			let models = [];
			if (def.id === "ollama") {
				const probe = await this._probeOllama();
				available = probe.ok;
				models = probe.models;
				if (!found && available) found = this._which("ollama") || "/usr/bin/ollama";
			}
			if (def.id === "opencode" && found) {
				models = await this._listOpenCodeModels(found);
			}
			list.push({
				id: def.id,
				name: def.name,
				available,
				path: available ? found : null,
				models,
				logo: "chrome://zotero/skin/agents/" + def.id + ".svg",
			});
		}
		return list;
	},

	_stripAnsi(s) {
		return String(s || "").replace(/\x1b\[[0-9;]*m/g, "").trim();
	},

	async _readPipe(pipe) {
		let out = "";
		if (!pipe || !pipe.readString) return out;
		// readString(n) waits for exactly n bytes and rejects on a short EOF,
		// which drops a one-line stderr. Unbounded reads return "" at EOF.
		while (out.length < 60000) {
			const s = await pipe.readString();
			if (!s) break;
			out += s;
		}
		return out;
	},

	async _runSubprocessSimple(command, args, cwd, timeoutMs) {
		const { Subprocess } = ChromeUtils.importESModule(
			"resource://gre/modules/Subprocess.sys.mjs"
		);
		// This Gecko always opens a stdin pipe and ignores stdin:"ignore".
		// Close it so CLIs that read stdin get EOF instead of hanging.
		const opts = {
			command,
			arguments: args,
			environmentAppend: true,
			stderr: "pipe",
			stdin: "ignore",
			workdir: cwd || this._askSandbox(),
		};
		const proc = await Subprocess.call(opts);
		if (proc.stdin && proc.stdin.close) {
			try {
				await proc.stdin.close();
			} catch (e) {}
		}
		const killer = setTimeout(() => {
			try {
				proc.kill();
			} catch (e) {}
		}, timeoutMs || 300000);
		try {
			const [stdout, stderr, exit] = await Promise.all([
				this._readPipe(proc.stdout),
				this._readPipe(proc.stderr),
				proc.wait(),
			]);
			return {
				code: exit ? exit.exitCode : -1,
				stdout: this._stripAnsi(stdout),
				stderr: this._stripAnsi(stderr),
			};
		} finally {
			clearTimeout(killer);
		}
	},

	_buildPrompt(userText, allowedIds) {
		const ctx = this._contextForAllowedIds(allowedIds || []);
		if (!ctx) return userText;
		return (
			"You may only use the following Openbentt library items the user explicitly allowed (metadata only — no other library files):\n" +
			ctx +
			"\n\nUser:\n" +
			userText
		);
	},

	async askAgent(agentId, userText, allowedIds, model) {
		const prompt = this._buildPrompt(userText, allowedIds);
		const agents = await this.detectAgents();
		const agent = agents.find((a) => a.id === agentId);
		if (!agent || !agent.available) {
			throw new Error((agent && agent.name) || agentId + " is not available on this machine.");
		}

		if (agentId === "ollama") {
			const picked =
				model && agent.models && agent.models.indexOf(model) >= 0
					? model
					: (agent.models && agent.models[0]) || "";
			if (!picked) throw new Error("Ollama has no models. Run: ollama pull llama3.2");
			const res = await fetch(this.OLLAMA + "/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					model: picked,
					stream: false,
					messages: [{ role: "user", content: prompt }],
				}),
			});
			if (!res.ok) throw new Error("Ollama HTTP " + res.status);
			const data = await res.json();
			return {
				text: (data.message && data.message.content) || "",
				agent: agent.name,
				model: picked,
			};
		}

		const cwd = this._askSandbox();
		let args;
		let pickedModel = "";
		switch (agentId) {
			case "opencode":
				// No --model makes OpenCode use its implicit default, which is an
				// OpenRouter model (currently openrouter/amazon/ergo-1.0) even when
				// the OpenCode provider is connected. Always pass the chip's model.
				pickedModel = this._pickOpenCodeModel(agent.models || [], model);
				args = ["run", "--standalone", "--model", pickedModel, prompt];
				break;
			case "claude":
				args = ["-p", "--output-format", "text", prompt];
				break;
			case "codex":
				args = ["exec", "--skip-git-repo-check", prompt];
				break;
			case "cursor-agent":
				args = ["-p", prompt];
				break;
			case "gemini":
				args = ["-p", prompt];
				break;
			case "aider":
				args = ["--message", prompt, "--yes-always", "--no-git"];
				break;
			default:
				throw new Error("Unknown agent: " + agentId);
		}

		const result = await this._runSubprocessSimple(agent.path, args, cwd);
		const text = result.stdout || "";
		const err = result.stderr || "";
		const explained = this._explainAgentError(agent.name, pickedModel, result);
		const budget = /workspace lifetime budget|openrouter\.ai\/workspaces/i.test(
			explained
		);
		if ((result.code && result.code !== 0) || budget) {
			throw new Error(explained || agent.name + " exited " + result.code);
		}
		if (!text && err) throw new Error(this._redact(err));
		if (!text) throw new Error(agent.name + " returned nothing.");
		return { text, agent: agent.name, model: pickedModel };
	},

	_redact(s) {
		let t = String(s || "");
		for (const h of [this._home(), this._dataDir(), this._askSandbox()]) {
			if (h && h.length > 1) t = t.split(h).join("…");
		}
		return t.trim();
	},

	_readTextFile(path, max) {
		try {
			const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
			f.initWithPath(path);
			if (!f.exists() || !f.isFile() || f.fileSize === 0) return "";
			const is = Cc["@mozilla.org/network/file-input-stream;1"].createInstance(
				Ci.nsIFileInputStream
			);
			is.init(f, 0x01, 0, 0);
			const sis = Cc["@mozilla.org/scriptableinputstream;1"].createInstance(
				Ci.nsIScriptableInputStream
			);
			sis.init(is);
			const data = sis.read(Math.min(f.fileSize, max || 8000));
			sis.close();
			is.close();
			return data;
		} catch (e) {
			return "";
		}
	},

	/** True only when whisper or whisper-cli is already on PATH. Never a filesystem path. */
	findDictation() {
		return Boolean(this._which("whisper-cli") || this._which("whisper"));
	},

	_localWhisperModel(bin) {
		const home = this._home();
		const cli = /(?:^|\/)whisper-cli$/.test(bin);
		if (cli) {
			const dirs = [
				home && home + "/.cache/whisper",
				home && home + "/.local/share/whisper",
				"/usr/share/whisper",
				"/usr/share/whisper.cpp",
			].filter(Boolean);
			const names = [
				"ggml-tiny.en.bin",
				"ggml-base.en.bin",
				"ggml-small.en.bin",
				"ggml-tiny.bin",
				"ggml-base.bin",
			];
			for (const dir of dirs) {
				for (const name of names) {
					const path = dir + "/" + name;
					if (this._fileExists(path)) return { kind: "ggml", path };
				}
			}
			return null;
		}
		if (!home) return null;
		const dir = home + "/.cache/whisper";
		const names = ["tiny.en.pt", "base.en.pt", "small.en.pt", "tiny.pt", "base.pt"];
		for (const name of names) {
			const path = dir + "/" + name;
			if (this._fileExists(path)) {
				return { kind: "pt", path, model: name.replace(/\.pt$/, ""), dir };
			}
		}
		return null;
	},

	/**
	 * Record a few seconds locally and transcribe with an on-disk whisper model.
	 * Does nothing that would download a model or send audio off the machine.
	 */
	async dictateOnce() {
		const cli = this._which("whisper-cli");
		const py = this._which("whisper");
		const bin = (cli && this._localWhisperModel(cli) && cli) || (py && this._localWhisperModel(py) && py) || cli || py || "";
		if (!bin) {
			throw new Error("Dictation isn't available in this runtime. Voice readout still works.");
		}
		const model = this._localWhisperModel(bin);
		if (!model) {
			throw new Error(
				"A local whisper program is installed, but no model is already on disk. Dictation will not download one. Voice readout still works."
			);
		}
		const ffmpeg = this._which("ffmpeg");
		if (!ffmpeg) {
			throw new Error("Dictation needs a local microphone capture tool. Voice readout still works.");
		}
		const dir = this._askSandbox();
		const wav = dir + "/dictation.wav";
		const rec = await this._runSubprocessSimple(
			ffmpeg,
			[
				"-y",
				"-hide_banner",
				"-loglevel",
				"error",
				"-f",
				"pulse",
				"-i",
				"default",
				"-t",
				"5",
				"-ar",
				"16000",
				"-ac",
				"1",
				"-c:a",
				"pcm_s16le",
				wav,
			],
			dir,
			15000
		);
		if (rec.code !== 0 || !this._fileExists(wav)) {
			throw new Error(
				this._redact(rec.stderr) ||
					"Could not record from the microphone. Voice readout still works."
			);
		}
		const result =
			model.kind === "ggml"
				? await this._runSubprocessSimple(bin, ["-m", model.path, "-f", wav, "-nt"], dir, 60000)
				: await this._runSubprocessSimple(
						bin,
						[
							"--model",
							model.model,
							"--model_dir",
							model.dir,
							"--output_format",
							"txt",
							"--output_dir",
							dir,
							wav,
						],
						dir,
						60000
					);
		const text = (this._readTextFile(dir + "/dictation.txt") || result.stdout || "").trim();
		if (result.code !== 0 && !text) {
			throw new Error(
				this._redact(result.stderr || result.stdout) ||
					"Local dictation failed. Voice readout still works."
			);
		}
		return text;
	},

	_installBridge(browser) {
		const self = this;
		const attach = () => {
			try {
				const cw = browser.contentWindow;
				if (!cw || !cw.document) return;
				const href = (cw.location && cw.location.href) || "";
				if (href.indexOf("openbenttChat.html") === -1) return;
				if (cw.OpenbenttChatBridge) return;
				cw.OpenbenttChatBridge = {
					peekSelectedItems: () => self._peekSelectedItems(),
					listFolders: () => self.listFolders(),
					buildAllowedContext: (ids) => self._contextForAllowedIds(ids || []),
					detectAgents: () => self.detectAgents(),
					findDictation: () => self.findDictation(),
					dictateOnce: () => self.dictateOnce(),
					askAgent: (id, text, ids, model) =>
						self.askAgent(id, text, ids || [], model || ""),
					askSandbox: () => self._askSandbox(),
				};
				cw.dispatchEvent(new cw.Event("openbentt-bridge-ready"));
			} catch (e) {
				Zotero.debug("OpenbenttChat bridge: " + e);
			}
		};
		if (!browser._obChatBridgeInstalled) {
			browser._obChatBridgeInstalled = true;
			// Capture so the events are seen even when they do not bubble
			// out of the content document. about:blank is ignored inside attach.
			browser.addEventListener("DOMContentLoaded", attach, true);
			browser.addEventListener("load", attach, true);
			let tries = 0;
			const timer = setInterval(() => {
				tries++;
				attach();
				let ready = false;
				try {
					const cw = browser.contentWindow;
					ready = !!(
						cw &&
						cw.OpenbenttChatBridge &&
						cw.location &&
						String(cw.location.href).indexOf("openbenttChat.html") !== -1
					);
				} catch (e) {}
				if (ready || tries > 120) clearInterval(timer);
			}, 150);
		}
		attach();
	},

	open() {
		const win = Zotero.getMainWindow();
		if (!win || !win.Zotero_Tabs) {
			Zotero.alert(null, "Openbentt Chat", "Main window not ready.");
			return;
		}
		const Tabs = win.Zotero_Tabs;
		const existing = Tabs._tabs.find((t) => t.type === this.TAB_TYPE);
		if (existing) {
			Tabs.select(existing.id);
			this._inject(win, existing.id);
			return;
		}
		const { id, container } = Tabs.add({
			type: this.TAB_TYPE,
			title: "Chat",
			select: true,
			data: {},
		});
		this._tabID = id;
		this._mount(win, container);
	},

	_mount(win, container) {
		while (container.firstChild) {
			container.removeChild(container.firstChild);
		}
		const browser = win.document.createXULElement("browser");
		browser.setAttribute("id", "openbentt-chat-browser");
		browser.setAttribute("type", "chrome");
		browser.setAttribute("flex", "1");
		browser.setAttribute("disablehistory", "true");
		browser.style.width = "100%";
		browser.style.height = "100%";
		container.appendChild(browser);
		browser.setAttribute("src", "chrome://zotero/content/openbenttChat.html");
		this._installBridge(browser);
	},

	_inject(win, tabID) {
		const container = win.document.getElementById(tabID);
		if (!container) return;
		const browser = container.querySelector("browser");
		if (!browser) {
			this._mount(win, container);
			return;
		}
		this._installBridge(browser);
	},
};

if (typeof Zotero !== "undefined") {
	Zotero.OpenbenttChat = OpenbenttChat;
}
