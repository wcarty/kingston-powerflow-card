# Kingston Powerflow Card

A custom Home Assistant Lovelace card (`custom:kingston-powerflow-card`) featuring a dark-mode 3D isometric Kingston Model (W50-3288) home render with live animated solar, battery, grid, optional bi-directional EV (V2H), and AC compressor power flow.

## Features

- **Seamless dark-mode 3D render** with upper-roof solar panels, bare garage roof, two Enphase IQ Batteries, Enphase IQ Combiner, utility electric meter, underground conduit + pad-mounted transformer, and two AC condenser units.
- **Animated SVG power-flow beams** routed cleanly through the Enphase IQ Combiner hub.
- **5 Solar Microinverter Strings** breakdown + live progress bars.
- **Storage Reserve & Live ETA** (estimated time to full / to reserve).
- **Today's Energy & Helios Forecast strip** (Solar Today, Home Today, Net Grid Today, Forecast Left).
- **Live Weather Effects** over the 3D house (drifting clouds scaled by cloud cover %, animated falling rain/pouring streaks, storm lightning flashes, and sunny roof glow).
- **Optional Bi-Directional EV Charger (V2H)** & **Optional AC Compressor Pills** (hidden by default for a clean mobile layout).

## Installation

1. Copy `kingston-powerflow-card.js` and `kingston-3d-v7.jpg` into your Home Assistant `/config/www/` directory.
2. Add `/local/kingston-powerflow-card.js?v=1` as a **JavaScript Module** under **Settings → Dashboards → Resources**.
3. Add the card to your dashboard:

```yaml
type: custom:kingston-powerflow-card
title: Kingston Energy Monitor
image: /local/kingston-3d-v7.jpg
solar_entity: sensor.envoy_482523011874_current_power_production
home_entity: sensor.envoy_482523011874_current_power_consumption
grid_entity: sensor.envoy_482523011874_current_net_power_consumption
battery_power_entity: sensor.envoy_482523011874_current_battery_discharge
battery_soc_entity: sensor.envoy_482523011874_battery
battery_available_entity: sensor.envoy_482523011874_available_battery_energy
battery_reserve_entity: sensor.envoy_482523011874_reserve_battery_level
grid_status_entity: sensor.collar_482534007123_grid_status
weather_entity: weather.home
cloud_entity: sensor.helios_forecast_cloud_cover_6
solar_today_entity: sensor.enphase_energy_production_today_kwh
home_today_entity: sensor.enphase_energy_consumption_today_kwh
net_grid_today_entity: sensor.enphase_net_grid_today_kwh
solar_remaining_entity: sensor.helios_forecast_energy_today_remaining_6
strings:
  - name: String 1
    entity: sensor.microinverters_string_1_power
  - name: String 2
    entity: sensor.microinverters_string_2_power
  - name: String 3
    entity: sensor.microinverters_string_3_power
  - name: String 4
    entity: sensor.microinverters_string_4_power
  - name: String 5
    entity: sensor.microinverters_string_5_power
# Optional Bi-Directional EV Charger (V2H):
# ev_power_entity: sensor.your_ev_charger_power
# ev_soc_entity: sensor.your_ev_battery_soc
# ev_invert_sign: false
# Optional AC Compressor Pills:
# show_ac_pills: true
# ac_upstairs_entity: sensor.upstairs_air_compressor_6_1min
# ac_downstairs_entity: sensor.downstairs_air_conditioner_compressor_5_1min
```
