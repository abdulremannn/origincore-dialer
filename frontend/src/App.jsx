import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Device } from "@twilio/voice-sdk";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { fetchCalls, fetchVoiceToken } from "./api";
import "./App.css";

const DIAL_KEYS = [
  { value: "1", letters: "" },
  { value: "2", letters: "ABC" },
  { value: "3", letters: "DEF" },
  { value: "4", letters: "GHI" },
  { value: "5", letters: "JKL" },
  { value: "6", letters: "MNO" },
  { value: "7", letters: "PQRS" },
  { value: "8", letters: "TUV" },
  { value: "9", letters: "WXYZ" },
  { value: "*", letters: "" },
  { value: "0", letters: "+" },
  { value: "#", letters: "" },
];

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": "true",
  };

  const icons = {
    phone: (
      <svg {...common}>
        <path
          d="M6.62 10.79C8.06 13.62 10.38 15.93 13.21 17.38L15.41 15.18C15.68 14.91 16.08 14.82 16.43 14.94C17.55 15.31 18.75 15.5 20 15.5C20.55 15.5 21 15.95 21 16.5V20C21 20.55 20.55 21 20 21C10.61 21 3 13.39 3 4C3 3.45 3.45 3 4 3H7.5C8.05 3 8.5 3.45 8.5 4C8.5 5.25 8.69 6.45 9.06 7.57C9.17 7.92 9.09 8.31 8.81 8.59L6.62 10.79Z"
          fill="currentColor"
        />
      </svg>
    ),
    callEnd: (
      <svg {...common}>
        <path
          d="M4.72 15.52C4.28 15.08 4.06 14.48 4.14 13.86L4.48 11.13C4.55 10.58 4.99 10.15 5.54 10.09C9.84 9.63 14.16 9.63 18.46 10.09C19.01 10.15 19.45 10.58 19.52 11.13L19.86 13.86C19.94 14.48 19.72 15.08 19.28 15.52L17.84 16.96C17.45 17.35 16.82 17.35 16.43 16.96L14.36 14.89C13.98 14.51 13.97 13.9 14.34 13.51L15.2 12.6C13.08 12.38 10.92 12.38 8.8 12.6L9.66 13.51C10.03 13.9 10.02 14.51 9.64 14.89L7.57 16.96C7.18 17.35 6.55 17.35 6.16 16.96L4.72 15.52Z"
          fill="currentColor"
        />
      </svg>
    ),
    mic: (
      <svg {...common}>
        <path
          d="M12 14C13.66 14 15 12.66 15 11V6C15 4.34 13.66 3 12 3C10.34 3 9 4.34 9 6V11C9 12.66 10.34 14 12 14Z"
          fill="currentColor"
        />
        <path
          d="M17.3 11C17.3 13.93 14.93 16.3 12 16.3C9.07 16.3 6.7 13.93 6.7 11H5C5 14.53 7.61 17.43 11 17.92V21H13V17.92C16.39 17.43 19 14.53 19 11H17.3Z"
          fill="currentColor"
        />
      </svg>
    ),
    delete: (
      <svg {...common}>
        <path
          d="M9.17 7H19C20.1 7 21 7.9 21 9V15C21 16.1 20.1 17 19 17H9.17C8.64 17 8.13 16.79 7.76 16.41L3.35 12L7.76 7.59C8.13 7.21 8.64 7 9.17 7Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M16 10L12 14M12 10L16 14"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
    history: (
      <svg {...common}>
        <path
          d="M12 8V12L14.7 14.7M5.05 5.05C6.83 3.27 9.29 2.17 12 2.17C17.43 2.17 21.83 6.57 21.83 12C21.83 17.43 17.43 21.83 12 21.83C6.57 21.83 2.17 17.43 2.17 12C2.17 9.95 2.8 8.05 3.88 6.48M5.05 5.05H2.5M5.05 5.05V7.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    users: (
      <svg {...common}>
        <path
          d="M16 11C17.66 11 19 9.66 19 8C19 6.34 17.66 5 16 5M8 11C9.66 11 11 9.66 11 8C11 6.34 9.66 5 8 5C6.34 5 5 6.34 5 8C5 9.66 6.34 11 8 11ZM8 13C5.33 13 3 14.34 3 16V18H13V16C13 14.34 10.67 13 8 13ZM16 13C15.29 13 14.62 13.09 14 13.25C15.21 13.92 16 14.88 16 16V18H21V16C21 14.34 18.67 13 16 13Z"
          fill="currentColor"
        />
      </svg>
    ),
    refresh: (
      <svg {...common}>
        <path
          d="M20 6V11H15M4 18V13H9M18.25 9C17.25 6.65 14.92 5 12.2 5C8.56 5 5.61 7.95 5.61 11.59C5.61 12.07 5.66 12.54 5.76 13M5.75 15C6.75 17.35 9.08 19 11.8 19C15.44 19 18.39 16.05 18.39 12.41C18.39 11.93 18.34 11.46 18.24 11"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    sun: (
      <svg {...common}>
        <path
          d="M12 4V2M12 22V20M4.93 4.93L3.51 3.51M20.49 20.49L19.07 19.07M4 12H2M22 12H20M4.93 19.07L3.51 20.49M20.49 3.51L19.07 4.93"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12 16.25C14.35 16.25 16.25 14.35 16.25 12C16.25 9.65 14.35 7.75 12 7.75C9.65 7.75 7.75 9.65 7.75 12C7.75 14.35 9.65 16.25 12 16.25Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>
    ),
    moon: (
      <svg {...common}>
        <path
          d="M20.2 14.54C18.95 15.09 17.48 15.26 16.01 14.89C12.83 14.08 10.92 10.85 11.73 7.67C12.09 6.25 12.93 5.06 14.02 4.23C14.33 3.99 14.18 3.5 13.79 3.46C12.83 3.37 11.83 3.45 10.84 3.72C6.84 4.78 4.46 8.89 5.52 12.89C6.58 16.89 10.69 19.27 14.69 18.21C17.51 17.46 19.57 15.19 20.42 12.48C20.54 12.1 20.56 11.81 20.2 14.54Z"
          fill="currentColor"
        />
      </svg>
    ),
  };

  return icons[name] || null;
}

function getErrorMessage(error) {
  if (!error) return "Unknown error";
  if (typeof error === "string") return error;

  if (error.message) {
    try {
      const parsed = JSON.parse(error.message);
      return parsed.detail || parsed.message || error.message;
    } catch {
      return error.message;
    }
  }

  return "Something went wrong";
}

function formatTimer(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getInitials(value) {
  if (!value) return "OC";

  const cleanValue = value.trim();

  if (cleanValue.startsWith("+")) {
    return cleanValue.slice(0, 2);
  }

  const parts = cleanValue.split(/\s+/);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

function normalizeStatus(status) {
  if (!status) return "Unknown";
  return status.replaceAll("_", " ");
}

function countryCodeToFlag(countryCode) {
  if (!countryCode || countryCode.length !== 2) return "";

  return countryCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function getPhoneCountry(phoneNumber) {
  const value = phoneNumber.trim();

  if (!value) {
    return {
      flag: "",
      label: "International format",
      isValid: false,
    };
  }

  if (!value.startsWith("+")) {
    return {
      flag: "",
      label: "Add country code",
      isValid: false,
    };
  }

  const parsedPhoneNumber = parsePhoneNumberFromString(value);

  if (!parsedPhoneNumber?.country) {
    return {
      flag: "",
      label: "Detecting country",
      isValid: false,
    };
  }

  const countryName =
    new Intl.DisplayNames(["en"], { type: "region" }).of(parsedPhoneNumber.country) ||
    parsedPhoneNumber.country;

  return {
    flag: countryCodeToFlag(parsedPhoneNumber.country),
    label: countryName,
    isValid: parsedPhoneNumber.isValid(),
  };
}

function getInitialTheme() {
  const savedTheme = window.localStorage.getItem("theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function App() {
  const deviceRef = useRef(null);
  const activeCallRef = useRef(null);
  const timerRef = useRef(null);

  const [deviceReady, setDeviceReady] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState("Starting");
  const [callStatus, setCallStatus] = useState("Not ready");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [leadId, setLeadId] = useState("");
  const [isCalling, setIsCalling] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [calls, setCalls] = useState([]);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);

  const activeName = useMemo(() => {
    const matchedCall = calls.find((call) => call.lead?.phone_number === phoneNumber.trim());
    return matchedCall?.lead?.name || phoneNumber.trim() || "Ready to dial";
  }, [calls, phoneNumber]);

  const phoneCountry = useMemo(() => getPhoneCountry(phoneNumber), [phoneNumber]);

  const loadRecentCalls = useCallback(async () => {
    try {
      const data = await fetchCalls({ ordering: "-created_at" });
      setCalls(data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  const refreshToken = useCallback(async () => {
    const data = await fetchVoiceToken();

    if (!data?.token) {
      throw new Error("Voice token response did not include a token");
    }

    return data.token;
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetCallUi = useCallback(() => {
    activeCallRef.current = null;
    setIsCalling(false);
    setIsMuted(false);
    setSeconds(0);
    stopTimer();
  }, [stopTimer]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    let mounted = true;

    async function setupDevice() {
      try {
        setError("");
        setDeviceStatus("Getting token");

        const token = await refreshToken();

        if (!mounted) return;

        setDeviceStatus("Registering");

        const device = new Device(token, {
          logLevel: "info",
        });

        device.on("registered", () => {
          setDeviceReady(true);
          setDeviceStatus("Ready");
          setCallStatus("Ready");
        });

        device.on("unregistered", () => {
          setDeviceReady(false);
          setDeviceStatus("Offline");
        });

        device.on("error", async (twilioError) => {
          setDeviceReady(false);
          setDeviceStatus("Device error");
          setError(`Device error: ${getErrorMessage(twilioError)}`);

          try {
            const newToken = await refreshToken();
            device.updateToken(newToken);
          } catch (tokenError) {
            setError(`Token refresh failed: ${getErrorMessage(tokenError)}`);
          }
        });

        device.on("tokenWillExpire", async () => {
          try {
            const newToken = await refreshToken();
            device.updateToken(newToken);
          } catch (tokenError) {
            setError(`Token refresh failed: ${getErrorMessage(tokenError)}`);
          }
        });

        await device.register();

        deviceRef.current = device;
        await loadRecentCalls();
      } catch (err) {
        setDeviceReady(false);
        setDeviceStatus("Setup needed");
        setCallStatus("Not ready");
        setError(getErrorMessage(err));
      }
    }

    setupDevice();

    return () => {
      mounted = false;
      stopTimer();

      if (activeCallRef.current) {
        activeCallRef.current.disconnect();
      }

      if (deviceRef.current) {
        deviceRef.current.destroy();
      }
    };
  }, [loadRecentCalls, refreshToken, stopTimer]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadRecentCalls();
    }, isCalling ? 3000 : 12000);

    return () => clearInterval(interval);
  }, [isCalling, loadRecentCalls]);

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  }

  function appendDialKey(key) {
    if (isCalling) return;

    setPhoneNumber((current) => {
      if (key === "0" && current.length === 0) {
        return "+";
      }

      return `${current}${key}`;
    });
  }

  function backspaceNumber() {
    if (isCalling) return;
    setPhoneNumber((current) => current.slice(0, -1));
  }

  function clearNumber() {
    if (isCalling) return;
    setPhoneNumber("");
  }

  async function startCall() {
    const to = phoneNumber.trim();
    const selectedLeadId = leadId.trim();

    if (!deviceRef.current || !deviceReady) {
      setError("Phone device is not ready. Add valid Twilio credentials, then restart the backend.");
      return;
    }

    if (!/^\+[1-9]\d{6,14}$/.test(to)) {
      setError("Use E.164 phone format, for example +15551234567.");
      return;
    }

    try {
      setError("");
      setIsCalling(true);
      setCallStatus("Connecting");

      const call = await deviceRef.current.connect({
        params: {
          To: to,
          ...(selectedLeadId ? { LeadId: selectedLeadId } : {}),
        },
      });

      activeCallRef.current = call;

      call.on("ringing", () => {
        setCallStatus("Ringing");
      });

      call.on("accept", () => {
        setCallStatus("Connected");

        if (!timerRef.current) {
          timerRef.current = setInterval(() => {
            setSeconds((current) => current + 1);
          }, 1000);
        }
      });

      call.on("disconnect", async () => {
        setCallStatus("Ended");
        resetCallUi();
        await loadRecentCalls();
      });

      call.on("cancel", async () => {
        setCallStatus("Canceled");
        resetCallUi();
        await loadRecentCalls();
      });

      call.on("error", (twilioError) => {
        setError(`Call error: ${getErrorMessage(twilioError)}`);
        setCallStatus("Call error");
        resetCallUi();
      });

      call.on("mute", (muted) => {
        setIsMuted(Boolean(muted));
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setCallStatus("Failed");
      resetCallUi();
    }
  }

  function hangUp() {
    if (activeCallRef.current) {
      activeCallRef.current.disconnect();
    }

    setCallStatus("Ending");
  }

  function toggleMute() {
    if (!activeCallRef.current) return;

    const nextMuted = !isMuted;
    activeCallRef.current.mute(nextMuted);
    setIsMuted(nextMuted);
  }

  return (
    <main className="app-frame">
      <section className="app-shell">
        <aside className="side-rail" aria-label="Navigation">
          <div className="logo-mark" aria-label="Cloud dialer">
            <Icon name="phone" size={19} />
          </div>

          <nav className="rail-nav">
            <button className="rail-button active" type="button" aria-label="Calls">
              <Icon name="phone" size={18} />
            </button>

            <button className="rail-button" type="button" aria-label="Leads">
              <Icon name="users" size={18} />
            </button>

            <button className="rail-button" type="button" aria-label="History">
              <Icon name="history" size={18} />
            </button>
          </nav>

          <span className={`connection-dot ${deviceReady ? "online" : "offline"}`} />
        </aside>

        <aside className="history-card">
          <div className="section-header">
            <div>
              <span className="eyebrow">Recent activity</span>
              <h2>Calls</h2>
            </div>

            <button className="utility-button" type="button" onClick={loadRecentCalls} aria-label="Refresh calls">
              <Icon name="refresh" size={18} />
            </button>
          </div>

          {calls.length === 0 ? (
            <div className="empty-history">
              <div className="empty-icon">
                <Icon name="phone" size={24} />
              </div>
              <strong>No calls yet</strong>
              <p>Completed and active call records will appear here.</p>
            </div>
          ) : (
            <div className="call-list">
              {calls.slice(0, 12).map((call) => {
                const title = call.lead?.name || call.lead?.phone_number || "Unknown caller";
                const subtitle = call.lead?.company || call.lead?.phone_number || "No number";

                return (
                  <button
                    className="call-row"
                    key={call.id}
                    type="button"
                    onClick={() => {
                      if (!isCalling && call.lead?.phone_number) {
                        setPhoneNumber(call.lead.phone_number);
                        setLeadId(call.lead?.id ? String(call.lead.id) : "");
                      }
                    }}
                  >
                    <div className="small-avatar">{getInitials(title)}</div>

                    <div className="call-row-main">
                      <strong>{title}</strong>
                      <span>{subtitle}</span>
                    </div>

                    <div className="call-row-meta">
                      <span>{normalizeStatus(call.status)}</span>
                      <small>{call.duration_seconds ? `${call.duration_seconds}s` : "—"}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <section className="console-card">
          <header className="console-header">
            <div>
              <span className="eyebrow">Browser phone</span>
              <h1>Voice Console</h1>
            </div>

            <div className="console-actions">
              <button
                className={`theme-toggle ${theme}`}
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                <span className="theme-toggle-icon sun-icon">
                  <Icon name="sun" size={14} />
                </span>

                <span className="theme-toggle-icon moon-icon">
                  <Icon name="moon" size={13} />
                </span>

                <span className="theme-toggle-thumb" />
              </button>

              <div className={`status-pill ${deviceReady ? "ready" : "warning"}`}>
                <span />
                {deviceStatus}
              </div>
            </div>
          </header>

          {error && (
            <div className="notice-banner">
              <strong>Action required</strong>
              <span>{error}</span>
            </div>
          )}

          <div className="call-focus">
            <div className={`primary-avatar ${isCalling ? "is-live" : ""}`}>{getInitials(activeName)}</div>

            <div className="call-identity">
              <h2>{activeName}</h2>
              <p>{phoneNumber.trim() || "Type a number or use the keypad"}</p>
            </div>

            <div className="metrics-grid">
              <div className="metric-card">
                <span>Status</span>
                <strong>{callStatus}</strong>
              </div>

              <div className="metric-card">
                <span>Duration</span>
                <strong>{formatTimer(seconds)}</strong>
              </div>

              <div className="metric-card">
                <span>Mute</span>
                <strong>{isMuted ? "On" : "Off"}</strong>
              </div>
            </div>

            <div className="call-actions">
              <button
                className={`circle-action ${isMuted ? "selected" : ""}`}
                type="button"
                onClick={toggleMute}
                disabled={!isCalling}
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                <Icon name="mic" size={19} />
              </button>

              {isCalling ? (
                <button className="main-call-button end" type="button" onClick={hangUp} aria-label="Hang up">
                  <Icon name="callEnd" size={30} />
                </button>
              ) : (
                <button
                  className="main-call-button start"
                  type="button"
                  onClick={startCall}
                  disabled={!deviceReady}
                  aria-label="Start call"
                >
                  <Icon name="phone" size={30} />
                </button>
              )}

              <button
                className="circle-action"
                type="button"
                onClick={clearNumber}
                disabled={isCalling}
                aria-label="Clear number"
              >
                <Icon name="delete" size={20} />
              </button>
            </div>
          </div>
        </section>

        <aside className="dial-card">
          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="phoneNumber">Phone number</label>

              <div className={`country-preview ${phoneCountry.isValid ? "valid" : ""}`}>
                {phoneCountry.flag ? <span className="country-flag">{phoneCountry.flag}</span> : null}
                <span>{phoneCountry.label}</span>
              </div>
            </div>

            <div className="phone-input-shell">
              {phoneCountry.flag ? <span className="phone-input-flag">{phoneCountry.flag}</span> : null}

              <input
                id="phoneNumber"
                className={phoneCountry.flag ? "has-flag" : ""}
                type="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+15551234567"
                disabled={isCalling}
              />
            </div>
          </div>

          <div className="field-group lead-field">
            <label htmlFor="leadId">Lead ID optional</label>
            <input
              id="leadId"
              type="text"
              value={leadId}
              onChange={(event) => setLeadId(event.target.value)}
              placeholder="42"
              disabled={isCalling}
            />
          </div>

          <div className="dialpad" aria-label="Dial pad">
            {DIAL_KEYS.map((key) => (
              <button
                className="dial-key"
                key={key.value}
                type="button"
                onClick={() => appendDialKey(key.value)}
                disabled={isCalling}
              >
                <strong>{key.value}</strong>
                <span>{key.letters}</span>
              </button>
            ))}
          </div>

          <div className="dial-footer">
            <button className="secondary-action" type="button" onClick={backspaceNumber} disabled={isCalling}>
              Backspace
            </button>

            <button className="secondary-action" type="button" onClick={clearNumber} disabled={isCalling}>
              Clear
            </button>
          </div>
        </aside>
      </section>
    </main>
  );
}
