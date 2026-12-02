//! In-process Openbentt native core.
//!
//! Loaded as `libopenbentt_native.so` into the Gecko process.
//! Hot paths call these `extern "C"` entry points directly — no HTTP/RPC.

use md5::{Digest, Md5};
use openbentt_core::{APP_NAME, APP_VERSION};
use sha2::Sha256;
use std::ffi::{CStr, CString};
use std::fs::File;
use std::io::Read;
use std::os::raw::c_char;
use std::path::{Path, PathBuf};
use std::ptr;
use std::time::Instant;

const OB_OK: i32 = 0;
const OB_ERR_NULL: i32 = 1;
const OB_ERR_UTF8: i32 = 2;
const OB_ERR_IO: i32 = 3;
const OB_ERR_INTERNAL: i32 = 4;

/// Null-terminated version string: "Openbentt 0.1.0".
#[no_mangle]
pub extern "C" fn ob_version() -> *mut c_char {
    let s = format!("{APP_NAME} {APP_VERSION}");
    match CString::new(s) {
        Ok(c) => c.into_raw(),
        Err(_) => ptr::null_mut(),
    }
}

/// Free a string returned by this library.
#[no_mangle]
pub unsafe extern "C" fn ob_string_free(s: *mut c_char) {
    if s.is_null() {
        return;
    }
    drop(CString::from_raw(s));
}

/// SHA-256 hex digest of a file (storage / integrity hot path).
///
/// Writes up to `out_len` bytes into `out` (including trailing NUL).
/// Returns `OB_OK` on success.
#[no_mangle]
pub unsafe extern "C" fn ob_sha256_file(
    path: *const c_char,
    out: *mut c_char,
    out_len: usize,
) -> i32 {
    if path.is_null() || out.is_null() || out_len < 65 {
        return OB_ERR_NULL;
    }
    let path = match CStr::from_ptr(path).to_str() {
        Ok(p) => p,
        Err(_) => return OB_ERR_UTF8,
    };
    match sha256_file(Path::new(path)) {
        Ok(hex) => {
            let bytes = hex.as_bytes();
            if bytes.len() + 1 > out_len {
                return OB_ERR_INTERNAL;
            }
            ptr::copy_nonoverlapping(bytes.as_ptr(), out as *mut u8, bytes.len());
            *out.add(bytes.len()) = 0;
            OB_OK
        }
        Err(_) => OB_ERR_IO,
    }
}

/// Hash `data_len` bytes at `data`; write 64-char hex + NUL to `out`.
#[no_mangle]
pub unsafe extern "C" fn ob_sha256_bytes(
    data: *const u8,
    data_len: usize,
    out: *mut c_char,
    out_len: usize,
) -> i32 {
    if data.is_null() || out.is_null() || out_len < 65 {
        return OB_ERR_NULL;
    }
    let slice = std::slice::from_raw_parts(data, data_len);
    let hex = hex::encode(Sha256::digest(slice));
    let bytes = hex.as_bytes();
    ptr::copy_nonoverlapping(bytes.as_ptr(), out as *mut u8, bytes.len());
    *out.add(bytes.len()) = 0;
    OB_OK
}

/// MD5 hex digest of a file (Zotero storage compatibility).
///
/// Writes 32-char hex + NUL into `out` (`out_len` >= 33).
#[no_mangle]
pub unsafe extern "C" fn ob_md5_file(
    path: *const c_char,
    out: *mut c_char,
    out_len: usize,
) -> i32 {
    if path.is_null() || out.is_null() || out_len < 33 {
        return OB_ERR_NULL;
    }
    let path = match CStr::from_ptr(path).to_str() {
        Ok(p) => p,
        Err(_) => return OB_ERR_UTF8,
    };
    match md5_file(Path::new(path)) {
        Ok(hex) => {
            let bytes = hex.as_bytes();
            if bytes.len() + 1 > out_len {
                return OB_ERR_INTERNAL;
            }
            ptr::copy_nonoverlapping(bytes.as_ptr(), out as *mut u8, bytes.len());
            *out.add(bytes.len()) = 0;
            OB_OK
        }
        Err(_) => OB_ERR_IO,
    }
}

/// Micro-benchmark: hash `iters` times over an 1 MiB buffer. Returns nanoseconds total, or -1.
#[no_mangle]
pub extern "C" fn ob_bench_sha256_1mib(iters: u32) -> i64 {
    let buf = vec![0u8; 1024 * 1024];
    let start = Instant::now();
    for _ in 0..iters {
        let _ = Sha256::digest(&buf);
    }
    start.elapsed().as_nanos().min(i64::MAX as u128) as i64
}

/// Returns 1 if `path` is under `root` (after canonicalize), else 0. Null-safe.
#[no_mangle]
pub unsafe extern "C" fn ob_path_under_root(
    path: *const c_char,
    root: *const c_char,
) -> i32 {
    if path.is_null() || root.is_null() {
        return 0;
    }
    let path = match CStr::from_ptr(path).to_str() {
        Ok(p) => PathBuf::from(p),
        Err(_) => return 0,
    };
    let root = match CStr::from_ptr(root).to_str() {
        Ok(p) => PathBuf::from(p),
        Err(_) => return 0,
    };
    let Ok(path) = path.canonicalize() else {
        return 0;
    };
    let Ok(root) = root.canonicalize() else {
        return 0;
    };
    if path.starts_with(&root) {
        1
    } else {
        0
    }
}

fn sha256_file(path: &Path) -> std::io::Result<String> {
    let mut file = File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

fn md5_file(path: &Path) -> std::io::Result<String> {
    let mut file = File::open(path)?;
    let mut hasher = Md5::new();
    let mut buf = [0u8; 64 * 1024];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn version_mentions_openbentt() {
        let p = ob_version();
        assert!(!p.is_null());
        unsafe {
            let s = CStr::from_ptr(p).to_string_lossy();
            assert!(s.contains("Openbentt"));
            ob_string_free(p);
        }
    }

    #[test]
    fn hashes_file_and_bytes() {
        let mut f = tempfile::NamedTempFile::new().unwrap();
        f.write_all(b"openbentt").unwrap();
        let path = CString::new(f.path().to_str().unwrap()).unwrap();
        let mut out = [0i8; 80];
        unsafe {
            assert_eq!(ob_sha256_file(path.as_ptr(), out.as_mut_ptr(), out.len()), OB_OK);
            let hex = CStr::from_ptr(out.as_ptr()).to_str().unwrap();
            assert_eq!(hex.len(), 64);

            let mut out2 = [0i8; 80];
            assert_eq!(
                ob_sha256_bytes(b"openbentt".as_ptr(), 9, out2.as_mut_ptr(), out2.len()),
                OB_OK
            );
            let hex2 = CStr::from_ptr(out2.as_ptr()).to_str().unwrap();
            assert_eq!(hex, hex2);

            let mut out3 = [0i8; 40];
            assert_eq!(ob_md5_file(path.as_ptr(), out3.as_mut_ptr(), out3.len()), OB_OK);
            let md5hex = CStr::from_ptr(out3.as_ptr()).to_str().unwrap();
            assert_eq!(md5hex.len(), 32);
            assert_eq!(md5hex, "87d38757ad2b0bb841576c482c5e4579");
        }
    }

    #[test]
    fn bench_runs() {
        let ns = ob_bench_sha256_1mib(2);
        assert!(ns > 0);
    }
}
