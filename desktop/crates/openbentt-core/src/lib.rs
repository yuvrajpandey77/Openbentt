//! Openbentt core domain types (Phase 0/1 foundation).
//!
//! Product branding is Openbentt. Internal translator shims may still speak
//! a Zotero-compatible API surface later; that stays out of user-facing UI.

use serde::{Deserialize, Serialize};

pub const APP_NAME: &str = "Openbentt";
pub const APP_VERSION: &str = env!("CARGO_PKG_VERSION");

/// Library kinds stored in the SQLite `libraries.type` column (compatible import).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum LibraryType {
    User,
    Group,
    Feed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Library {
    pub id: i64,
    pub library_type: LibraryType,
    pub editable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemSummary {
    pub id: i64,
    pub key: String,
    pub library_id: i64,
    pub item_type_id: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub shell: String,
}

pub fn app_info(shell: &str) -> AppInfo {
    AppInfo {
        name: APP_NAME.to_string(),
        version: APP_VERSION.to_string(),
        shell: shell.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_info_is_openbentt() {
        let info = app_info("tauri");
        assert_eq!(info.name, "Openbentt");
        assert!(!info.version.is_empty());
        assert_eq!(info.shell, "tauri");
    }
}
