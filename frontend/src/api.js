const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_KEY = import.meta.env.VITE_API_KEY;

function getApiConfig() {
  if (!API_BASE_URL || !API_KEY) {
    throw new Error("Missing VITE_API_BASE_URL or VITE_API_KEY in frontend/.env");
  }

  return {
    baseUrl: API_BASE_URL.replace(/\/$/, ""),
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": API_KEY,
    },
  };
}

async function apiFetch(path, options = {}) {
  const { baseUrl, headers } = getApiConfig();

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchVoiceToken() {
  return apiFetch("/api/calls/voice-token/");
}

export async function fetchCalls(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiFetch(`/api/calls/${query ? `?${query}` : ""}`);
}

export async function fetchLeads() {
  return apiFetch("/api/calls/leads/");
}

export async function createLead(lead) {
  return apiFetch("/api/calls/leads/", {
    method: "POST",
    body: JSON.stringify(lead),
  });
}

export async function updateCallNotes(callId, notes) {
  return apiFetch(`/api/calls/${callId}/`, {
    method: "PATCH",
    body: JSON.stringify({ notes }),
  });
}
