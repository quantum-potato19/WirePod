function updateSSHStatus(statusString) {
  setupStatus = document.getElementById("oskrSetupProgress");
  setupStatus.innerHTML = "";
  setupStatusP = document.createElement("p");
  setupStatusP.textContent = statusString;
  setupStatus.appendChild(setupStatusP);
}

function doSSHSetup() {
  const ip = document.getElementById("sshIp").value.trim();
  const key = document.getElementById("sshKeyFile").files[0];

  if (ip) {
    const formData = new FormData();
    if (key) {
      formData.append("key", key);
    }
    formData.append("ip", ip);

    fetch("/api-ssh/setup", {
      method: "POST",
      body: formData,
    })
      .then((response) => response.text())
      .then((response) => {
        if (response.includes("running")) {
          document.getElementById("oskrSetup").style.display = "none";
          updateSSHSetup();
          return;
        } else {
          updateSSHStatus(translateServerText(response));
        }
      });
  } else {
    updateSSHStatus(t("ssh.enter_ip"));
  }
}

function updateSSHSetup() {
  interval = setInterval(function () {
    fetch("/api-ssh/get_setup_status")
      .then((response) => response.text())
      .then((response) => {
        statusText = response;
        if (response.includes("done")) {
          updateSSHStatus(t("ssh.complete"));
          document.getElementById("oskrSetup").style.display = "block";
          clearInterval(interval);
        } else if (response.includes("ssh key rejected")) {
          updateSSHStatus(t("ssh.key_rejected"));
          document.getElementById("sshKeyEntry").style.display = "block";
          document.getElementById("oskrSetup").style.display = "block";
          clearInterval(interval);
        } else if (response.includes("error")) {
          resp = translateServerText(response);
          if (response.includes("no route to host")) {
            resp = t("ssh.no_route");
          }
          updateSSHStatus(resp);
          clearInterval(interval);
          document.getElementById("oskrSetup").style.display = "block";
          return;
        } else if (response.includes("not running")) {
          updateSSHStatus(t("ssh.initiating"));
        } else {
          updateSSHStatus(translateServerText(response));
        }
      });
  }, 500);
}
