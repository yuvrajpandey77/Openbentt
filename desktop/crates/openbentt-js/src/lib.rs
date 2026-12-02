//! Embedded JS host for translators (Phase 0 stub).
//!
//! Phase 2 will embed QuickJS and load AGPL translators with an internal
//! compatibility shim. This crate stays license-honest: translators remain AGPL.

use openbentt_core::APP_NAME;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum JsHostError {
    #[error("QuickJS runtime not wired yet (Phase 0 stub)")]
    NotImplemented,
}

pub struct TranslatorHost {
    ready: bool,
}

impl TranslatorHost {
    pub fn new() -> Self {
        Self { ready: false }
    }

    pub fn status(&self) -> String {
        format!(
            "{APP_NAME} translator host: {}",
            if self.ready {
                "ready"
            } else {
                "stub (QuickJS pending)"
            }
        )
    }

    pub fn eval_script(&self, _source: &str) -> Result<String, JsHostError> {
        Err(JsHostError::NotImplemented)
    }
}

impl Default for TranslatorHost {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stub_reports_not_ready() {
        let host = TranslatorHost::new();
        assert!(host.status().contains("stub"));
        assert!(matches!(
            host.eval_script("1+1"),
            Err(JsHostError::NotImplemented)
        ));
    }
}
