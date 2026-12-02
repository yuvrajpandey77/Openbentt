//! SQLite access for Openbentt (Phase 1 starter).
//!
//! Can open a Zotero/Openbentt-compatible library DB read-only for migration tests.

use openbentt_core::{ItemSummary, Library, LibraryType};
use rusqlite::{Connection, OpenFlags};
use std::path::Path;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum DbError {
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("unsupported library type: {0}")]
    UnsupportedLibraryType(String),
}

pub struct LibraryDb {
    conn: Connection,
}

impl LibraryDb {
    /// Open an existing library database read-only (safe against a running Gecko app).
    pub fn open_readonly(path: impl AsRef<Path>) -> Result<Self, DbError> {
        let conn = Connection::open_with_flags(
            path.as_ref(),
            OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
        )?;
        Ok(Self { conn })
    }

    pub fn list_libraries(&self) -> Result<Vec<Library>, DbError> {
        let mut stmt = self
            .conn
            .prepare("SELECT libraryID, type, editable FROM libraries ORDER BY libraryID")?;
        let rows = stmt.query_map([], |row| {
            let id: i64 = row.get(0)?;
            let ty: String = row.get(1)?;
            let editable: i64 = row.get(2)?;
            Ok((id, ty, editable))
        })?;

        let mut out = Vec::new();
        for row in rows {
            let (id, ty, editable) = row?;
            let library_type = match ty.as_str() {
                "user" => LibraryType::User,
                "group" => LibraryType::Group,
                "feed" => LibraryType::Feed,
                other => return Err(DbError::UnsupportedLibraryType(other.to_string())),
            };
            out.push(Library {
                id,
                library_type,
                editable: editable != 0,
            });
        }
        Ok(out)
    }

    pub fn list_item_summaries(&self, limit: i64) -> Result<Vec<ItemSummary>, DbError> {
        let mut stmt = self.conn.prepare(
            "SELECT itemID, key, libraryID, itemTypeID FROM items ORDER BY itemID LIMIT ?1",
        )?;
        let rows = stmt.query_map([limit], |row| {
            Ok(ItemSummary {
                id: row.get(0)?,
                key: row.get(1)?,
                library_id: row.get(2)?,
                item_type_id: row.get(3)?,
            })
        })?;
        Ok(rows.filter_map(|r| r.ok()).collect())
    }

    pub fn item_count(&self) -> Result<i64, DbError> {
        let count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM items", [], |row| row.get(0))?;
        Ok(count)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn fixture_db() -> Option<PathBuf> {
        let candidates = [
            PathBuf::from("test-data/zotero.sqlite.bak"),
            PathBuf::from("../test-data/zotero.sqlite.bak"),
            PathBuf::from("../../test-data/zotero.sqlite.bak"),
        ];
        candidates.into_iter().find(|p| p.exists())
    }

    #[test]
    fn reads_fixture_libraries_and_items() {
        let Some(path) = fixture_db() else {
            eprintln!("skip: fixture DB not found");
            return;
        };
        let db = LibraryDb::open_readonly(&path).expect("open fixture");
        let libraries = db.list_libraries().expect("libraries");
        assert!(!libraries.is_empty(), "expected at least one library");
        let count = db.item_count().expect("count");
        assert!(count >= 0);
        let items = db.list_item_summaries(10).expect("items");
        assert!(items.len() as i64 <= 10);
    }
}
