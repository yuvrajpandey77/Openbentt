# Openbentt portal sync API_URL

Packed into `app/omni.ja` as `resource/config.mjs` (editable mirror also at `resource/config.mjs`):

- `API_URL` → `https://openbentt.cogerphere.com/api/zotero/` (trailing slash required)
- `WWW_BASE_URL` / `READ_ALOUD_URL` / `SYNC_INFO_URL` → openbentt.cogerphere.com

## Local portal override

Against Vite (`npm run dev`, port 8080), temporarily set:

```js
API_URL: 'http://127.0.0.1:8080/api/zotero/',
WWW_BASE_URL: 'http://127.0.0.1:8080/',
```

Repack into `app/omni.ja`, copy to `~/.local/opt/OpenbenttV1/app/omni.ja`, clear `startupCache`.

`POST /api/zotero/keys/sessions` returns `loginURL` like `/login?session=…` on that host.
