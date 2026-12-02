// Openbentt: Read Aloud first-run dialog disabled — close immediately.
var Zotero_Read_Aloud_First_Run = new function () {
  this.init = function () {
    try {
      let dialog = document.getElementById('zotero-read-aloud-first-run');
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
