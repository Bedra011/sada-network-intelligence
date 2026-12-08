# Sada Network Intelligence · صدى

**English** · [العربية](README.ar.md)

Find telecom customers who suffer poor network quality **without ever complaining**, diagnose why, recommend the cheapest effective fix, and rank which areas to review first.

[![Live demo](https://img.shields.io/badge/Live_demo-onrender.com-4fd1e8)](https://sada-network-intelligence.onrender.com)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?logo=scikitlearn&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-396CB2)

![Dashboard](public/images/dashboard.png)

> Built for the Telethon 2026 telecom solutions hackathon.

## The problem

Operators learn about network problems when customers complain or when a whole tower's average degrades. Most affected customers never complain: they quietly churn. Tower-level averages also hide degraded pockets inside towers that look healthy.

## How it works

| Step | What happens | Technique |
|---|---|---|
| **1. Detect** | Score every line's experience from 0 to 100 and flag abnormal patterns | Experience score + Isolation Forest |
| **2. Diagnose** | Attribute the cause: tower congestion, weak indoor coverage, old device, or plan throttling | Random Forest on passive network logs, with rule fallback |
| **3. Predict** | Estimate each customer's churn risk | Gradient Boosting, out-of-fold |
| **4. Optimize** | Pick the cheapest credit tier (0 / 10 / 25 / 50 SAR) that maximizes net retained value | Per-customer value optimizer |
| **5. Prioritize** | Aggregate results into ~5 km analysis cells and rank them by exposure | Area aggregation with k-anonymity |

All diagnosis uses passive network records only. Sada never runs active probes on customer devices.

## Real vs. simulated data

| Layer | Type | Source |
|---|---|---|
| Tower sites: 286 in Riyadh (222 towers, 64 masts) | **Real** | OpenStreetMap; ownership unverified for 285 sites |
| Customers, network KPIs, load, complaints | **Simulated** | Generated around 263 eligible real sites |
| Al-Yasmeen district study (2022) | **Reference** | Published figures only, not used as a GIS layer |

Every number in the UI carries a badge showing its type. No site is attributed to a specific operator.

## Results on simulated data

| Metric | Traditional | Sada |
|---|---|---|
| Silent-sufferer recall | 45.9% | **72.9%** |
| Detection precision | 46.7% | **96.4%** |
| Diagnosis accuracy | — | 97.1% |
| Churn prediction (AUC) | — | 0.83 |
| Compensation saved vs. flat credit | — | 79.4% |

> These results come from data we generated. They show the logic works end to end; they do not prove performance on a live network. See [methodology and limits](docs/methodology.md).

## Screenshots

| Network map | Silent signals |
|---|---|
| ![Network map](public/images/network-map.png) | ![Silent signals](public/images/silent-customers.png) |
| **Diagnostics** | **Data sources** |
| ![Diagnostics](public/images/diagnostics.png) | ![Data sources](public/images/data-sources.png) |

**Pages:** Dashboard · Network map (geographic and analytical views, search, layers, dark or satellite basemap, 24-hour timeline) · Silent signals · Diagnostics · Predictions · Data sources with a quality report. Areas and sites export to CSV. The interface is Arabic (RTL).

## Privacy by design

- Results are shown per area, never per person.
- Any area or tower with fewer than 30 customers is suppressed (configurable via `SADA_MIN_GROUP_SIZE`).
- Customer-level endpoints return `403` unless `SADA_CUSTOMER_LEVEL=true`, intended for an operator's internal environment only.
- No names, phone numbers, or national IDs. Sada drafts messages but never contacts customers directly.

Details: [docs/privacy.md](docs/privacy.md).

## Quick start

Requirements: Python 3.12+ and Node.js 20+.

```bash
pip install -r requirements.txt
npm install
npm run data:demo
```

Then, in two terminals:

```bash
npm run api     # http://localhost:8000  (interactive docs at /docs)
npm run dev     # http://localhost:3000
```

Tests: `npm run test:api` and `npm run lint`.

## Deployment

The repository deploys to [Render](https://render.com) as a single Docker service: the frontend is built to static files and served by FastAPI alongside the API.

1. Sign in to Render with GitHub.
2. **New → Web Service** → select this repository. Render detects the `Dockerfile`.
3. Choose the **Free** plan → **Deploy**.

Models are trained once during the Docker build and cached, so the server starts in about a second. The free plan sleeps after 15 minutes of inactivity; the first visit afterwards takes about a minute.

The basemap (Esri dark gray or satellite imagery, no API key) needs internet access. Offline, the tower and area layers still render on a dark background.

## Tech stack

| Layer | Tools |
|---|---|
| Analytics | Python, pandas, NumPy, scikit-learn |
| Backend | FastAPI, Pydantic, pytest |
| Frontend | Next.js 15, React 19, TypeScript, MapLibre GL, Tajawal font |
| Deployment | Docker, Render |

## Project structure

```
sada-network-intelligence/
├── data/
│   ├── demo/                      simulated data (generated)
│   └── real/infrastructure/       real tower sites from OpenStreetMap
├── models/                        analytics, aggregation, data quality
├── backend/                       FastAPI app and tests
├── src/
│   ├── app/                       Next.js pages
│   ├── components/                map, charts, cards
│   ├── features/                  dashboard · network-map · silent-customers · diagnostics · predictions · data-sources
│   └── services/ · lib/ · types/
├── scripts/                       data generation, model cache, screenshots
├── docs/                          architecture, API, data, methodology, privacy, maps
└── Dockerfile
```

## Documentation

[Architecture](docs/architecture.md) · [API reference](docs/api.md) · [Data contract](docs/data-contract.md) · [Methodology](docs/methodology.md) · [Privacy](docs/privacy.md) · [Maps and licensing](docs/maps-and-licensing.md) · [Al-Yasmeen reference](docs/research-reference.md)

The detailed docs are written in Arabic.

## Data attribution

- Tower sites © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the ODbL.
- Basemap tiles © Esri and its data providers.
