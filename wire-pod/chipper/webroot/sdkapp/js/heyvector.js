async function triggerHeyVector() {
  const statusDiv = document.getElementById("heyVectorStatus");
  statusDiv.innerHTML = "";
  const p = document.createElement("p");
  p.setAttribute("data-i18n", "sdk.act_hv_triggering");
  p.textContent = t("sdk.act_hv_triggering");
  statusDiv.appendChild(p);
  
  try {
    const response = await fetch("/api-sdk/trigger_wake_word?serial=" + esn, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    if (!response.ok) {
      throw new Error("Failed to trigger wake word");
    }
    
    const result = await response.text();
    
    if (result.includes("success") || result.includes("ok")) {
      statusDiv.innerHTML = "";
      const okP = document.createElement("p");
      okP.style.color = "var(--fg-color)";
      okP.setAttribute("data-i18n", "sdk.act_hv_success");
      okP.textContent = t("sdk.act_hv_success");
      statusDiv.appendChild(okP);
    } else {
      throw new Error(result || "Unknown error");
    }
    
    setTimeout(() => {
      statusDiv.innerHTML = "";
    }, 5000);
    
  } catch (error) {
    console.error("Error triggering Hey Vector:");
    
    setTimeout(() => {
      statusDiv.innerHTML = "";
    }, 5000);
  }
}
