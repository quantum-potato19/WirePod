(function () {
  var STORAGE_KEY = "wirepod_lang";
  var DEFAULT_LANG = "zh-CN";
  var SUPPORTED = ["zh-CN", "en"];

  function getSavedLang() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (e) {
      // ignore storage errors
    }
    return DEFAULT_LANG;
  }

  var currentLang = getSavedLang();

  function getDict(lang) {
    var locales = window.WIREPOD_LOCALES || {};
    return locales[lang] || locales["en"] || {};
  }

  function t(key, params) {
    var dict = getDict(currentLang);
    var fallback = getDict("en");
    var str = dict[key];
    if (str === undefined) {
      str = fallback[key];
    }
    if (str === undefined) {
      str = key;
    }
    if (params && typeof params === "object") {
      Object.keys(params).forEach(function (k) {
        str = str.split("{" + k + "}").join(String(params[k]));
      });
    }
    return str;
  }

  var EXACT_SERVER_MAP = {
    "done": "完成。",
    "success": "成功！",
    "not found": "未找到请求的资源。",
    "invalid request body": "请求参数格式无效。",
    "Intent added successfully.": "自定义指令添加成功！",
    "Intent edited successfully.": "自定义指令修改成功！",
    "Intent removed successfully.": "自定义指令已删除。",
    "you must create an intent first": "请先创建一个自定义指令。",
    "could not marshal custom intents": "序列化自定义指令失败。",
    "missing required field (name, description, utterances, and intent are required)": "缺少必填字段（名称、描述、触发短语和意图均为必填）。",
    "Changes successfully applied.": "设置已成功保存并生效！",
    "language not valid": "所选语音识别语言无效。",
    "downloading language model...": "正在下载语音模型...",
    "service must be vosk or whisper": "语音识别服务必须为 Vosk 或 Whisper。",
    "Language switched successfully.": "语音识别语言切换成功！",
    "not downloading": "未在下载",
    "Completed download": "下载完成",
    "Unpacking model...": "正在解压模型...",
    "Reloading voice processor": "正在重新加载语音处理器...",
    "Setting up SSH connection...": "正在建立 SSH 连接...",
    "Checking if device is a Vector...": "正在检查设备是否为 Vector...",
    "Checking if Vector is running CFW...": "正在检查 Vector 是否运行自定义固件...",
    "Getting new vic-cloud...": "正在获取新版 vic-cloud...",
    "Running initial commands before transfers (screen will go blank, this is normal)...": "正在传输前执行初始化命令（屏幕暂时熄灭属于正常现象）...",
    "Waiting a few seconds for filesystem syncing": "正在等待几秒钟以同步文件系统...",
    "Transferring bot setup script and certs...": "正在传输机器人配置脚本和证书...",
    "Transferring new vic-cloud...": "正在传输新版 vic-cloud...",
    "Generating new robot certificate (this may take a while)...": "正在生成新的机器人证书（可能需要一点时间）...",
    "incorrect pin": "配对码（PIN）不正确。",
    "error authenticating": "认证失败。",
    "error: must provide ip": "错误：必须提供 IP 地址。",
    "error: must have port": "错误：必须提供端口号。",
    "error: port is invalid": "错误：端口号无效。",
    "error: init ble first": "错误：请先初始化蓝牙（BLE）。",
    "error: BLE setup isn't supported on Android": "错误：Android 端暂不支持通过 BLE 直接配置。",
    "error: ota URL must be http": "错误：OTA 更新地址必须为 HTTP 协议。",
    "error: text is too long": "错误：文本过长。",
    "error: must start event stream": "错误：必须先启动事件流。",
    "error: bot returned no jdocs": "错误：机器人未返回 JDOCS 配置数据。",
    "no bots are authenticated": "当前没有已认证的机器人。",
    "Failed to trigger wake word": "触发唤醒词失败。"
  };

  function translateServerText(text) {
    if (text === null || text === undefined) {
      return "";
    }
    var raw = String(text);
    var trimmed = raw.trim();
    if (currentLang !== "zh-CN") {
      return raw;
    }
    if (EXACT_SERVER_MAP[trimmed] !== undefined) {
      return EXACT_SERVER_MAP[trimmed];
    }
    if (trimmed.indexOf("Model download status: ") === 0) {
      return "模型下载进度：" + trimmed.slice("Model download status: ".length);
    }
    if (trimmed.indexOf("OTA download progress: ") === 0) {
      return "OTA 下载进度：" + trimmed.slice("OTA download progress: ".length);
    }
    if (trimmed.indexOf("lua validation error: ") === 0) {
      return "Lua 脚本校验错误：" + trimmed.slice("lua validation error: ".length);
    }
    if (trimmed.indexOf("error saving intent: ") === 0) {
      return "保存指令出错：" + trimmed.slice("error saving intent: ".length);
    }
    if (trimmed.indexOf("error saving intents: ") === 0) {
      return "保存指令列表出错：" + trimmed.slice("error saving intents: ".length);
    }
    if (trimmed.indexOf("error downloading: ") === 0) {
      return "下载出错：" + trimmed.slice("error downloading: ".length);
    }
    if (trimmed.indexOf("error reinitializing ble: ") === 0) {
      return "重新初始化蓝牙失败：" + trimmed.slice("error reinitializing ble: ".length);
    }
    if (trimmed.indexOf("error communicating with github (ver): ") === 0) {
      return "从 GitHub 获取版本信息失败：" + trimmed.slice("error communicating with github (ver): ".length);
    }
    if (trimmed.indexOf("error communicating with github (commit): ") === 0) {
      return "从 GitHub 获取提交记录失败：" + trimmed.slice("error communicating with github (commit): ".length);
    }
    if (trimmed.indexOf("error: ") === 0) {
      return "错误：" + trimmed.slice("error: ".length);
    }
    if (trimmed.indexOf("Error: ") === 0) {
      return "错误：" + trimmed.slice("Error: ".length);
    }
    return raw;
  }

  function applyTranslations(root) {
    var scope = root || document;
    if (document.documentElement) {
      document.documentElement.lang = currentLang === "zh-CN" ? "zh-CN" : "en";
    }

    var titleEl = document.querySelector("title[data-i18n]");
    if (titleEl) {
      document.title = t(titleEl.getAttribute("data-i18n"));
    }

    scope.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (key) {
        el.textContent = t(key);
      }
    });

    scope.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (key) {
        el.innerHTML = t(key);
      }
    });

    scope.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (key) {
        el.setAttribute("placeholder", t(key));
      }
    });

    scope.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-title");
      if (key) {
        el.setAttribute("title", t(key));
      }
    });

    scope.querySelectorAll("[data-i18n-value]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-value");
      if (key) {
        el.value = t(key);
      }
    });

    updateSwitcherUI();
    syncSelectUI();
  }

  function syncSelectUI() {
    var langSelect = document.getElementById("ui-language-choose");
    if (langSelect && langSelect.value !== currentLang) {
      langSelect.value = currentLang;
    }
  }

  function updateSwitcherUI() {
    var switcher = document.getElementById("wirepod-lang-switcher");
    if (!switcher) {
      return;
    }
    var zhBtn = switcher.querySelector('[data-lang="zh-CN"]');
    var enBtn = switcher.querySelector('[data-lang="en"]');
    if (zhBtn) {
      zhBtn.classList.toggle("active", currentLang === "zh-CN");
      zhBtn.textContent = t("lang.zh");
    }
    if (enBtn) {
      enBtn.classList.toggle("active", currentLang === "en");
      enBtn.textContent = t("lang.en");
    }
    switcher.title = t("lang.switch_title");
  }

  function injectSwitcher() {
    if (document.getElementById("wirepod-lang-switcher")) {
      updateSwitcherUI();
      return;
    }
    var host = document.getElementById("content") || document.body;
    if (!host) {
      return;
    }
    var wrap = document.createElement("div");
    wrap.id = "wirepod-lang-switcher";
    wrap.className = "lang-switcher";
    wrap.title = t("lang.switch_title");

    var zhBtn = document.createElement("button");
    zhBtn.type = "button";
    zhBtn.className = "lang-btn";
    zhBtn.setAttribute("data-lang", "zh-CN");
    zhBtn.textContent = t("lang.zh");
    zhBtn.onclick = function () {
      setLang("zh-CN");
    };

    var enBtn = document.createElement("button");
    enBtn.type = "button";
    enBtn.className = "lang-btn";
    enBtn.setAttribute("data-lang", "en");
    enBtn.textContent = t("lang.en");
    enBtn.onclick = function () {
      setLang("en");
    };

    wrap.appendChild(zhBtn);
    wrap.appendChild(enBtn);
    host.insertBefore(wrap, host.firstChild);
    updateSwitcherUI();
  }

  function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) {
      return;
    }
    if (currentLang === lang) {
      applyTranslations();
      return;
    }
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      // ignore storage errors
    }
    applyTranslations();
    window.dispatchEvent(new CustomEvent("wirepod:langchange", { detail: { lang: lang } }));
  }

  function toggleLang() {
    setLang(currentLang === "zh-CN" ? "en" : "zh-CN");
  }

  function getLang() {
    return currentLang;
  }

  window.t = t;
  window.translateServerText = translateServerText;
  window.applyTranslations = applyTranslations;
  window.WirePodI18n = {
    getLang: getLang,
    setLang: setLang,
    toggleLang: toggleLang,
    t: t,
    translateServerText: translateServerText,
    applyTranslations: applyTranslations
  };

  function onReady() {
    injectSwitcher();
    applyTranslations();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();
