export const MAX_FILE_BYTES = 8 * 1024 * 1024;

export function parseUploadForm(body) {
	const params = new URLSearchParams(String(body || ""));
	if (params.get("upload")) return { kind: "register", upload: params.get("upload") };
	if (params.get("md5")) {
		return {
			kind: "authorize",
			md5: params.get("md5"),
			filename: params.get("filename") || "file",
			filesize: Number(params.get("filesize") || 0),
			mtime: Number(params.get("mtime") || 0),
		};
	}
	return { kind: "unknown" };
}

export function authorizeDecision({ storedMd5, requestMd5, ifMatch, uploadKey, uploadUrl, filesize }) {
	if (filesize > MAX_FILE_BYTES) return { status: 413, json: { error: "file too large" } };
	if (ifMatch && storedMd5 && ifMatch !== storedMd5) return { status: 412, json: { error: "mismatch" } };
	if (storedMd5 && storedMd5 === requestMd5) return { status: 200, json: { exists: 1 } };
	return {
		status: 200,
		json: {
			url: uploadUrl,
			contentType: "application/octet-stream",
			prefix: "",
			suffix: "",
			uploadKey,
		},
	};
}
