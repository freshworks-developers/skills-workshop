(function() {
  app.initialized().then(function(client) {
    client.events.on("app.activated", function() {
      renderSidebar();
    });
    renderSidebar();
  });

  function renderSidebar() {
    const root = document.getElementById("sidebar-compact");
    if (!root) return;
    root.innerHTML = "";

    const ticketId = "4821";
    const key = "sidebar-action-" + ticketId;
    const savedAction = sessionStorage.getItem(key) || "reply";

    const card = document.createElement("fw-card");
    const title = document.createElement("h3");
    title.textContent = "Quick actions";
    card.appendChild(title);

    const ticketText = document.createElement("p");
    ticketText.textContent = "Dummy ticket #" + ticketId;
    card.appendChild(ticketText);

    const select = document.createElement("fw-select");
    select.setAttribute("label", "Action");
    select.innerHTML = ""
      + "<fw-select-option value=\"reply\">Reply customer</fw-select-option>"
      + "<fw-select-option value=\"escalate\">Escalate</fw-select-option>"
      + "<fw-select-option value=\"followup\">Set follow-up</fw-select-option>";
    select.value = savedAction;
    card.appendChild(select);

    const actions = document.createElement("div");
    actions.className = "sidebar-actions-row";
    const applyBtn = document.createElement("fw-button");
    applyBtn.setAttribute("color", "primary");
    applyBtn.textContent = "Apply";
    const resetBtn = document.createElement("fw-button");
    resetBtn.setAttribute("color", "secondary");
    resetBtn.textContent = "Reset";
    actions.appendChild(applyBtn);
    actions.appendChild(resetBtn);
    card.appendChild(actions);

    const status = document.createElement("p");
    status.className = "muted";
    status.textContent = "Last action: " + humanizeAction(savedAction);
    card.appendChild(status);

    root.appendChild(card);

    applyBtn.addEventListener("fwClick", function() {
      const current = select.value || "reply";
      sessionStorage.setItem(key, current);
      status.textContent = "Last action: " + humanizeAction(current) + " (saved)";
    });

    resetBtn.addEventListener("fwClick", function() {
      select.value = "reply";
      sessionStorage.removeItem(key);
      status.textContent = "Last action: Reply customer";
    });
  }

  function humanizeAction(action) {
    if (action === "escalate") return "Escalate";
    if (action === "followup") return "Set follow-up";
    return "Reply customer";
  }
})();
