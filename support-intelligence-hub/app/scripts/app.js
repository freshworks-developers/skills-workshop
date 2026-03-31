(function() {
  const mockTickets = [
    { id: 1241, subject: "Refund failed for customer", team: "Billing", status: "open", priority: "high", trend: "up", assignee: "Ana", requester: "Priya T", slaRisk: true, sentiment: "Negative", createdAt: "2026-03-30" },
    { id: 1242, subject: "Shipment delayed in EU lane", team: "Logistics", status: "pending", priority: "medium", trend: "flat", assignee: "Marco", requester: "Jens M", slaRisk: true, sentiment: "Neutral", createdAt: "2026-03-28" },
    { id: 1243, subject: "Cannot apply discount coupon", team: "Billing", status: "resolved", priority: "low", trend: "down", assignee: "Ana", requester: "Leah K", slaRisk: false, sentiment: "Positive", createdAt: "2026-03-25" },
    { id: 1244, subject: "App crash on order history", team: "Technical", status: "open", priority: "high", trend: "up", assignee: "Dev", requester: "Raghav N", slaRisk: true, sentiment: "Negative", createdAt: "2026-03-31" },
    { id: 1245, subject: "Wrong size replacement requested", team: "Returns", status: "pending", priority: "medium", trend: "flat", assignee: "Mia", requester: "Sara B", slaRisk: false, sentiment: "Neutral", createdAt: "2026-03-27" },
    { id: 1246, subject: "Chargeback clarification needed", team: "Billing", status: "open", priority: "high", trend: "up", assignee: "Ana", requester: "Ken H", slaRisk: true, sentiment: "Negative", createdAt: "2026-03-29" }
  ];

  const trendRows = [
    { label: "Mon", open: 41, resolved: 22, backlog: 19 },
    { label: "Tue", open: 46, resolved: 21, backlog: 25 },
    { label: "Wed", open: 39, resolved: 30, backlog: 9 },
    { label: "Thu", open: 48, resolved: 27, backlog: 21 },
    { label: "Fri", open: 44, resolved: 28, backlog: 16 }
  ];

  const dashboardState = { mode: "ready", filters: { team: "all", status: "all", priority: "all", query: "", onlyRisk: false } };

  app.initialized().then(function(client) {
    client.events.on("app.activated", function() {
      showDashboard();
    });
  });

  function showDashboard() {
    toggleView("dashboard-view");
    bindDashboardEvents();
    renderDashboard();
  }

  function toggleView(viewId) {
    ["dashboard-view"].forEach(function(id) {
      const view = document.getElementById(id);
      if (!view) return;
      view.classList.toggle("hidden", id !== viewId);
    });
  }

  function bindDashboardEvents() {
    const teamFilter = document.getElementById("team-filter");
    const statusFilter = document.getElementById("status-filter");
    const priorityFilter = document.getElementById("priority-filter");
    const searchFilter = document.getElementById("search-filter");
    const riskFilter = document.getElementById("show-only-breached");
    const simulateLoading = document.getElementById("simulate-loading");
    const simulateEmpty = document.getElementById("simulate-empty");
    const simulateError = document.getElementById("simulate-error");
    const clearState = document.getElementById("clear-state");

    if (!teamFilter.dataset.bound) {
      teamFilter.addEventListener("fwChange", function(event) {
        dashboardState.filters.team = event.detail.value || "all";
        dashboardState.mode = "ready";
        renderDashboard();
      });
      teamFilter.dataset.bound = "true";
    }

    if (!statusFilter.dataset.bound) {
      statusFilter.addEventListener("fwChange", function(event) {
        dashboardState.filters.status = event.detail.value || "all";
        dashboardState.mode = "ready";
        renderDashboard();
      });
      statusFilter.dataset.bound = "true";
    }

    if (!searchFilter.dataset.bound) {
      searchFilter.addEventListener("fwInput", function(event) {
        dashboardState.filters.query = (event.detail.value || "").toLowerCase();
        dashboardState.mode = "ready";
        renderDashboard();
      });
      searchFilter.dataset.bound = "true";
    }

    if (!priorityFilter.dataset.bound) {
      priorityFilter.addEventListener("fwChange", function(event) {
        dashboardState.filters.priority = event.detail.value || "all";
        dashboardState.mode = "ready";
        renderDashboard();
      });
      priorityFilter.dataset.bound = "true";
    }

    if (!riskFilter.dataset.bound) {
      riskFilter.addEventListener("fwChange", function(event) {
        dashboardState.filters.onlyRisk = Boolean(event.detail.checked);
        dashboardState.mode = "ready";
        renderDashboard();
      });
      riskFilter.dataset.bound = "true";
    }

    bindStateButton(simulateLoading, "loading");
    bindStateButton(simulateEmpty, "empty");
    bindStateButton(simulateError, "error");
    bindStateButton(clearState, "ready");
  }

  function bindStateButton(button, mode) {
    if (!button || button.dataset.bound) return;
    button.addEventListener("fwClick", function() {
      dashboardState.mode = mode;
      renderDashboard();
      if (mode === "error") showToast("error", "Simulated error state is active");
      if (mode === "ready") showToast("success", "Dashboard reset to live mock state");
    });
    button.dataset.bound = "true";
  }

  function renderDashboard() {
    const container = document.getElementById("dashboard-state");
    const overview = document.getElementById("overview-panel");
    const workload = document.getElementById("team-workload-panel");
    const slaPanel = document.getElementById("sla-panel");
    if (!container) return;
    clearNode(container);
    clearNode(overview);
    clearNode(workload);
    clearNode(slaPanel);

    if (dashboardState.mode === "loading") {
      container.appendChild(makeSkeletonCard("Loading metrics"));
      container.appendChild(makeSkeletonCard("Loading trends"));
      overview.appendChild(makeSkeletonCard("Loading overview"));
      workload.appendChild(makeSkeletonCard("Loading team workload"));
      slaPanel.appendChild(makeSkeletonCard("Loading SLA insights"));
      return;
    }

    if (dashboardState.mode === "error") {
      container.appendChild(makeInlineMessage("error", "Failed to load dashboard data. This is a simulated resilient fallback."));
      overview.appendChild(makeInlineMessage("error", "Overview data unavailable"));
      workload.appendChild(makeInlineMessage("error", "Workload data unavailable"));
      slaPanel.appendChild(makeInlineMessage("error", "SLA data unavailable"));
      return;
    }

    const filtered = getFilteredTickets();
    if (dashboardState.mode === "empty" || filtered.length === 0) {
      container.appendChild(makeInlineMessage("warning", "No tickets match current filters."));
      overview.appendChild(makeInlineMessage("warning", "No overview signals for current filters."));
      workload.appendChild(makeInlineMessage("warning", "No team workload to display."));
      slaPanel.appendChild(makeInlineMessage("warning", "No SLA data to display."));
      return;
    }

    container.appendChild(buildKpiGrid(filtered));
    container.appendChild(buildQueueHealthCard(filtered));
    container.appendChild(buildTicketDataTable(filtered));
    overview.appendChild(buildOverviewPanel(filtered));
    workload.appendChild(buildTeamWorkloadPanel(filtered));
    slaPanel.appendChild(buildSlaPanel(filtered));
  }

  function getFilteredTickets() {
    return mockTickets.filter(function(ticket) {
      const byTeam = dashboardState.filters.team === "all" || ticket.team === dashboardState.filters.team;
      const byStatus = dashboardState.filters.status === "all" || ticket.status === dashboardState.filters.status;
      const byPriority = dashboardState.filters.priority === "all" || ticket.priority === dashboardState.filters.priority;
      const byQuery = !dashboardState.filters.query || ticket.subject.toLowerCase().includes(dashboardState.filters.query);
      const byRisk = !dashboardState.filters.onlyRisk || ticket.slaRisk;
      return byTeam && byStatus && byPriority && byQuery && byRisk;
    });
  }

  function buildKpiGrid(filtered) {
    const wrapper = document.createElement("div");
    wrapper.className = "kpi-grid";
    const open = filtered.filter(function(t) { return t.status === "open"; }).length;
    const resolved = filtered.filter(function(t) { return t.status === "resolved"; }).length;
    const backlog = filtered.filter(function(t) { return t.status !== "resolved"; }).length;
    [
      { label: "Open tickets", value: open },
      { label: "Resolved tickets", value: resolved },
      { label: "Backlog", value: backlog }
    ].forEach(function(kpi) {
      const card = document.createElement("fw-card");
      const title = document.createElement("h3");
      title.textContent = kpi.label;
      const count = document.createElement("p");
      count.className = "kpi-value";
      count.textContent = String(kpi.value);
      const helperPill = document.createElement("fw-pill");
      helperPill.setAttribute("color", kpi.value > 2 ? "yellow" : "green");
      helperPill.textContent = kpi.value > 2 ? "Needs focus" : "Healthy";
      card.appendChild(title);
      card.appendChild(count);
      card.appendChild(helperPill);
      wrapper.appendChild(card);
    });
    return wrapper;
  }

  function buildQueueHealthCard(filtered) {
    const section = document.createElement("fw-card");
    const heading = document.createElement("h3");
    heading.textContent = "Weekly queue trend";
    section.appendChild(heading);

    const status = document.createElement("fw-inline-message");
    status.setAttribute("type", "info");
    status.setAttribute("open", "true");
    status.textContent = "Ticket pressure is highest in Billing and Technical queues.";
    section.appendChild(status);

    const trendLine = document.createElement("div");
    trendLine.className = "trend-pills";
    trendRows.forEach(function(row) {
      const p = document.createElement("fw-pill");
      p.setAttribute("color", row.backlog > 20 ? "red" : "blue");
      p.textContent = row.label + ": B" + row.backlog;
      trendLine.appendChild(p);
    });
    section.appendChild(trendLine);

    const highRiskCount = filtered.filter(function(ticket) { return ticket.slaRisk; }).length;
    const riskTag = document.createElement("fw-tag");
    riskTag.textContent = "SLA risk tickets: " + highRiskCount;
    section.appendChild(riskTag);
    return section;
  }

  function buildTicketDataTable(filtered) {
    const section = document.createElement("fw-card");
    const heading = document.createElement("h3");
    heading.textContent = "Ticket operations table";
    section.appendChild(heading);

    const dataTable = document.createElement("fw-data-table");
    dataTable.setAttribute("label", "Ticket details");
    dataTable.columns = [
      { key: "id", text: "Ticket" },
      { key: "subject", text: "Subject" },
      { key: "team", text: "Team" },
      { key: "status", text: "Status" },
      { key: "priority", text: "Priority" },
      { key: "assignee", text: "Assignee" }
    ];
    dataTable.rows = filtered.map(function(ticket) {
      return {
        id: "#" + ticket.id,
        subject: ticket.subject,
        team: ticket.team,
        status: ticket.status,
        priority: ticket.priority,
        assignee: ticket.assignee
      };
    });
    section.appendChild(dataTable);
    return section;
  }

  function buildOverviewPanel(filtered) {
    const wrap = document.createElement("div");
    wrap.className = "tab-grid";
    const summaryCard = document.createElement("fw-card");
    summaryCard.appendChild(makeHeading("Operational summary"));
    summaryCard.appendChild(makeParagraph("Top concern: " + getTopTeam(filtered) + " queue is showing sustained load."));
    summaryCard.appendChild(makeParagraph("Negative sentiment tickets: " + filtered.filter(function(ticket) { return ticket.sentiment === "Negative"; }).length));
    wrap.appendChild(summaryCard);

    const accordionCard = document.createElement("fw-card");
    accordionCard.appendChild(makeHeading("Action recommendations"));
    accordionCard.appendChild(makeRecommendationAccordion("Billing", "Assign overflow tickets to secondary billing pod."));
    accordionCard.appendChild(makeRecommendationAccordion("Technical", "Trigger bug triage for crashing flow and notify on-call."));
    wrap.appendChild(accordionCard);
    return wrap;
  }

  function buildTeamWorkloadPanel(filtered) {
    const section = document.createElement("fw-card");
    section.appendChild(makeHeading("Team workload breakdown"));
    const dataTable = document.createElement("fw-data-table");
    dataTable.setAttribute("label", "Team workload");
    dataTable.columns = [
      { key: "team", text: "Team" },
      { key: "open", text: "Open/Pending" },
      { key: "resolved", text: "Resolved" },
      { key: "risk", text: "SLA Risk" },
      { key: "owner", text: "Primary owner" }
    ];
    dataTable.rows = buildTeamRows(filtered);
    section.appendChild(dataTable);
    return section;
  }

  function buildSlaPanel(filtered) {
    const wrap = document.createElement("div");
    wrap.className = "tab-grid";
    const card1 = document.createElement("fw-card");
    card1.appendChild(makeHeading("SLA health indicators"));
    card1.appendChild(makeParagraph("Breach risk: " + filtered.filter(function(ticket) { return ticket.slaRisk; }).length + " tickets"));
    card1.appendChild(makeParagraph("Simulated first response SLA: 92%"));
    card1.appendChild(makeParagraph("Simulated resolution SLA: 87%"));
    const status = document.createElement("fw-pill");
    status.setAttribute("color", "yellow");
    status.textContent = "Watchlist active";
    card1.appendChild(status);
    wrap.appendChild(card1);

    const card2 = document.createElement("fw-card");
    card2.appendChild(makeHeading("SLA drilldown"));
    const issueList = document.createElement("div");
    filtered.filter(function(ticket) { return ticket.slaRisk; }).slice(0, 4).forEach(function(ticket) {
      const row = document.createElement("div");
      row.className = "sla-row";
      const pill = document.createElement("fw-pill");
      pill.setAttribute("color", "red");
      pill.textContent = "#" + ticket.id;
      const text = document.createElement("span");
      text.textContent = ticket.subject;
      row.appendChild(pill);
      row.appendChild(text);
      issueList.appendChild(row);
    });
    card2.appendChild(issueList);
    wrap.appendChild(card2);
    return wrap;
  }

  function makeHeading(text) {
    const title = document.createElement("h3");
    title.textContent = text;
    return title;
  }

  function makeParagraph(text) {
    const p = document.createElement("p");
    p.textContent = text;
    return p;
  }

  function makeInlineMessage(type, text) {
    const msg = document.createElement("fw-inline-message");
    msg.setAttribute("open", "true");
    msg.setAttribute("type", type);
    msg.textContent = text;
    return msg;
  }

  function makeSkeletonCard(text) {
    const card = document.createElement("fw-card");
    const label = document.createElement("p");
    label.textContent = text;
    const loader = document.createElement("fw-spinner");
    loader.setAttribute("size", "medium");
    card.appendChild(label);
    card.appendChild(loader);
    return card;
  }

  function showToast(type, content) {
    const toast = document.createElement("fw-toast-message");
    toast.setAttribute("open", "true");
    toast.setAttribute("type", type);
    toast.textContent = content;
    document.body.appendChild(toast);
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 1500);
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function getTopTeam(filtered) {
    const counts = {};
    filtered.forEach(function(ticket) {
      counts[ticket.team] = (counts[ticket.team] || 0) + 1;
    });
    let top = "Billing";
    let max = 0;
    Object.keys(counts).forEach(function(team) {
      if (counts[team] > max) {
        max = counts[team];
        top = team;
      }
    });
    return top;
  }

  function buildTeamRows(filtered) {
    const byTeam = {};
    filtered.forEach(function(ticket) {
      if (!byTeam[ticket.team]) {
        byTeam[ticket.team] = { open: 0, resolved: 0, risk: 0, owner: ticket.assignee };
      }
      if (ticket.status === "resolved") {
        byTeam[ticket.team].resolved += 1;
      } else {
        byTeam[ticket.team].open += 1;
      }
      if (ticket.slaRisk) byTeam[ticket.team].risk += 1;
    });
    return Object.keys(byTeam).map(function(team) {
      return {
        team: team,
        open: byTeam[team].open,
        resolved: byTeam[team].resolved,
        risk: byTeam[team].risk,
        owner: byTeam[team].owner
      };
    });
  }

  function makeRecommendationAccordion(titleText, bodyText) {
    const accordion = document.createElement("fw-accordion");
    const title = document.createElement("fw-accordion-title");
    title.textContent = titleText;
    const body = document.createElement("fw-accordion-body");
    body.textContent = bodyText;
    accordion.appendChild(title);
    accordion.appendChild(body);
    return accordion;
  }

})();
