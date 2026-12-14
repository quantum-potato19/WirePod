const vectorEpodSetup = "https://wp.pvic.xyz";
let authEl = document.getElementById("botAuth");
let statusP = document.createElement("p");
let OTAUpdating = false;
let scanFailures = 0;
const maxScanFailures = 3;

const externalSetup = document.createElement("a");
externalSetup.href = vectorEpodSetup;
externalSetup.innerHTML = vectorEpodSetup;

function showBotAuth() {
  GetLog = false;
  toggleSections("section-botauth", "icon-BotAuth");
  checkBLECapability();
}

function toggleSections(showSection, icon) {
  const sections = ["section-intents", "section-log", "section-botauth", "section-version", "section-uicustomizer"];
  sections.forEach((section) => (document.getElementById(section).style.display = "none"));
  document.getElementById(showSection).style.display = "block";
  updateColor(icon);
}

function setBLEUsable(usable) {
  document.getElementById("bleDesc").style.display = usable ? "" : "none";
  document.getElementById("oskrSection").style.display = usable ? "none" : "block";
  document.getElementById("legacySetup").style.display = usable ? "block" : "none";
}

function useLegacySetup() {
  OTAUpdating = false;
  document.getElementById("disconnectButton").innerHTML = "";
  setBLEUsable(false);
  showExternalSetupInstructions("");
  fetch("/api-ble/stop_ota").catch(() => {}).then(() => fetch("/api-ble/disconnect")).catch(() => {});
}

function checkBLECapability() {
  updateAuthel(t("ble.checking"));
  fetch("/api-ble/init")
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("success")) {
        setBLEUsable(true);
        beginBLESetup();
      } else {
        setBLEUsable(false);
        showExternalSetupInstructions(response);
      }
    }).catch(() => {
      setBLEUsable(false);
      showExternalSetupInstructions("");
    });
}

function showExternalSetupInstructions(reason = "") {
  authEl.innerHTML = `
    <p data-i18n="ble.ext_desc">${t("ble.ext_desc")}</p>
    <a href="${vectorEpodSetup}" target="_blank">${vectorEpodSetup}</a>
    <br>
    <small class="desc" data-i18n="ble.ext_oskr_note">${t("ble.ext_oskr_note")}</small>
  `;
  if (reason.includes("turned off")) {
    const p = document.createElement("p");
    p.setAttribute("data-i18n", "ble.bt_off");
    p.textContent = t("ble.bt_off");
    authEl.prepend(p);
  }
  const retry = document.createElement("button");
  retry.className = "small-button";
  retry.setAttribute("data-i18n", "ble.retry");
  retry.textContent = t("ble.retry");
  retry.onclick = checkBLECapability;
  authEl.appendChild(document.createElement("br"));
  authEl.appendChild(retry);
}

function beginBLESetup() {
  authEl.innerHTML = `
    <p data-i18n="ble.step1">${t("ble.step1")}</p>
    <p data-i18n="ble.step2">${t("ble.step2")}</p>
    <p data-i18n="ble.step3">${t("ble.step3")}</p>
    <button onclick="scanRobots(false)" data-i18n="ble.begin_scan">${t("ble.begin_scan")}</button>
  `;
}

function reInitBLE() {
  return fetch("/api-ble/disconnect")
    .catch(() => {})
    .then(() => fetch("/api-ble/init"))
    .then((response) => response.text())
    .catch(() => "")
    .then((response) => {
      if (response.includes("success")) {
        return;
      }
      setBLEUsable(false);
      showExternalSetupInstructions(response);
      return new Promise(() => {});
    });
}

function scanRobots(returning) {
  const disconnectButtonDiv = document.getElementById("disconnectButton");
  disconnectButtonDiv.innerHTML = `
    <button class="small-button" onclick="disconnect()" data-i18n="ble.disconnect">${t("ble.disconnect")}</button>
  `;
  updateAuthel(t("ble.scanning"));
  fetch("/api-ble/scan", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" } })
    .then((response) => response.json())
    .then((parsed) => {
      scanFailures = 0;
      const buttonsDiv = document.createElement("div");
      parsed.forEach((robot) => {
        const button = document.createElement("button");
        button.textContent = robot.name;
        button.onclick = () => connectRobot(robot.id);
        buttonsDiv.appendChild(button);
      });

      const rescanButton = document.createElement("button");
      rescanButton.className = "small-button";
      rescanButton.setAttribute("data-i18n", "ble.rescan");
      rescanButton.textContent = t("ble.rescan");
      rescanButton.onclick = () => {
        updateAuthel(t("ble.reinit_scan"));
        reInitBLE().then(() => scanRobots(false));
      };

      if (parsed.length === 0) {
        updateAuthel(t("ble.no_robots"));
      } else if (returning) {
        updateAuthel(t("ble.wrong_pin_select"));
      } else {
        updateAuthel(t("ble.select_robot"));
      }
      authEl.appendChild(buttonsDiv);
      authEl.appendChild(rescanButton);
    }).catch(() => {
      scanFailures++;
      if (scanFailures >= maxScanFailures) {
        scanFailures = 0;
        showBLEError(t("ble.scan_failed_many"));
        return;
      }
      updateAuthel(t("ble.scan_error_retry"));
      reInitBLE().then(() => scanRobots(false));
    });
}

function showBLEError(msg) {
  updateAuthel(msg);
  const retry = document.createElement("button");
  retry.setAttribute("data-i18n", "ble.start_over");
  retry.textContent = t("ble.start_over");
  retry.onclick = () => {
    updateAuthel(t("ble.starting_bt"));
    reInitBLE().then(() => checkBLECapability());
  };
  authEl.appendChild(retry);
}

function disconnect() {
  authEl.innerHTML = t("ble.disconnecting");
  OTAUpdating = false;
  fetch("/api-ble/stop_ota").then(() => fetch("/api-ble/disconnect").then(() => checkBLECapability())).catch(() => checkBLECapability());
}

function connectRobot(id) {
  updateAuthel(t("ble.connecting"));
  fetch(`/api-ble/connect?id=${id}`)
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("success")) {
        createPinEntry();
      } else {
        alert(t("ble.connect_error_alert"));
        updateAuthel(t("ble.resetting"));
        setTimeout(checkBLECapability, 3000);
      }
    }).catch(() => {
      alert(t("ble.connect_error_alert"));
      updateAuthel(t("ble.resetting"));
      setTimeout(checkBLECapability, 3000);
    })
}

function createPinEntry() {
  authEl.innerHTML = `
    <p data-i18n="ble.enter_pin">${t("ble.enter_pin")}</p>
    <input type="text" id="pinEntry" class="pin-input" placeholder="${t("ble.pin_placeholder")}" data-i18n-placeholder="ble.pin_placeholder" maxlength="6" inputmode="numeric" autocomplete="off">
    <br>
    <button onclick="sendPin()" data-i18n="ble.send_pin">${t("ble.send_pin")}</button>
  `;
}

function sendPin() {
  const pin = document.getElementById("pinEntry").value;
  updateAuthel(t("ble.sending_pin"));
  fetch("/api-ble/send_pin?pin=" + encodeURIComponent(pin))
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("incorrect pin") || response.includes("length of pin")) {
        updateAuthel(t("ble.wrong_pin_retry"));
        reInitBLE().then(() => scanRobots(true));
      } else {
        wifiCheck();
      }
    }).catch(() => {
      updateAuthel(t("ble.error_pin_retry"));
      reInitBLE().then(() => scanRobots(true));
    });
}

function wifiCheck() {
  fetch("/api-ble/get_wifi_status")
    .then((response) => response.text())
    .then((response) => {
      if (response === "1") {
        whatToDo();
      } else {
        scanWifi();
      }
    }).catch(() => {
      updateAuthel(t("ble.error_wifi_status"));
      reInitBLE().then(() => scanRobots(true));
    });
}

let wifiNetworks = [];

function scanWifi() {
  updateAuthel(t("ble.scanning_wifi"));
  fetch("/api-ble/scan_wifi")
    .then((response) => response.json())
    .then((networks) => {
      const seen = new Set();
      wifiNetworks = networks.filter((n) => {
        if (!n.ssid || seen.has(n.ssid)) {
          return false;
        }
        seen.add(n.ssid);
        return true;
      });
      showWifiForm("");
    }).catch(() => {
      updateAuthel(t("ble.error_scan_wifi"));
      reInitBLE().then(() => scanRobots(true));
    });
}

function showWifiForm(selectedSsid) {
  if (wifiNetworks.length === 0) {
    updateAuthel(t("ble.no_wifi"));
  } else {
    updateAuthel(t("ble.select_wifi"));
  }
  const select = document.createElement("select");
  wifiNetworks.forEach((network, i) => {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = network.ssid + (network.authtype === 0 ? t("ble.wifi_open") : "");
    if (network.ssid === selectedSsid) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });
  const pass = document.createElement("input");
  pass.type = "text";
  pass.id = "passEntry";
  pass.setAttribute("data-i18n-placeholder", "ble.wifi_password_placeholder");
  pass.placeholder = t("ble.wifi_password_placeholder");
  const connectButton = document.createElement("button");
  connectButton.setAttribute("data-i18n", "ble.connect_wifi_btn");
  connectButton.textContent = t("ble.connect_wifi_btn");
  const rescan = document.createElement("button");
  rescan.className = "small-button";
  rescan.setAttribute("data-i18n", "ble.scan_again_btn");
  rescan.textContent = t("ble.scan_again_btn");
  rescan.onclick = scanWifi;

  const syncPass = () => {
    const network = wifiNetworks[select.value];
    pass.style.display = network && network.authtype === 0 ? "none" : "";
  };
  select.onchange = syncPass;
  syncPass();
  connectButton.onclick = () => {
    const network = wifiNetworks[select.value];
    if (!network) {
      return;
    }
    connectWifi(network.ssid, network.authtype, network.authtype === 0 ? "" : pass.value);
  };

  if (wifiNetworks.length > 0) {
    authEl.appendChild(select);
    authEl.appendChild(document.createElement("br"));
    authEl.appendChild(pass);
    authEl.appendChild(document.createElement("br"));
    authEl.appendChild(connectButton);
    authEl.appendChild(document.createElement("br"));
  }
  authEl.appendChild(rescan);
}

function connectWifi(ssid, authtype, password) {
  updateAuthel(t("ble.connecting_wifi"));
  fetch(`/api-ble/connect_wifi?ssid=${encodeURIComponent(ssid)}&password=${encodeURIComponent(password)}&authType=${encodeURIComponent(authtype)}`)
    .then((response) => response.text())
    .then((response) => {
      if (!response.includes("255")) {
        alert(t("ble.wifi_wrong_password"));
        showWifiForm(ssid);
      } else {
        whatToDo();
      }
    }).catch(() => {
      updateAuthel(t("ble.error_connect_wifi"));
      reInitBLE().then(() => scanRobots(true));
    });
}

function whatToDo() {
  fetch("/api-ble/get_robot_status")
    .then((response) => response.text())
    .then((response) => {
      switch (response) {
        case "in_recovery_prod":
          doOTA("http://anki2.ca:81/otas/Anki/prod/2.0.1.6086ep.ota");
          break;
        case "in_recovery_dev":
          doOTA("http://ota.pvic.xyz/vic/latest/dev.ota");
          break;
        case "in_firmware_nonep":
          showRecoveryInstructions();
          break;
        case "in_firmware_dev":
          showDevSSHSetup();
          break;
        case "in_firmware_dev_ready":
        case "in_firmware_ep":
          showAuthButton();
          break;
        default:
          showBLEError(t("ble.status_unknown_with", { status: response }));
      }
    }).catch(() => {
      showBLEError(t("ble.status_unknown"));
    });
}

function showRecoveryInstructions() {
  authEl.innerHTML = `
    <p data-i18n="ble.step1">${t("ble.step1")}</p>
    <p data-i18n="ble.recovery_step2">${t("ble.recovery_step2")}</p>
    <p data-i18n="ble.step3">${t("ble.step3")}</p>
    <button onclick="scanRobots(false)" data-i18n="ble.begin_scan">${t("ble.begin_scan")}</button>
  `;
  alert(t("ble.recovery_alert"));
}

let devSSHIP = "";

function showDevSSHSetup() {
  updateAuthel(t("ble.dev_ssh_prompt"));
  const go = document.createElement("button");
  go.setAttribute("data-i18n", "auth.setup_bot_btn");
  go.textContent = t("auth.setup_bot_btn");
  go.onclick = devSSHSetup;
  const skip = document.createElement("button");
  skip.className = "small-button";
  skip.setAttribute("data-i18n", "ble.skip_setup");
  skip.textContent = t("ble.skip_setup");
  skip.onclick = showAuthButton;
  authEl.appendChild(go);
  authEl.appendChild(document.createElement("br"));
  authEl.appendChild(skip);
}

function devSSHSetup() {
  updateAuthel(t("ble.dev_ssh_starting"));
  fetch("/api-ble/dev_ssh_setup", { method: "POST" })
    .then((response) => response.text())
    .then((response) => {
      if (!response.startsWith("running")) {
        alert(translateServerText(response));
        showDevSSHSetup();
        return;
      }
      devSSHIP = response.slice("running".length).trim();
      document.getElementById("disconnectButton").innerHTML = "";
      pollDevSSHSetup();
    }).catch(() => {
      showBLEError(t("ble.err_start_ssh"));
    });
}

function showDevSSHKeyPrompt() {
  updateAuthel(t("ble.dev_ssh_key_prompt"));
  const keyInput = document.createElement("input");
  keyInput.type = "file";
  const go = document.createElement("button");
  go.setAttribute("data-i18n", "auth.setup_bot_btn");
  go.textContent = t("auth.setup_bot_btn");
  go.onclick = () => devSSHSetupWithKey(keyInput.files[0]);
  authEl.appendChild(keyInput);
  authEl.appendChild(document.createElement("br"));
  authEl.appendChild(go);
}

function devSSHSetupWithKey(key) {
  if (!key) {
    alert(t("ble.select_ssh_key_first"));
    return;
  }
  updateAuthel(t("ble.starting_ssh"));
  const formData = new FormData();
  formData.append("ip", devSSHIP);
  formData.append("key", key);
  fetch("/api-ssh/setup", { method: "POST", body: formData })
    .then((response) => response.text())
    .then((response) => {
      if (!response.includes("running")) {
        alert(translateServerText(response));
        showDevSSHKeyPrompt();
        return;
      }
      pollDevSSHSetup();
    }).catch(() => {
      showBLEError(t("ble.err_start_ssh"));
    });
}

function pollDevSSHSetup() {
  const interval = setInterval(() => {
    fetch("/api-ssh/get_setup_status")
      .then((response) => response.text())
      .then((response) => {
        if (response.includes("done")) {
          clearInterval(interval);
          showRepairAfterSSH();
        } else if (response.includes("ssh key rejected")) {
          clearInterval(interval);
          showDevSSHKeyPrompt();
        } else if (response.includes("error")) {
          clearInterval(interval);
          let msg = translateServerText(response);
          if (response.includes("no route to host") || response.includes("i/o timeout")) {
            msg = t("ble.ssh_no_route");
          }
          showBLEError(t("ble.ssh_failed", { msg: msg }));
        } else if (!response.includes("not running")) {
          updateAuthel(translateServerText(response));
        }
      });
  }, 1000);
}

function showRepairAfterSSH() {
  authEl.innerHTML = `
    <p data-i18n-html="ble.repair_phase1_html">${t("ble.repair_phase1_html")}</p>
    <p data-i18n="ble.repair_step1">${t("ble.repair_step1")}</p>
    <p data-i18n="ble.step2">${t("ble.step2")}</p>
    <p data-i18n="ble.step3">${t("ble.step3")}</p>
    <button onclick="updateAuthel(t('ble.starting_bt')); reInitBLE().then(() => scanRobots(false))" data-i18n="ble.begin_scan">${t("ble.begin_scan")}</button>
  `;
}

function showAuthButton() {
  authEl.innerHTML = `<button onclick="doAuth()" data-i18n="ble.auth_btn">${t("ble.auth_btn")}</button>`;
}

function doOTA(url) {
  updateAuthel(t("ble.starting_ota"));
  fetch("/api-ble/start_ota?url=" + encodeURIComponent(url))
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("success")) {
        OTAUpdating = true;
        const interval = setInterval(() => {
          fetch("/api-ble/get_ota_status")
            .then((otaResponse) => otaResponse.text())
            .then((otaResponse) => {
              updateAuthel(translateServerText(otaResponse));
              if (otaResponse.includes("complete")) {
                alert(t("ble.ota_complete_alert"));
                OTAUpdating = false;
                clearInterval(interval);
                checkBLECapability();
              } else if (otaResponse.includes("Error")) {
                OTAUpdating = false;
                clearInterval(interval);
                showBLEError(translateServerText(otaResponse));
              } else if (otaResponse.includes("stopped") || !OTAUpdating) {
                clearInterval(interval);
              }
            }).catch(() => {});
        }, 2000);
      } else {
        whatToDo();
      }
    }).catch(() => {
      showBLEError(t("ble.err_start_ota"));
    });
}

function updateAuthel(update) {
  authEl.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = update;
  authEl.appendChild(p);
}

function doAuth() {
  updateAuthel(t("ble.authenticating"));
  fetch("/api-ble/do_auth")
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("error")) {
        showAuthError();
      } else {
        doOnboard();
      }
    }).catch(() => {
      showAuthError();
    });
}

function showAuthError() {
  updateAuthel(t("ble.auth_failure"));
  const troubleshootingLink = document.createElement("a");
  troubleshootingLink.href = "https://github.com/kercre123/wire-pod/wiki/Troubleshooting#error-logging-in-the-bot-is-likely-unable-to-communicate-with-your-wire-pod-instance";
  troubleshootingLink.target = "_blank";
  troubleshootingLink.innerText = "https://github.com/kercre123/wire-pod/wiki/Troubleshooting";
  authEl.appendChild(document.createElement("br"));
  authEl.appendChild(troubleshootingLink);
}

function doOnboard() {
  updateAuthel(t("ble.onboarding"));
  fetch("/api-ble/onboard?with_anim=false").then((response) => response.text()).then((response) => {
    if (response.includes("error")) {
      showBLEError(t("ble.onboard_err_with", { msg: translateServerText(response) }));
      return;
    }
    document.getElementById("disconnectButton").innerHTML = "";
    updateAuthel(t("ble.setup_complete"));
    const back = document.createElement("button");
    back.className = "small-button";
    back.setAttribute("data-i18n", "ble.setup_another");
    back.textContent = t("ble.setup_another");
    back.onclick = checkBLECapability;
    authEl.appendChild(back);
  }).catch(() => {
    showBLEError(t("ble.onboard_err"));
  });
}
