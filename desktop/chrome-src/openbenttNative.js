/**
 * Openbentt in-process Rust loader (W1/W2).
 * Loads libopenbentt_native.so via js-ctypes — same process, no RPC.
 */
var OpenbenttNative = {
	_lib: null,
	_ob_version: null,
	_ob_string_free: null,
	_ob_sha256_file: null,
	_ob_md5_file: null,
	_ob_path_under_root: null,
	_ob_bench: null,
	ready: false,
	version: null,
	error: null,

	init() {
		if (this._lib) {
			return this.ready;
		}
		try {
			const { ctypes } = ChromeUtils.importESModule(
				"resource://gre/modules/ctypes.sys.mjs"
			);
			const FileUtils = ChromeUtils.importESModule(
				"resource://gre/modules/FileUtils.sys.mjs"
			).FileUtils;

			let path = null;
			try {
				const env = Cc["@mozilla.org/process/environment;1"]
					.getService(Ci.nsIEnvironment);
				if (env.exists("OPENBENTT_NATIVE_LIB")) {
					path = env.get("OPENBENTT_NATIVE_LIB");
				}
			} catch (e) {}

			if (!path) {
				const appFile = FileUtils.getFile("CurProcD", []);
				const libFile = appFile.clone();
				libFile.append("libopenbentt_native.so");
				path = libFile.path;
			}

			const lib = ctypes.open(path);
			this._lib = lib;

			this._ob_version = lib.declare(
				"ob_version",
				ctypes.default_abi,
				ctypes.char.ptr
			);
			this._ob_string_free = lib.declare(
				"ob_string_free",
				ctypes.default_abi,
				ctypes.void_t,
				ctypes.char.ptr
			);
			this._ob_sha256_file = lib.declare(
				"ob_sha256_file",
				ctypes.default_abi,
				ctypes.int,
				ctypes.char.ptr,
				ctypes.char.ptr,
				ctypes.size_t
			);
			this._ob_md5_file = lib.declare(
				"ob_md5_file",
				ctypes.default_abi,
				ctypes.int,
				ctypes.char.ptr,
				ctypes.char.ptr,
				ctypes.size_t
			);
			this._ob_path_under_root = lib.declare(
				"ob_path_under_root",
				ctypes.default_abi,
				ctypes.int,
				ctypes.char.ptr,
				ctypes.char.ptr
			);
			this._ob_bench = lib.declare(
				"ob_bench_sha256_1mib",
				ctypes.default_abi,
				ctypes.int64_t,
				ctypes.uint32_t
			);

			const verPtr = this._ob_version();
			if (!verPtr.isNull()) {
				this.version = verPtr.readString();
				this._ob_string_free(verPtr);
			}
			this.ready = true;
			this.error = null;
			if (typeof Zotero !== "undefined" && Zotero.debug) {
				Zotero.debug("OpenbenttNative ready: " + this.version + " (" + path + ")");
			}
			return true;
		} catch (e) {
			this.ready = false;
			this.error = String(e);
			if (typeof Zotero !== "undefined" && Zotero.debug) {
				Zotero.debug("OpenbenttNative load failed: " + e, 1);
			}
			return false;
		}
	},

	sha256File(path) {
		if (!this.ready && !this.init()) {
			throw new Error("OpenbenttNative not loaded: " + this.error);
		}
		const { ctypes } = ChromeUtils.importESModule(
			"resource://gre/modules/ctypes.sys.mjs"
		);
		const buf = ctypes.char.array(80)();
		const rc = this._ob_sha256_file(path, buf, 80);
		if (rc !== 0) {
			throw new Error("ob_sha256_file failed: " + rc);
		}
		return buf.readString();
	},

	md5File(path) {
		if (!this.ready && !this.init()) {
			throw new Error("OpenbenttNative not loaded: " + this.error);
		}
		const { ctypes } = ChromeUtils.importESModule(
			"resource://gre/modules/ctypes.sys.mjs"
		);
		const buf = ctypes.char.array(40)();
		const rc = this._ob_md5_file(path, buf, 40);
		if (rc !== 0) {
			throw new Error("ob_md5_file failed: " + rc);
		}
		return buf.readString();
	},

	pathUnderRoot(path, root) {
		if (!this.ready && !this.init()) {
			return false;
		}
		return this._ob_path_under_root(path, root) === 1;
	},

	benchSha256(iters = 8) {
		if (!this.ready && !this.init()) {
			throw new Error("OpenbenttNative not loaded: " + this.error);
		}
		return Number(this._ob_bench(iters));
	},
};

if (typeof Zotero !== "undefined") {
	Zotero.OpenbenttNative = OpenbenttNative;
}
