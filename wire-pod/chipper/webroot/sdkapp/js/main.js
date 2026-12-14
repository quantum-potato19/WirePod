var colorPicker = new iro.ColorPicker("#picker", {
  width: 250,
  layout: [
    {
      component: iro.ui.Wheel,
    },
  ],
});

var stimRunning = false;

var urlParams = new URLSearchParams(window.location.search);
esn = urlParams.get("serial");

var client = new HttpClient();
getCurrentSettings();

function revealSdkActions() {
  var x = document.getElementById("sdkActions");
  x.style.display = "block";
}

const stimChart = document.getElementById("stimChart");
let myChart = new Chart(stimChart, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: t("sdk.stim_heading"),
        data: [],
        //backgroundColor: 'rgba(255, 99, 132, 0.2)',
        backgroundColor: "rgba(51, 237, 109, 1)",
        borderColor: "rgba(51, 237, 109, 1)",
        borderWidth: 1,
      },
    ],
  },
  options: {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        min: 0.0,
        max: 1.0,
      },
    },
  },
});

let stimTimer = null;

function postQuiet(formURL) {
  fetch(formURL + (formURL.includes("?") ? "&" : "?") + "serial=" + esn, {
    method: "POST",
    keepalive: true,
  }).catch(() => {});
}

function startStim() {
  stopStim();
  let stimData = [];
  let inFlight = false;
  stimRunning = true;
  postQuiet("/api-sdk/begin_event_stream");
  stimTimer = setInterval(() => {
    if (inFlight) {
      return;
    }
    inFlight = true;
    fetch("/api-sdk/get_stim_status?serial=" + esn)
      .then((response) => response.json())
      .then((data) => {
        if (!stimRunning) {
          return;
        }
        stimData.push(data);
        if (stimData.length > 12) {
          stimData.shift();
        }
        myChart.data.labels = stimData.map(() => " ");
        myChart.data.datasets[0].data = stimData.slice();
        myChart.update();
      })
      .catch(() => {})
      .finally(() => {
        inFlight = false;
      });
  }, 500);
}

function stopStim() {
  if (stimTimer !== null) {
    clearInterval(stimTimer);
    stimTimer = null;
  }
  if (stimRunning) {
    stimRunning = false;
    postQuiet("/api-sdk/stop_event_stream");
  }
}

const sectionHooks = {
  "section-stim": { enter: startStim, leave: stopStim },
};

let currentSection = null;

function showSection(id) {
  const target = document.getElementById(id);
  if (!target) {
    return;
  }
  const changed = currentSection !== id;
  const prev = sectionHooks[currentSection];
  if (changed && prev && prev.leave) {
    prev.leave();
  }
  var headings = document.getElementsByClassName("toggleable-section");
  for (var i = 0; i < headings.length; i++) {
    headings[i].style.display = "none";
  }
  target.style.display = "block";
  try {
    updateColor(id);
  } catch (e) {
    console.error(e);
  }
  currentSection = id;
  const next = sectionHooks[id];
  if (changed && next && next.enter) {
    next.enter();
  }
}

window.addEventListener("pagehide", stopStim);

function sendForm(formURL) {
  let xhr = new XMLHttpRequest();
  if (formURL.includes("?")) {
    formURL = formURL + "&serial=" + esn;
  } else {
    formURL = formURL + "?serial=" + esn;
  }
  xhr.open("POST", formURL);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.send();
  xhr.onload = function () {
    getCurrentSettings();
  };
}

function getPhotos() {
  photoSection = document.getElementById("photoSection");
  let xhr = new XMLHttpRequest();
  xhr.open("POST", "/api-sdk/get_image_ids?serial=" + esn);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.send();
  xhr.onload = function () {
    photoSection.innerHTML = "";
    if (xhr.response == "null") {
      var noPhotos = document.createElement("p");
      noPhotos.setAttribute("data-i18n", "sdk.photos_empty");
      noPhotos.textContent = t("sdk.photos_empty");
      photoSection.appendChild(noPhotos);
      return;
    }
    imageIds = JSON.parse(xhr.response);
    for (var i = 0; i < imageIds.length; i++) {
      imgId = imageIds[i];
      var thumb = document.createElement("div");
      var thumbLink = document.createElement("a");
      var thumbPic = document.createElement("img");
      var thumbDelete = document.createElement("button");
      thumbPic.src = "/api-sdk/get_image_thumb?serial=" + esn + "&id=" + imgId;
      //thumb.classList = "center"
      thumbLink.classList = "center";
      thumbDelete.classList = "center";
      thumbLink.href = "/api-sdk/get_image?serial=" + esn + "&id=" + imgId;
      thumbLink.appendChild(thumbPic);
      thumbDelete.onclick = function () {
        deletePhoto(imgId);
      };
      thumbDelete.setAttribute("data-i18n", "common.delete");
      thumbDelete.textContent = t("common.delete");
      thumb.appendChild(thumbLink);
      thumb.appendChild(thumbDelete);
      photoSection.appendChild(thumb);
    }
  };
}

function deletePhoto(id) {
  if (confirm(t("common.confirm_are_you_sure"))) {
    // run code here
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "/api-sdk/delete_image?serial=" + esn + "&id=" + id);
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
    xhr.send();
    xhr.onload = function () {
      getPhotos();
    };
  }
}

function goToControlPage() {
  window.location.href = "./control.html?serial=" + esn;
}

function sendLocation() {
  locationInput = document.getElementById("locationInput").value;
  if (locationInput == "") {
    alert(t("sdk.location_blank"));
    return;
  }
  let xhr = new XMLHttpRequest();
  xhr.open(
    "POST",
    "/api-sdk/location?serial=" + esn + "&location=" + locationInput
  );
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.send();
  xhr.onload = function () {
    getCurrentSettings();
  };
}

function sendTimeZone() {
  timezone = document.getElementById("tzInput").value;
  if (timezone == "") {
    alert(t("sdk.tz_blank"));
    return;
  }
  let xhr = new XMLHttpRequest();
  xhr.open("POST", "/api-sdk/timezone?serial=" + esn + "&timezone=" + timezone);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.send();
  xhr.onload = function () {
    getCurrentSettings();
  };
}

function sendCustomColor() {
  var pickerHue = colorPicker.color.hue;
  var pickerSat = colorPicker.color.saturation;
  var sendHue = pickerHue / 360;
  var sendHue = sendHue.toFixed(3);
  var sendSat = pickerSat / 100;
  var sendSat = sendSat.toFixed(3);
  let data = "hue=" + sendHue + "&" + "sat=" + sendSat;
  let xhr = new XMLHttpRequest();
  xhr.open("POST", "/api-sdk/custom_eye_color?serial=" + esn);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.send(data);
  xhr.onload = function () {
    getCurrentSettings();
  };
}

var lastRobotStats = null;
var lastLocationSetting = "";
var lastTimezoneSetting = "";

function renderRobotStats(jdocthing) {
  if (!jdocthing) {
    return;
  }
  lastRobotStats = jdocthing;
  var jdocSecs = jdocthing["Alive.seconds"];
  var secondsInADay = 24 * 60 * 60; // Total seconds in a day
  var jdocDays = Math.round(jdocSecs / secondsInADay);
  var jdocTrigger = jdocthing["BStat.ReactedToTriggerWord"];
  var featuresUsed = jdocthing["FeatureType.Utility"];
  var petMs = jdocthing["Pet.ms"];
  var cmMoved = jdocthing["Stim.CumlPosDelta"];

  var s1 = document.getElementById("statsSection");
  s1.innerHTML = "";
  var s1p1 = document.createElement("p");
  s1p1.textContent = t("sdk.stats_days", { val: jdocDays });
  var s1p2 = document.createElement("p");
  s1p2.textContent = t("sdk.stats_triggers", { val: jdocTrigger });
  var s1p3 = document.createElement("p");
  s1p3.textContent = t("sdk.stats_utility", { val: featuresUsed });
  var s1p4 = document.createElement("p");
  s1p4.textContent = t("sdk.stats_petted", { val: Math.round(petMs / 1000) });
  var s1p5 = document.createElement("p");
  s1p5.textContent = t("sdk.stats_distance", { val: Math.round(cmMoved / 100) });
  s1.appendChild(s1p1);
  s1.appendChild(s1p2);
  s1.appendChild(s1p3);
  s1.appendChild(s1p4);
  s1.appendChild(s1p5);
}

function updateStats() {
  let xhr = new XMLHttpRequest();
  xhr.open("POST", "/api-sdk/get_robot_stats?serial=" + esn);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.setRequestHeader("Cache-Control", "no-cache, no-store, max-age=0");
  xhr.responseType = "json";
  xhr.send();
  xhr.onload = function () {
    var statsJson = JSON.stringify(xhr.response);
    var jdocthing = JSON.parse(statsJson);
    renderRobotStats(jdocthing);
  };
}

function getCurrentSettings() {
  updateStats();
  let xhr = new XMLHttpRequest();
  xhr.open("POST", "/api-sdk/get_sdk_settings?serial=" + esn);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
  xhr.setRequestHeader("Cache-Control", "no-cache, no-store, max-age=0");
  xhr.responseType = "json";
  xhr.send();
  xhr.onload = function () {
    var jdocSdkSettingsResponse1 = JSON.stringify(xhr.response);
    jdocSdk = JSON.parse(jdocSdkSettingsResponse1);
    let xhr2 = new XMLHttpRequest();
    if (jdocSdk["custom_eye_color"]) {
      var customECE = jdocSdk["custom_eye_color"]["enabled"];
      var customECH = jdocSdk["custom_eye_color"]["hue"];
      var customECS = jdocSdk["custom_eye_color"]["saturation"];
    }
    eyeColorS = jdocSdk["eye_color"];
    var volumeS = jdocSdk["master_volume"];
    var localeS = jdocSdk["locale"];
    var timeSetS = jdocSdk["clock_24_hour"];
    var tempFormatS = jdocSdk["temp_is_fahrenheit"];
    var buttonS = jdocSdk["button_wakeword"];
    var location = jdocSdk["default_location"];
    var timezone = jdocSdk["time_zone"];
    if (jdocSdk["custom_eye_color"]) {
      if (`${customECE}` == "true") {
        var setHue = customECH * 360;
        var setHue = setHue.toFixed(3);
        var setSat = customECS * 100;
        var setSat = setSat.toFixed(3);
        colorPicker.color.hsl = { h: setHue, s: setSat, l: 50 };
        var eyeColorT = "Custom";
      } else {
        if (`${eyeColorS}` == 0) {
          eyeColorT = "Teal";
        } else if (`${eyeColorS}` == 1) {
          eyeColorT = "Orange";
        } else if (`${eyeColorS}` == 2) {
          eyeColorT = "Yellow";
        } else if (`${eyeColorS}` == 3) {
          eyeColorT = "Lime Green";
        } else if (`${eyeColorS}` == 4) {
          eyeColorT = "Azure Blue";
        } else if (`${eyeColorS}` == 5) {
          eyeColorT = "Purple";
        } else if (`${eyeColorS}` == 6) {
          eyeColorT = "Other Green";
        } else {
          eyeColorT = "none";
        }
      }
    } else {
      if (`${eyeColorS}` == 0) {
        eyeColorT = "Teal";
      } else if (`${eyeColorS}` == 1) {
        eyeColorT = "Orange";
      } else if (`${eyeColorS}` == 2) {
        eyeColorT = "Yellow";
      } else if (`${eyeColorS}` == 3) {
        eyeColorT = "Lime Green";
      } else if (`${eyeColorS}` == 4) {
        eyeColorT = "Azure Blue";
      } else if (`${eyeColorS}` == 5) {
        eyeColorT = "Purple";
      } else if (`${eyeColorS}` == 6) {
        eyeColorT = "Other Green";
      } else {
        eyeColorT = "none";
      }
    }
    if (`${volumeS}` == 0) {
      var volumeT = "Mute";
    } else if (`${volumeS}` == 1) {
      var volumeT = "Low";
    } else if (`${volumeS}` == 2) {
      var volumeT = "Medium Low";
    } else if (`${volumeS}` == 3) {
      var volumeT = "Medium";
    } else if (`${volumeS}` == 4) {
      var volumeT = "Medium High";
    } else if (`${volumeS}` == 5) {
      var volumeT = "High";
    } else {
      var volumeT = "none";
    }
    if (`${timeSetS}` == "false") {
      var timeSetT = "12 Hour";
    } else {
      var timeSetT = "24 Hour";
    }
    if (`${tempFormatS}` == "true") {
      var tempFormatT = "Fahrenheit";
    } else {
      var tempFormatT = "Celsius";
    }
    if (`${buttonS}` == 0) {
      var buttonT = "Hey Vector";
    } else {
      var buttonT = "Alexa";
    }

    var s1 = document.getElementById("currentVolume");
    const s1P = document.createElement("p");
    document.getElementById(volumeT).checked = true;

    var s2 = document.getElementById("currentEyeColor");
    const s2P = document.createElement("p");
    if (eyeColorT != "none" && eyeColorT != "Custom") {
      document.getElementById(eyeColorT).checked = true;
    }

    var s3 = document.getElementById("currentLocale");
    const s3P = document.createElement("p");
    document.getElementById(localeS).checked = true;

    var s4 = document.getElementById("currentTimeSet");
    const s4P = document.createElement("p");
    document.getElementById(timeSetT).checked = true;

    var s5 = document.getElementById("currentTempFormat");
    const s5P = document.createElement("p");
    document.getElementById(tempFormatT).checked = true;

    var s6 = document.getElementById("currentButton");
    const s6P = document.createElement("p");
    document.getElementById(buttonT).checked = true;

    lastLocationSetting = location;
    var s10 = document.getElementById("currentLocation");
    const s10P = document.createElement("p");
    s10P.textContent = t("sdk.location_current", { val: `${location}` });
    document.getElementById("locationInput").placeholder = `${location}`;
    s10.innerHTML = "";
    s10.appendChild(s10P);

    lastTimezoneSetting = timezone;
    var s11 = document.getElementById("currentTimeZone");
    const s11P = document.createElement("p");
    s11P.textContent = t("sdk.tz_current", { val: `${timezone}` });
    document.getElementById("tzInput").value = `${timezone}`;
    s11.innerHTML = "";
    s11.appendChild(s11P);
  };
}

window.addEventListener("wirepod:langchange", function () {
  if (typeof myChart !== "undefined" && myChart && myChart.data && myChart.data.datasets[0]) {
    myChart.data.datasets[0].label = t("sdk.stim_heading");
    myChart.update();
  }
  if (lastRobotStats) {
    renderRobotStats(lastRobotStats);
  }
  var s10 = document.getElementById("currentLocation");
  if (s10 && lastLocationSetting) {
    const p = document.createElement("p");
    p.textContent = t("sdk.location_current", { val: lastLocationSetting });
    s10.innerHTML = "";
    s10.appendChild(p);
  }
  var s11 = document.getElementById("currentTimeZone");
  if (s11 && lastTimezoneSetting) {
    const p = document.createElement("p");
    p.textContent = t("sdk.tz_current", { val: lastTimezoneSetting });
    s11.innerHTML = "";
    s11.appendChild(p);
  }
});

renderBotStatus(esn);