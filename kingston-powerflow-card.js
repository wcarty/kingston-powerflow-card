class KingstonPowerflowCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._rendered = false;
  }

  static getStubConfig() {
    return {
      title: "Kingston Power Flow",
      image: "/local/kingston-3d-v3.jpg",
      solar_entity: "sensor.envoy_482523011874_current_power_production",
      home_entity: "sensor.envoy_482523011874_current_power_consumption",
      grid_entity: "sensor.envoy_482523011874_current_net_power_consumption",
      battery_power_entity: "sensor.envoy_482523011874_current_battery_discharge",
      battery_soc_entity: "sensor.envoy_482523011874_battery",
      battery_available_entity: "sensor.envoy_482523011874_available_battery_energy",
      battery_reserve_entity: "sensor.envoy_482523011874_reserve_battery_level",
      solar_today_entity: "sensor.enphase_energy_production_today_kwh",
      home_today_entity: "sensor.enphase_energy_consumption_today_kwh",
      net_grid_today_entity: "sensor.enphase_net_grid_today_kwh",
      solar_remaining_entity: "sensor.helios_forecast_energy_today_remaining_6",
      grid_status_entity: "sensor.collar_482534007123_grid_status",
      weather_entity: "weather.home",
      cloud_entity: "sensor.helios_forecast_cloud_cover_6",
      ev_power_entity: "",
      ev_soc_entity: "",
      ev_invert_sign: false,
      ac_downstairs_entity: "sensor.downstairs_air_conditioner_compressor_5_1min",
      ac_upstairs_entity: "sensor.upstairs_air_compressor_6_1min",
      show_ac_pills: false,
      strings: [
        { name: "String 1", entity: "sensor.microinverters_string_1_power" },
        { name: "String 2", entity: "sensor.microinverters_string_2_power" },
        { name: "String 3", entity: "sensor.microinverters_string_3_power" },
        { name: "String 4+5", entity: "sensor.microinverters_string_4_and_5_power" },
      ],
    };
  }

  setConfig(config) {
    this._config = { ...KingstonPowerflowCard.getStubConfig(), ...config };
    this._rendered = false;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._rendered) {
      this._render();
    } else {
      this._update();
    }
  }

  getCardSize() {
    return 7;
  }

  _num(entityId) {
    if (!entityId || !this._hass || !this._hass.states[entityId]) return 0;
    const raw = this._hass.states[entityId].state;
    const val = parseFloat(raw);
    if (isNaN(val)) return 0;
    const unit = (this._hass.states[entityId].attributes.unit_of_measurement || "").toLowerCase();
    return unit === "kw" ? val * 1000 : val;
  }

  _rawState(entityId, fallback = "—") {
    if (!entityId || !this._hass || !this._hass.states[entityId]) return fallback;
    return this._hass.states[entityId].state;
  }

  _fmtPower(watts) {
    const abs = Math.abs(watts);
    if (abs >= 1000) return `${(abs / 1000).toFixed(2)} kW`;
    return `${Math.round(abs)} W`;
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    const ev = new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(ev);
  }

  _render() {
    const c = this._config;
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
        }
        ha-card {
          background: #0d1321;
          border: 1px solid rgba(148, 163, 184, 0.14);
          border-radius: 20px;
          overflow: hidden;
          color: #f1f5f9;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px 10px;
          background: linear-gradient(180deg, #0b1120 0%, rgba(13, 19, 33, 0) 100%);
        }
        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .header-icon {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: rgba(245, 158, 11, 0.14);
          border: 1px solid rgba(245, 158, 11, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fbbf24;
        }
        .title {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.01em;
          color: #f8fafc;
        }
        .subtitle {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #94a3b8;
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 2px;
        }
        .live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 8px #22c55e;
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
        .status-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 5px 10px;
          border-radius: 999px;
          background: rgba(56, 189, 248, 0.12);
          border: 1px solid rgba(56, 189, 248, 0.28);
          color: #7dd3fc;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .stage {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          background: #0d1321;
          overflow: hidden;
        }
        .house-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          filter: contrast(1.03);
        }
        /* Seamless vignette blending into card top & bottom */
        .stage::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            linear-gradient(180deg, #0d1321 0%, rgba(13, 19, 33, 0) 14%, rgba(13, 19, 33, 0) 80%, #0d1321 100%);
        }
        .flow-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 2;
        }
        /* Live Weather Effects Overlay */
        .wx-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 1;
          overflow: hidden;
        }
        .wx-sun {
          position: absolute;
          top: -18%;
          right: 12%;
          width: 44%;
          height: 55%;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(251, 191, 36, 0.24) 0%, rgba(251, 191, 36, 0.06) 45%, transparent 72%);
          opacity: 0;
          transition: opacity 0.8s ease;
        }
        .wx-clouds {
          position: absolute;
          top: 0;
          left: -20%;
          width: 140%;
          height: 38%;
          background:
            radial-gradient(ellipse 28% 55% at 22% 30%, rgba(148, 163, 184, 0.26), transparent 70%),
            radial-gradient(ellipse 32% 60% at 55% 22%, rgba(148, 163, 184, 0.22), transparent 70%),
            radial-gradient(ellipse 26% 50% at 82% 35%, rgba(148, 163, 184, 0.24), transparent 70%);
          opacity: 0;
          animation: cloudDrift 28s ease-in-out infinite alternate;
          transition: opacity 0.8s ease;
        }
        @keyframes cloudDrift {
          0% { transform: translateX(-4%); }
          100% { transform: translateX(6%); }
        }
        .wx-rain {
          position: absolute;
          inset: -20% -10% 0 -10%;
          opacity: 0;
          background-image:
            repeating-linear-gradient(102deg, transparent 0 18px, rgba(125, 211, 252, 0.34) 18px 19.5px, transparent 19.5px 46px),
            repeating-linear-gradient(102deg, transparent 0 31px, rgba(186, 230, 253, 0.22) 31px 32px, transparent 32px 68px);
          background-size: 90px 140px, 130px 180px;
          animation: rainFall 0.65s linear infinite;
          transition: opacity 0.5s ease;
        }
        .wx-rain.heavy {
          animation-duration: 0.42s;
        }
        @keyframes rainFall {
          0% { background-position: 0 0, 20px 0; }
          100% { background-position: -28px 140px, -18px 180px; }
        }
        .wx-flash {
          position: absolute;
          inset: 0;
          background: rgba(224, 242, 254, 0.22);
          opacity: 0;
        }
        .wx-flash.active {
          animation: lightningFlash 7s infinite;
        }
        @keyframes lightningFlash {
          0%, 91%, 94%, 100% { opacity: 0; }
          92% { opacity: 0.85; }
          93% { opacity: 0.15; }
          93.5% { opacity: 0.65; }
        }
        .flow-line {
          fill: none;
          stroke-width: 2.5;
          stroke-linecap: round;
          opacity: 0.22;
        }
        .flow-anim {
          fill: none;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-dasharray: 7 14;
          animation: dash 1.2s linear infinite;
          filter: drop-shadow(0 0 4px currentColor);
        }
        .flow-anim.reverse {
          animation-direction: reverse;
        }
        .flow-anim.idle {
          opacity: 0;
          animation: none;
        }
        @keyframes dash {
          to { stroke-dashoffset: -42; }
        }
        .pill {
          position: absolute;
          transform: translate(-50%, -50%);
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 7px 12px 7px 9px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.78);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(148, 163, 184, 0.22);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
          cursor: pointer;
          transition: transform 0.18s ease, border-color 0.18s ease;
          white-space: nowrap;
        }
        .pill:hover {
          transform: translate(-50%, -50%) scale(1.04);
          border-color: rgba(248, 250, 252, 0.45);
        }
        .pill-icon {
          width: 28px;
          height: 28px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .pill-val {
          font-size: 13px;
          font-weight: 700;
          line-height: 1.15;
          color: #f8fafc;
        }
        .pill-sub {
          font-size: 9.5px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #94a3b8;
        }
        .pill-solar .pill-icon { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
        .pill-home .pill-icon { background: rgba(139, 92, 246, 0.22); color: #a78bfa; }
        .pill-battery .pill-icon { background: rgba(20, 184, 166, 0.2); color: #2dd4bf; }
        .pill-grid .pill-icon { background: rgba(56, 189, 248, 0.2); color: #38bdf8; }
        .pill-ev .pill-icon { background: rgba(99, 102, 241, 0.22); color: #818cf8; }
        .pill-ac .pill-icon { background: rgba(56, 189, 248, 0.18); color: #38bdf8; }
        .pill-ac.running { border-color: rgba(56, 189, 248, 0.6); box-shadow: 0 0 14px rgba(56, 189, 248, 0.28); }
        .pill-sm { padding: 5px 10px 5px 7px; gap: 7px; border-radius: 11px; }
        .pill-sm .pill-icon { width: 22px; height: 22px; border-radius: 7px; --mdc-icon-size: 15px; }
        .pill-sm .pill-val { font-size: 11.5px; }
        .pill-sm .pill-sub { font-size: 8.5px; }
        .hidden { display: none !important; }

        .telemetry {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          padding: 14px 18px 18px;
          background: #0d1321;
        }
        @media (min-width: 820px) {
          .telemetry { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        .col {
          background: rgba(30, 41, 59, 0.45);
          border: 1px solid rgba(148, 163, 184, 0.1);
          border-radius: 14px;
          padding: 11px 13px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .col-head {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #94a3b8;
          margin-bottom: 2px;
        }
        .row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          font-size: 12px;
          gap: 8px;
          white-space: nowrap;
        }
        .row-k { color: #cbd5e1; }
        .row-v { font-weight: 700; font-variant-numeric: tabular-nums; }
        .v-amber { color: #fbbf24; }
        .v-blue { color: #38bdf8; }
        .v-purple { color: #c4b5fd; }
        .v-teal { color: #2dd4bf; }
        .v-green { color: #4ade80; }
        .bar-track {
          margin-top: auto;
          height: 4px;
          border-radius: 999px;
          background: rgba(148, 163, 184, 0.16);
          overflow: hidden;
        }
        .bar-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.4s ease;
        }
        .daily-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          padding: 0 18px 16px;
          background: #0d1321;
        }
        @media (max-width: 640px) {
          .daily-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        .daily-item {
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.1);
          border-radius: 10px;
          padding: 8px 10px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          cursor: pointer;
        }
        .daily-k {
          font-size: 9.5px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #64748b;
        }
        .daily-v {
          font-size: 13px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          color: #e2e8f0;
        }
      </style>

      <ha-card>
        <div class="header">
          <div class="header-left">
            <div class="header-icon">
              <ha-icon icon="mdi:solar-power-variant"></ha-icon>
            </div>
            <div>
              <div class="title">${c.title}</div>
              <div class="subtitle">
                <span class="live-dot"></span>
                <span>LIVE</span>
                <span>•</span>
                <span id="weather-txt">—</span>
              </div>
            </div>
          </div>
          <div class="status-chip" id="grid-status-chip">ON GRID</div>
        </div>

        <div class="stage">
          <img class="house-img" src="${c.image}" alt="Kingston 3D Home" />

          <div class="wx-layer">
            <div class="wx-sun" id="wx-sun"></div>
            <div class="wx-clouds" id="wx-clouds"></div>
            <div class="wx-rain" id="wx-rain"></div>
            <div class="wx-flash" id="wx-flash"></div>
          </div>

          <svg class="flow-svg" viewBox="0 0 1000 562" preserveAspectRatio="none">
            <!-- Solar (490, 101) -> Combiner (295, 365) -->
            <path class="flow-line" stroke="#fbbf24" d="M 490 101 C 430 190, 345 275, 295 365" />
            <path id="beam-solar" class="flow-anim" stroke="#fbbf24" color="#fbbf24" d="M 490 101 C 430 190, 345 275, 295 365" />

            <!-- Combiner (295, 365) -> Home (730, 315) -->
            <path class="flow-line" stroke="#a78bfa" d="M 295 365 C 450 375, 600 355, 730 315" />
            <path id="beam-home" class="flow-anim" stroke="#a78bfa" color="#a78bfa" d="M 295 365 C 450 375, 600 355, 730 315" />

            <!-- Combiner (295, 365) <-> Battery (130, 506) -->
            <path class="flow-line" stroke="#2dd4bf" d="M 295 365 Q 220 445, 130 506" />
            <path id="beam-batt" class="flow-anim" stroke="#2dd4bf" color="#2dd4bf" d="M 295 365 Q 220 445, 130 506" />

            <!-- Grid (340, 506) <-> Combiner (295, 365) -->
            <path class="flow-line" stroke="#38bdf8" d="M 340 506 Q 315 440, 295 365" />
            <path id="beam-grid" class="flow-anim" stroke="#38bdf8" color="#38bdf8" d="M 340 506 Q 315 440, 295 365" />

            <!-- Combiner (295, 365) <-> Bi-Directional EV Charger (130, 202) -->
            <path id="line-ev" class="flow-line ${c.ev_power_entity ? "" : "hidden"}" stroke="#818cf8" d="M 295 365 Q 215 280, 130 202" />
            <path id="beam-ev" class="flow-anim idle ${c.ev_power_entity ? "" : "hidden"}" stroke="#818cf8" color="#818cf8" d="M 295 365 Q 215 280, 130 202" />

            <!-- Combiner (295, 365) -> Upstairs AC (110, 298) & Downstairs AC (110, 422) -->
            <path id="beam-ac-up" class="flow-anim idle" stroke="#38bdf8" color="#38bdf8" d="M 295 365 Q 205 335, 110 298" />
            <path id="beam-ac-down" class="flow-anim idle" stroke="#38bdf8" color="#38bdf8" d="M 295 365 Q 205 395, 110 422" />
          </svg>

          <!-- Solar Pill (Upper Roof) -->
          <div class="pill pill-solar" id="pill-solar" style="left: 49%; top: 18%;">
            <div class="pill-icon"><ha-icon icon="mdi:solar-power"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-solar">—</div>
              <div class="pill-sub">Solar</div>
            </div>
          </div>

          <!-- Home Pill (Front Entry) -->
          <div class="pill pill-home" id="pill-home" style="left: 73%; top: 56%;">
            <div class="pill-icon"><ha-icon icon="mdi:home-lightning-bolt"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-home">—</div>
              <div class="pill-sub">Home</div>
            </div>
          </div>

          <!-- Battery Pill (Bottom-left clear of all equipment) -->
          <div class="pill pill-battery" id="pill-battery" style="left: 13%; top: 90%;">
            <div class="pill-icon"><ha-icon icon="mdi:battery-high"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-batt">—</div>
              <div class="pill-sub" id="sub-batt">Standby</div>
            </div>
          </div>

          <!-- Grid Pill (Bottom-left right next to Battery, below conduit/transformer) -->
          <div class="pill pill-grid" id="pill-grid" style="left: 34%; top: 90%;">
            <div class="pill-icon"><ha-icon icon="mdi:transmission-tower"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-grid">—</div>
              <div class="pill-sub" id="sub-grid">Grid</div>
            </div>
          </div>

          <!-- Upstairs AC Compressor (Back unit on left wall) -->
          <div class="pill pill-ac pill-sm ${c.show_ac_pills && c.ac_upstairs_entity ? "" : "hidden"}" id="pill-ac-up" style="left: 11%; top: 53%;">
            <div class="pill-icon"><ha-icon icon="mdi:air-conditioner"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-ac-up">—</div>
              <div class="pill-sub">Upstairs AC</div>
            </div>
          </div>

          <!-- Downstairs AC Compressor (Front unit on left wall) -->
          <div class="pill pill-ac pill-sm ${c.show_ac_pills && c.ac_downstairs_entity ? "" : "hidden"}" id="pill-ac-down" style="left: 11%; top: 75%;">
            <div class="pill-icon"><ha-icon icon="mdi:air-conditioner"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-ac-down">—</div>
              <div class="pill-sub">Downstairs AC</div>
            </div>
          </div>

          <!-- Optional Bi-Directional EV Charger Pill (Upper left above AC units) -->
          <div class="pill pill-ev ${c.ev_power_entity ? "" : "hidden"}" id="pill-ev" style="left: 13%; top: 36%;">
            <div class="pill-icon"><ha-icon icon="mdi:car-electric"></ha-icon></div>
            <div>
              <div class="pill-val" id="val-ev">—</div>
              <div class="pill-sub" id="sub-ev">EV Standby</div>
            </div>
          </div>
        </div>

        <div class="telemetry">
          <div class="col">
            <div class="col-head">Solar Strings</div>
            <div id="strings-list"></div>
            <div class="bar-track"><div class="bar-fill" id="bar-solar" style="background:#fbbf24;width:0%"></div></div>
          </div>

          <div class="col">
            <div class="col-head">Grid</div>
            <div class="row"><span class="row-k" id="grid-dir-label">Net</span><span class="row-v v-blue" id="t-grid">—</span></div>
            <div class="row"><span class="row-k">Status</span><span class="row-v" id="t-grid-status">—</span></div>
            <div class="bar-track"><div class="bar-fill" id="bar-grid" style="background:#38bdf8;width:0%"></div></div>
          </div>

          <div class="col">
            <div class="col-head">Home Demand</div>
            <div class="row"><span class="row-k">Current</span><span class="row-v v-purple" id="t-home">—</span></div>
            <div class="row"><span class="row-k">Solar Offset</span><span class="row-v v-green" id="t-offset">—</span></div>
            <div class="bar-track"><div class="bar-fill" id="bar-home" style="background:#a78bfa;width:0%"></div></div>
          </div>

          <div class="col">
            <div class="col-head">Storage</div>
            <div class="row"><span class="row-k">Charge</span><span class="row-v v-teal" id="t-soc">—</span></div>
            <div class="row"><span class="row-k">Power</span><span class="row-v v-teal" id="t-batt-pwr">—</span></div>
            <div class="row"><span class="row-k">Reserve</span><span class="row-v" id="t-batt-res">—</span></div>
            <div class="row"><span class="row-k" id="t-batt-eta-lbl">Status</span><span class="row-v v-teal" id="t-batt-eta">—</span></div>
            <div class="bar-track"><div class="bar-fill" id="bar-batt" style="background:#2dd4bf;width:0%"></div></div>
          </div>

          <div class="col ${c.ev_power_entity ? "" : "hidden"}" id="col-ev">
            <div class="col-head">EV Bi-Directional</div>
            <div class="row"><span class="row-k" id="ev-dir-label">Power</span><span class="row-v" id="t-ev-pwr">—</span></div>
            <div class="row ${c.ev_soc_entity ? "" : "hidden"}"><span class="row-k">EV Charge</span><span class="row-v v-teal" id="t-ev-soc">—</span></div>
            <div class="bar-track"><div class="bar-fill" id="bar-ev" style="background:#818cf8;width:0%"></div></div>
          </div>
        </div>

        <div class="daily-strip">
          <div class="daily-item" id="d-solar-wrap">
            <span class="daily-k">Solar Today</span>
            <span class="daily-v v-amber" id="d-solar">—</span>
          </div>
          <div class="daily-item" id="d-home-wrap">
            <span class="daily-k">Home Today</span>
            <span class="daily-v v-purple" id="d-home">—</span>
          </div>
          <div class="daily-item" id="d-grid-wrap">
            <span class="daily-k">Net Grid Today</span>
            <span class="daily-v v-blue" id="d-grid">—</span>
          </div>
          <div class="daily-item" id="d-rem-wrap">
            <span class="daily-k">Forecast Left</span>
            <span class="daily-v v-green" id="d-rem">—</span>
          </div>
        </div>
      </ha-card>
    `;

    this.shadowRoot.getElementById("pill-solar").addEventListener("click", () => this._moreInfo(c.solar_entity));
    this.shadowRoot.getElementById("pill-home").addEventListener("click", () => this._moreInfo(c.home_entity));
    this.shadowRoot.getElementById("pill-battery").addEventListener("click", () => this._moreInfo(c.battery_soc_entity));
    this.shadowRoot.getElementById("pill-grid").addEventListener("click", () => this._moreInfo(c.grid_entity));
    this.shadowRoot.getElementById("pill-ev").addEventListener("click", () => this._moreInfo(c.ev_power_entity));
    this.shadowRoot.getElementById("pill-ac-up").addEventListener("click", () => this._moreInfo(c.ac_upstairs_entity));
    this.shadowRoot.getElementById("pill-ac-down").addEventListener("click", () => this._moreInfo(c.ac_downstairs_entity));
    this.shadowRoot.getElementById("d-solar-wrap").addEventListener("click", () => this._moreInfo(c.solar_today_entity));
    this.shadowRoot.getElementById("d-home-wrap").addEventListener("click", () => this._moreInfo(c.home_today_entity));
    this.shadowRoot.getElementById("d-grid-wrap").addEventListener("click", () => this._moreInfo(c.net_grid_today_entity));
    this.shadowRoot.getElementById("d-rem-wrap").addEventListener("click", () => this._moreInfo(c.solar_remaining_entity));

    this._rendered = true;
    this._update();
  }

  _update() {
    if (!this._hass || !this._rendered) return;
    const c = this._config;
    const $ = (id) => this.shadowRoot.getElementById(id);

    const solar = this._num(c.solar_entity);
    const home = this._num(c.home_entity);
    const grid = this._num(c.grid_entity); // + import, - export
    const batt = this._num(c.battery_power_entity); // - charging, + discharging
    const soc = Math.round(this._num(c.battery_soc_entity));
    const gridStatus = this._rawState(c.grid_status_entity, "on_grid").replace(/_/g, " ");
    const weatherObj = c.weather_entity && this._hass.states[c.weather_entity];
    const weatherState = weatherObj ? weatherObj.state.replace(/-/g, " ") : "";
    const temp = weatherObj && weatherObj.attributes.temperature != null ? `${Math.round(weatherObj.attributes.temperature)}°` : "";
    const cloudsVal = parseFloat(this._rawState(c.cloud_entity, "NaN"));
    const cloudsStr = !isNaN(cloudsVal) ? `${Math.round(cloudsVal)}% clouds` : "";
    $("weather-txt").textContent = [weatherState, temp, cloudsStr].filter(Boolean).join(" • ");

    // Live weather visual effects
    const wxRaw = weatherObj ? weatherObj.state.toLowerCase() : "";
    const isSunny = wxRaw === "sunny";
    const isRain = wxRaw.includes("rain") || wxRaw === "pouring";
    const isHeavyRain = wxRaw === "pouring" || wxRaw === "lightning-rainy";
    const isStorm = wxRaw.includes("lightning");
    const isCloudy = wxRaw.includes("cloud") || wxRaw === "fog" || isRain || isStorm || (!isNaN(cloudsVal) && cloudsVal > 20);

    $("wx-sun").style.opacity = isSunny ? "1" : "0";
    const cloudAlpha = isCloudy ? Math.min(1, Math.max(0.35, isNaN(cloudsVal) ? 0.65 : cloudsVal / 100)) : 0;
    $("wx-clouds").style.opacity = String(cloudAlpha);
    $("wx-rain").style.opacity = isRain ? (isHeavyRain ? "0.95" : "0.65") : "0";
    $("wx-rain").classList.toggle("heavy", isHeavyRain);
    $("wx-flash").classList.toggle("active", isStorm);
    $("grid-status-chip").textContent = gridStatus;

    // Pills
    $("val-solar").textContent = this._fmtPower(solar);
    $("val-home").textContent = this._fmtPower(home);
    $("val-batt").textContent = `${soc}%`;
    $("sub-batt").textContent = batt < -30 ? `Charging ${this._fmtPower(batt)}` : batt > 30 ? `Discharging ${this._fmtPower(batt)}` : "Standby";
    $("val-grid").textContent = this._fmtPower(grid);
    $("sub-grid").textContent = grid > 20 ? "Import" : grid < -20 ? "Export" : "Balanced";

    // Beams
    const bSolar = $("beam-solar");
    const bHome = $("beam-home");
    const bBatt = $("beam-batt");
    const bGrid = $("beam-grid");

    bSolar.classList.toggle("idle", solar < 30);
    bHome.classList.toggle("idle", home < 30);

    if (Math.abs(batt) < 30) {
      bBatt.classList.add("idle");
    } else {
      bBatt.classList.remove("idle");
      bBatt.classList.toggle("reverse", batt > 0);
    }

    if (Math.abs(grid) < 25) {
      bGrid.classList.add("idle");
    } else {
      bGrid.classList.remove("idle");
      bGrid.classList.toggle("reverse", grid < 0);
      bGrid.setAttribute("stroke", grid < 0 ? "#4ade80" : "#38bdf8");
    }

    // Strings
    const stringsHtml = (c.strings || []).map((s) => {
      const w = this._num(s.entity);
      return `<div class="row"><span class="row-k">${s.name}</span><span class="row-v v-amber">${this._fmtPower(w)}</span></div>`;
    }).join("");
    $("strings-list").innerHTML = stringsHtml;

    // Telemetry columns
    $("grid-dir-label").textContent = grid < -20 ? "Exporting" : "Importing";
    $("t-grid").textContent = this._fmtPower(grid);
    $("t-grid").className = `row-v ${grid < -20 ? "v-green" : "v-blue"}`;
    $("t-grid-status").textContent = gridStatus;

    $("t-home").textContent = this._fmtPower(home);
    const offset = home > 0 ? Math.min(100, Math.round((solar / home) * 100)) : 0;
    $("t-offset").textContent = `${offset}%`;

    $("t-soc").textContent = `${soc}%`;
    $("t-batt-pwr").textContent = this._fmtPower(batt);
    const reserve = Math.round(this._num(c.battery_reserve_entity));
    $("t-batt-res").textContent = `${reserve}%`;
    const availWh = this._num(c.battery_available_entity);
    if (batt > 60 && availWh > 0) {
      const hrs = availWh / batt;
      const h = Math.floor(hrs);
      const m = Math.round((hrs - h) * 60);
      $("t-batt-eta-lbl").textContent = "To Reserve";
      $("t-batt-eta").textContent = h > 0 ? `${h}h ${m}m` : `${m}m`;
    } else if (batt < -60 && soc < 100 && availWh > 0) {
      const capWh = soc > 0 ? (availWh / (soc / 100)) : availWh;
      const hrs = Math.max(0, (capWh - availWh) / Math.abs(batt));
      const h = Math.floor(hrs);
      const m = Math.round((hrs - h) * 60);
      $("t-batt-eta-lbl").textContent = "To Full";
      $("t-batt-eta").textContent = h > 0 ? `${h}h ${m}m` : `${m}m`;
    } else {
      $("t-batt-eta-lbl").textContent = "Status";
      $("t-batt-eta").textContent = soc >= 99 ? "Full" : "Standby";
    }

    // Daily energy + Helios forecast strip
    const fmtKwh = (id) => {
      const v = parseFloat(this._rawState(id, "NaN"));
      return isNaN(v) ? "—" : `${v.toFixed(1)} kWh`;
    };
    $("d-solar").textContent = fmtKwh(c.solar_today_entity);
    $("d-home").textContent = fmtKwh(c.home_today_entity);
    $("d-grid").textContent = fmtKwh(c.net_grid_today_entity);
    $("d-rem").textContent = fmtKwh(c.solar_remaining_entity);

    // Bars
    $("bar-solar").style.width = `${Math.min(100, (solar / 12000) * 100)}%`;
    $("bar-grid").style.width = `${Math.min(100, (Math.abs(grid) / 10000) * 100)}%`;
    $("bar-home").style.width = `${Math.min(100, (home / 10000) * 100)}%`;
    $("bar-batt").style.width = `${Math.min(100, Math.max(0, soc))}%`;

    // AC Compressors (back = upstairs, front = downstairs)
    if (c.show_ac_pills && c.ac_upstairs_entity) {
      const upW = this._num(c.ac_upstairs_entity);
      $("val-ac-up").textContent = this._fmtPower(upW);
      $("pill-ac-up").classList.toggle("running", upW > 100);
      $("beam-ac-up").classList.toggle("idle", upW <= 100);
    }
    if (c.show_ac_pills && c.ac_downstairs_entity) {
      const downW = this._num(c.ac_downstairs_entity);
      $("val-ac-down").textContent = this._fmtPower(downW);
      $("pill-ac-down").classList.toggle("running", downW > 100);
      $("beam-ac-down").classList.toggle("idle", downW <= 100);
    }

    // Optional Bi-Directional EV Charger (+ charging, - V2H discharging, unless ev_invert_sign: true)
    if (c.ev_power_entity) {
      let evW = this._num(c.ev_power_entity);
      if (c.ev_invert_sign) evW = -evW;
      const evSoc = c.ev_soc_entity ? Math.round(this._num(c.ev_soc_entity)) : null;
      const bEv = $("beam-ev");

      $("val-ev").textContent = evSoc !== null ? `${evSoc}%` : this._fmtPower(evW);
      if (evW > 30) {
        $("sub-ev").textContent = `Charging ${this._fmtPower(evW)}`;
        $("ev-dir-label").textContent = "Charging";
        $("t-ev-pwr").className = "row-v v-purple";
        bEv.classList.remove("idle", "reverse");
        bEv.setAttribute("stroke", "#818cf8");
      } else if (evW < -30) {
        $("sub-ev").textContent = `V2H ${this._fmtPower(evW)}`;
        $("ev-dir-label").textContent = "V2H Export";
        $("t-ev-pwr").className = "row-v v-green";
        bEv.classList.remove("idle");
        bEv.classList.add("reverse");
        bEv.setAttribute("stroke", "#4ade80");
      } else {
        $("sub-ev").textContent = "EV Standby";
        $("ev-dir-label").textContent = "Standby";
        $("t-ev-pwr").className = "row-v";
        bEv.classList.add("idle");
      }
      $("t-ev-pwr").textContent = this._fmtPower(evW);
      if (evSoc !== null) $("t-ev-soc").textContent = `${evSoc}%`;
      $("bar-ev").style.width = `${Math.min(100, (Math.abs(evW) / 11500) * 100)}%`;
    }
  }
}

customElements.define("kingston-powerflow-card", KingstonPowerflowCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "kingston-powerflow-card",
  name: "Kingston Powerflow Card",
  description: "Custom 3D Kingston live solar, battery, and grid powerflow card",
});
