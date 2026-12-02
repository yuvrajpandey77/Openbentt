/**
 * Copy an existing Zotero data directory into Openbentt, then restart.
 * The source folder is only read. The Openbentt library is replaced.
 */
var OpenbenttSync = {
	_home() {
		try {
			return Cc["@mozilla.org/file/directory_service;1"]
				.getService(Ci.nsIProperties)
				.get("Home", Ci.nsIFile).path;
		} catch (e) {
			return "";
		}
	},

	_file(path) {
		const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
		f.initWithPath(path);
		return f;
	},

	_isDataDir(path) {
		try {
			const db = this._file(path + "/zotero.sqlite");
			return db.exists() && db.isFile() && db.fileSize > 4096;
		} catch (e) {
			return false;
		}
	},

	_candidates() {
		const home = this._home();
		const found = [];
		const push = (p) => {
			if (!p || found.includes(p)) return;
			if (this._isDataDir(p)) found.push(p);
		};
		push(home + "/Zotero");
		push(home + "/.zotero/zotero");
		const walk = (dir) => {
			const out = [];
			try {
				if (!dir.exists() || !dir.isDirectory()) return out;
				const en = dir.directoryEntries;
				while (en.hasMoreElements()) {
					out.push(en.getNext().QueryInterface(Ci.nsIFile));
				}
			} catch (e) {}
			return out;
		};
		try {
			const user = home.split("/").pop() || "";
			for (const userDir of walk(this._file("/run/media"))) {
				for (const vol of walk(userDir)) {
					push(vol.path + "/Zotero");
					push(vol.path + "/home/" + user + "/Zotero");
				}
			}
		} catch (e) {}
		return found;
	},

	_pickSource() {
		let current = "";
		try {
			current = Zotero.DataDirectory.dir || "";
		} catch (e) {}
		let best = null;
		let bestSize = 0;
		for (const path of this._candidates()) {
			if (current && path === current) continue;
			try {
				const size = this._file(path + "/zotero.sqlite").fileSize;
				if (size > bestSize) {
					best = path;
					bestSize = size;
				}
			} catch (e) {}
		}
		return best;
	},

	async _copyFile(src, dest) {
		const target = this._file(dest);
		if (target.exists()) target.remove(false);
		const { Subprocess } = ChromeUtils.importESModule(
			"resource://gre/modules/Subprocess.sys.mjs"
		);
		const proc = await Subprocess.call({
			command: "/usr/bin/cp",
			arguments: ["-a", src, dest],
			stderr: "stdout",
		});
		const exit = await proc.wait();
		if (!exit || exit.exitCode !== 0) {
			throw new Error(
				"Could not copy the library database (exit " +
					(exit ? exit.exitCode : -1) +
					")"
			);
		}
	},

	async _copyTree(src, dest) {
		const { Subprocess } = ChromeUtils.importESModule(
			"resource://gre/modules/Subprocess.sys.mjs"
		);
		const proc = await Subprocess.call({
			command: "/usr/bin/cp",
			arguments: ["-a", src, dest],
			stderr: "stdout",
		});
		const exit = await proc.wait();
		if (exit.exitCode !== 0) {
			throw new Error("Could not copy attachments (exit " + exit.exitCode + ")");
		}
	},

	async run() {
		const src = this._pickSource();
		if (!src) {
			Services.prompt.alert(
				null,
				"Sync from Zotero",
				"No Zotero library was found. Expected a Zotero folder with zotero.sqlite."
			);
			return;
		}
		const dest = Zotero.DataDirectory.dir;
		const ok = Services.prompt.confirm(
			null,
			"Sync from Zotero",
			"Copy your Zotero library into Openbentt and restart?\n\n" +
				"The Zotero folder is left as it is. This Openbentt library is replaced."
		);
		if (!ok) return;

		const incomingDb = dest + "/zotero.sqlite.incoming";
		const incomingStorage = dest + "/storage.incoming";
		try {
			await this._copyFile(src + "/zotero.sqlite", incomingDb);
			const storage = this._file(src + "/storage");
			if (storage.exists()) {
				const old = this._file(incomingStorage);
				if (old.exists()) old.remove(true);
				await this._copyTree(src + "/storage", incomingStorage);
			}
		} catch (e) {
			Services.prompt.alert(null, "Sync from Zotero", "Copy failed: " + e);
			return;
		}

		try {
			await Zotero.DB.closeDatabase(true);
		} catch (e) {
			Zotero.debug("OpenbenttSync close db: " + e);
		}

		try {
			const db = this._file(dest + "/zotero.sqlite");
			if (db.exists()) db.remove(false);
			this._file(incomingDb).moveTo(this._file(dest), "zotero.sqlite");
			for (const extra of ["zotero.sqlite-wal", "zotero.sqlite-shm"]) {
				try {
					const f = this._file(dest + "/" + extra);
					if (f.exists()) f.remove(false);
				} catch (e) {}
			}
			const staged = this._file(incomingStorage);
			if (staged.exists()) {
				const live = this._file(dest + "/storage");
				if (live.exists()) live.remove(true);
				staged.moveTo(this._file(dest), "storage");
			}
		} catch (e) {
			Services.prompt.alert(
				null,
				"Sync from Zotero",
				"The copy was made but could not replace the open library: " + e
			);
			return;
		}

		Services.startup.quit(
			Ci.nsIAppStartup.eRestart | Ci.nsIAppStartup.eAttemptQuit
		);
	},
};

if (typeof Zotero !== "undefined") {
	Zotero.OpenbenttSync = OpenbenttSync;
}
