/* global Framework7 */
"use strict";

new Framework7({ el: "#app", theme: "ios", darkMode: "auto" });
const route = "services";
const title = document.querySelector("#availability");
const detail = document.querySelector("#availability-detail");
const retry = document.querySelector("#retry");
let current = 0;

async function refresh() {
  const requestId = ++current;
  retry.disabled = true;
  title.textContent = "Asking the service manager…";
  detail.textContent = "";
  try {
    const response = await fetch(new URL("api/" + route, location.href), { cache: "no-store" });
    const body = await response.json();
    if (requestId !== current) return;
    if (body.code !== "service-provider-unavailable") throw new Error("Availability is unknown.");
    title.textContent = "No Service Manager";
    detail.textContent = body.error;
  } catch {
    if (requestId !== current) return;
    title.textContent = "Couldn’t Check Availability";
    detail.textContent = "Check your NeoCloud connection and try again.";
  } finally {
    if (requestId === current) retry.disabled = false;
  }
}

retry.addEventListener("click", refresh);
refresh();
