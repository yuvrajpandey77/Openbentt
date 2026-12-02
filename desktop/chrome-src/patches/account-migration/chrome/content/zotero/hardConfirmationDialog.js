/*
    ***** BEGIN LICENSE BLOCK *****
    Openbentt / Zotero hard confirmation dialog
    ***** END LICENSE BLOCK *****
*/

Zotero.HardConfirmationDialog = {
  init: function () {
    document.addEventListener('dialogaccept', () => Zotero.HardConfirmationDialog.onAccept());
    document.addEventListener('dialogextra1', () => Zotero.HardConfirmationDialog.onExtra1());
    document.addEventListener('dialogextra2', () => Zotero.HardConfirmationDialog.onExtra2());

    this.io = window.arguments[0];

    Zotero.UIProperties.registerRoot(document.documentElement);
    var dialog = document.getElementById('commonDialog');

    document.getElementById('infoBody').textContent = this.io.text;

    if (this.io.title) {
      document.documentElement.setAttribute('title', this.io.title);
      if (Zotero.isMac) {
        let elem = document.getElementById('infoTitle');
        elem.textContent = this.io.title;
        elem.style.marginBottom = '12px';
        elem.hidden = false;
      }
    }

    // Only Cancel + Accept on the toolkit button row. Extra actions render
    // in the content pane so labels never crush each other.
    var buttonList = ['cancel'];
    if (this.io.acceptLabel || this.io.checkboxLabel || this.io.confirmationText || !this.io.hideAccept) {
      buttonList.push('accept');
    }
    dialog.setAttribute('buttons', buttonList.join(','));
    dialog.buttons = buttonList.join(',');

    if (this.io.checkboxLabel) {
      var checkbox = document.getElementById('zotero-hardConfirmationDialog-checkbox');
      checkbox.hidden = false;
      checkbox.setAttribute('label', this.io.checkboxLabel);
      this.onCheckbox();
    }
    if (this.io.confirmationText) {
      let textbox = document.getElementById('zotero-hardConfirmationDialog-textbox');
      textbox.hidden = false;
      textbox.placeholder = this.io.confirmationText;
      textbox.focus();
      this.onKeyUp();
    }

    if (this.io.acceptLabel && buttonList.includes('accept')) {
      dialog.getButton('accept').label = this.io.acceptLabel;
      // Primary migrate path must not require the wipe checkbox
      if (!this.io.checkboxLabel && !this.io.confirmationText) {
        dialog.getButton('accept').disabled = false;
      }
    }

    var secondary = document.getElementById('obSecondaryActions');
    var moreBtn = document.getElementById('obBtnMoreInfo');
    var advancedBtn = document.getElementById('obBtnAdvanced');
    var showSecondary = Boolean(this.io.extra1Label || this.io.extra2Label);
    if (secondary) {
      secondary.hidden = !showSecondary;
    }
    if (moreBtn) {
      moreBtn.hidden = !this.io.extra2Label;
      if (this.io.extra2Label) {
        moreBtn.textContent = this.io.extra2Label;
      }
    }
    if (advancedBtn) {
      advancedBtn.hidden = !this.io.extra1Label;
      if (this.io.extra1Label) {
        advancedBtn.textContent = this.io.extra1Label;
      }
    }

    // Default focused / default button
    if (this.io.defaultButton && buttonList.includes(this.io.defaultButton)) {
      dialog.defaultButton = this.io.defaultButton;
    } else if (buttonList.includes('accept')) {
      dialog.defaultButton = 'accept';
    }

    try {
      document.documentElement.style.minWidth = "34em";
      document.documentElement.style.width = "38em";
      sizeToContent();
      window.resizeTo(Math.max(window.outerWidth, 520), Math.max(window.outerHeight, 280));
    }
    catch (e) {}
  },

  _updateAcceptEnabled: function () {
    var dialog = document.getElementById('commonDialog');
    var accept = dialog.getButton('accept');
    if (!accept) return;
    var ok = true;
    if (this.io.checkboxLabel) {
      ok = ok && document.getElementById('zotero-hardConfirmationDialog-checkbox').checked;
    }
    if (this.io.confirmationText) {
      ok = ok && (
        document.getElementById('zotero-hardConfirmationDialog-textbox').value == this.io.confirmationText
      );
    }
    accept.disabled = !ok;
  },

  onCheckbox: function (event) {
    this._updateAcceptEnabled();
  },

  onKeyUp: function (event) {
    this._updateAcceptEnabled();
  },

  onAccept: function () {
    this.io.accept = true;
  },

  onExtra1: function () {
    this.io.extra1 = true;
    try {
      document.getElementById('commonDialog').cancelDialog();
    }
    catch (e) {
      window.close();
    }
  },

  onExtra2: function () {
    this.io.extra2 = true;
    try {
      document.getElementById('commonDialog').cancelDialog();
    }
    catch (e) {
      window.close();
    }
  }
};
