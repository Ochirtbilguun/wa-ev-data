"use strict";

const element = (id) => document.getElementById(id);
const profileSelect = element("profile");
const requirementSelect = element("requirement");
const resetButton = element("reset");
let catalog;

function option(value, label) {
  return new Option(label, value);
}

function currentProfile() {
  return catalog.profiles.find((profile) => profile.id === profileSelect.value);
}

function renderResult() {
  const profile = currentProfile();
  const result = catalog.cases[profile.id]?.[requirementSelect.value];
  if (!result) {
    reportError("This combination is unavailable. Choose a different preference.");
    return;
  }
  const match = result.match;
  const count = result.eligible_count;
  const countText = count === 1 ? "1 eligible introduction" : count + " eligible introductions";
  const heading = match ? "Meet " + match.name + "." : "No introduction yet.";
  const items = (match?.evidence || []).map((fact) => {
    const item = document.createElement("li");
    item.textContent = fact;
    return item;
  });

  element("result-label").textContent = "Introduction for " + profile.name;
  element("result-heading").textContent = heading;
  element("eligible").textContent = countText;
  element("eligible").hidden = false;
  element("introduction").textContent = match
    ? match.introduction
    : result.reason || "No fictional profile meets the requirements on both sides. Change a preference to try another scenario.";
  element("evidence").replaceChildren(...items);
  element("evidence-section").hidden = items.length === 0;
  element("question").textContent = match?.question || "";
  element("question-section").hidden = !match?.question;
  element("bio").textContent = profile.about || "";
  element("bio").hidden = !profile.about;
  resetButton.hidden = requirementSelect.value === profile.default_requirement;
  element("result").setAttribute("aria-busy", "false");
  element("status").textContent = profile.name + ". " + heading + " " + countText + ".";
}

function showProfileDefault() {
  requirementSelect.value = currentProfile().default_requirement;
  renderResult();
}

function reportError(message) {
  element("result-heading").textContent = "Demo unavailable";
  element("introduction").textContent = message;
  for (const id of ["eligible", "evidence-section", "question-section"]) element(id).hidden = true;
  element("status").textContent = message;
  element("result").setAttribute("aria-busy", "false");
}

async function loadDemo() {
  try {
    const response = await fetch("./cases.json");
    if (!response.ok) throw new Error("Profile data unavailable");
    catalog = await response.json();
    profileSelect.replaceChildren(...catalog.profiles.map((p) => option(p.id, p.name)));
    requirementSelect.replaceChildren(...catalog.requirements.map((r) => option(r.id, r.label)));
    if (catalog.control_label) element("requirement-label").textContent = catalog.control_label;
    if (catalog.control_help) element("requirement-help").textContent = catalog.control_help;
    profileSelect.value = catalog.default_profile;
    showProfileDefault();
    profileSelect.disabled = false;
    requirementSelect.disabled = false;
    profileSelect.addEventListener("change", showProfileDefault);
    requirementSelect.addEventListener("change", renderResult);
    resetButton.addEventListener("click", () => {
      showProfileDefault();
      requirementSelect.focus();
    });
  } catch {
    reportError("The profile data could not be loaded. Refresh the page or download the Python notebook below.");
  }
}

loadDemo();
