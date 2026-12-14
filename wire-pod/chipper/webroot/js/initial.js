function checkLanguage() {
  fetch("/api/get_stt_info")
    .then((response) => response.json())
    .then((parsed) => {
      const sectionLanguage = document.getElementById("section-language");
      const languageSelection = document.getElementById("languageSelection");

      if (parsed.provider !== "vosk" && parsed.provider !== "whisper.cpp") {
        console.log("stt not vosk/whisper");
        sectionLanguage.style.display = "none";
        languageSelection.value = "en-US";
      } else {
        sectionLanguage.style.display = "block";
        console.log(parsed.language);
        languageSelection.value = "en-US";
      }
    });
}

function updateSetupStatus(statusString) {
  const setupStatus = document.getElementById("setup-status");
  setupStatus.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = statusString;
  setupStatus.appendChild(p);
}

function sendSetupInfo() {
  document.getElementById("config-options").style.display = "none";
  updateSetupStatus(t("initial.status_init"));

  const language = document.getElementById("languageSelection").value;
  const langData = { language };

  document.getElementById("languageSelectionDiv").style.display = "none";

  fetch("/api/set_stt_info", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(langData),
  })
    .then((response) => response.text())
    .then((response) => {
      if (response.includes("success")) {
        updateSetupStatus(t("initial.status_lang_success"));
        setConn();
      } else if (response.includes("downloading")) {
        updateSetupStatus(t("initial.status_downloading"));
        var interval = setInterval(() => {
          fetch("/api/get_download_status")
            .then((response) => response.text())
            .then((statusText) => {
              updateSetupStatus(translateServerText(statusText));
              if (statusText.includes("success")) {
                updateSetupStatus(t("initial.status_lang_success"));
                clearInterval(interval);
                setConn();
              } else if (statusText.includes("error")) {
                document.getElementById("config-options").style.display = "block";
                clearInterval(interval);
              } else if (statusText.includes("not downloading")) {
                updateSetupStatus(t("initial.status_init_download"));
              }
            });
        }, 500);
      } else if (response.includes("vosk")) {
        console.log(response)
        setConn();
      } else if (response.includes("error")) {
        updateSetupStatus(translateServerText(response));
        document.getElementById("config-options").style.display = "block";
      }
    });
}

function checkConn() {
  const connValue = document.getElementById("connSelection").value;
  document.getElementById("portViz").style.display = connValue === "ip" ? "block" : "none";
}

function setConn() {
  updateSetupStatus(t("initial.status_set_conn"));
  const connValue = document.getElementById("connSelection").value;
  let port = document.getElementById("portInput").value;
  port = port ? port : "443";
  const url = connValue === "ep" ? "/api-chipper/use_ep" : `/api-chipper/use_ip?port=${port}`;

  fetch(url)
    .then((response) => response.text())
    .then((response) => {
      if (response) {
        updateSetupStatus(t("initial.status_complete"));
        setTimeout(() => window.location.href = "/", 3000);
      } else {
        updateSetupStatus(t("initial.status_error"));
        document.getElementById("config-options").style.display = "block";
      }
    });
}

function directToIndex() {
  window.location.href = "/index.html";
}