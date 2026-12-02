// Openbentt: Read Aloud voices dialog disabled — close immediately.
var Zotero_Read_Aloud_Voices = new function () {
  this.init = function () {
    try {
      let dialog = document.getElementById('zotero-read-aloud-voices');
      if (dialog) {
        dialog.cancelDialog();
      } else {
        window.close();
      }
    } catch (e) {
      try { window.close(); } catch (_) {}
    }
  };
}();
