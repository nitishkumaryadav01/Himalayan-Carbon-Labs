# Himalayan Carbon Labs

**An AI-assisted, satellite-based Measurement, Reporting & Verification (MRV) platform that helps Van Panchayats and farmers in Uttarakhand measure forest carbon, prove it, and take it to the carbon market.**

Pilot region: **Uttarkashi District, Uttarakhand, India**
Status: **Early prototype (MVP).** The dashboard, map, estimator and report generator work today. The AI and satellite pipeline described below is the roadmap, and each section says clearly what is built and what is planned.

---

## Contents

1. [The problem](#1-the-problem)
2. [What we are building](#2-what-we-are-building)
3. [Current status](#3-current-status)
4. [How the MRV pipeline works](#4-how-the-mrv-pipeline-works)
5. [Where AI fits in](#5-where-ai-fits-in)
6. [Data sources](#6-data-sources)
7. [Carbon accounting method](#7-carbon-accounting-method)
8. [System architecture](#8-system-architecture)
9. [Repository structure](#9-repository-structure)
10. [Run it locally](#10-run-it-locally)
11. [Roadmap](#11-roadmap)
12. [Community, data ownership and ethics](#12-community-data-ownership-and-ethics)
13. [Limitations and honest caveats](#13-limitations-and-honest-caveats)
14. [Contributing](#14-contributing)
15. [Contact](#15-contact)

---

## 1. The problem

Forests in the Western Himalaya hold a large amount of carbon, and many are managed by Van Panchayats, which are community forest councils. In principle these communities could earn income from keeping that carbon in the ground. In practice almost none do, for three reasons:

- **Measurement is expensive.** Traditional forest carbon inventories need trained survey teams, steep-terrain access and months of field work.
- **Terrain and clouds defeat simple satellite methods.** Optical satellites saturate in dense forest, mountain shadows distort reflectance, and the monsoon hides the ground for months.
- **Buyers and verifiers need an audit trail.** Carbon credits are only worth something when every number can be traced back to data, method and a named person. Small communities rarely have the paperwork capacity for that.

The result is that the people who protect the forest are shut out of the market that is meant to reward them.

## 2. What we are building

Himalayan Carbon Labs combines three things in one open-source stack:

1. **Satellite observation** to map forest cover, canopy structure and change over time across a whole district.
2. **Plot-level field data** collected by local people to anchor the satellite estimate to real measurements.
3. **AI** to turn those inputs into calibrated carbon estimates with honest uncertainty, to flag problems early, and to explain the results in plain language to the people who own the forest.

The goal is a platform where a Van Panchayat can see its forest on a map, understand how much carbon it holds and how that is changing, and export a transparent report that an outside verifier can audit.

**Design principles**

- **Conservative by default.** When the data is uncertain, the platform reports the lower number.
- **Every number is traceable.** Each figure links to the data, model version and parameters that produced it.
- **AI assists, humans verify.** Models produce estimates and flags. They never sign off a credit. Verification stays with accredited third parties.
- **Built for rural users.** Simple language, Hindi support, low-bandwidth friendly, and offline field tools.
- **Open and affordable.** Open data, open code, and no per-hectare fees for communities.

## 3. Current status

| Component | Status | Notes |
|---|---|---|
| Project dashboard (area, credits, revenue) | Working | Driven by the estimator |
| Interactive map of Uttarkashi | Working | Satellite and street layers, district boundary from OpenStreetMap |
| Carbon estimator | Working, simplified | Uses a flat factor of 5 tCO2e per hectare per year as a placeholder |
| 5-page PDF carbon assessment report | Working | Generated in the browser, with map and charts |
| Google Earth Engine processing scripts | In progress | `gee-scripts/` |
| Biomass and carbon ML model | Planned | Needs field plot data for training and validation |
| Field data collection app | Planned | Offline-first plot forms |
| AI assistant for communities | Planned | Retrieval-based, multilingual |
| Backend API and database | Planned | See architecture below |
| Verification workflow and audit trail | Planned | Designed for third-party verifier access |

The numbers shown in the current demo (pool split, buffer, revenue share) are **illustrative working assumptions**, not verified measurements.

## 4. How the MRV pipeline works

MRV stands for Measurement, Reporting and Verification. The platform covers each stage.

### Measurement
1. **Define the project boundary.** A Van Panchayat boundary is drawn or uploaded as GeoJSON and stored with the signed agreement.
2. **Build the satellite stack.** Cloud-masked Sentinel-2 composites, Sentinel-1 radar, elevation, and canopy-height products are assembled for the boundary in Google Earth Engine.
3. **Collect field plots.** Local field assistants measure permanent plots: tree diameter at breast height, height, species, deadwood, litter and soil samples, with photos and GPS.
4. **Estimate carbon.** A model links the satellite stack to plot-measured biomass, then predicts carbon for every 10 m pixel in the boundary.
5. **Quantify uncertainty.** Every pixel and every project total carries an uncertainty range, and credits are calculated from the conservative end.

### Reporting
6. **Generate the report.** The platform produces the assessment report: project area, carbon by pool, net credits after buffer, projection, risks and method notes.
7. **Share with the community.** The same results are explained in plain language and local language through the assistant.

### Verification
8. **Check the data.** Automated checks compare satellite and plot estimates, detect forest loss, and flag anomalies for review.
9. **Keep an audit trail.** Inputs, code version, model version and outputs are recorded and fingerprinted so that results can be reproduced later.
10. **Hand over to a verifier.** An accredited third-party verifier gets read access to the full evidence pack. Only they can validate credits.

## 5. Where AI fits in

AI is used where it helps and kept away from where it should not decide. These are the planned components.

### 5.1 Biomass and carbon estimation model
- Learns the relationship between satellite signals and field-measured biomass.
- Inputs: Sentinel-2 bands and indices, Sentinel-1 backscatter, elevation, slope, aspect, canopy-height and LiDAR-derived footprints.
- Candidate methods: gradient-boosted trees and random forests as the baseline, with deep learning on image patches tested afterwards. Complexity is added only if it beats the baseline on held-out plots.
- Handles known Himalayan problems: spectral saturation in dense canopy (radar and canopy height help here), topographic shadow (terrain correction) and cloud cover (radar and temporal compositing).
- **Spatial cross-validation** is used so that accuracy is not overstated by testing on plots next to training plots.

### 5.2 Uncertainty and conservative crediting
- Quantile regression or bootstrap ensembles give a prediction interval for every pixel.
- Project totals propagate that uncertainty. Credits are issued from a conservative bound, not the mean.

### 5.3 Forest change and risk detection
- Time-series models on Sentinel-2 and Sentinel-1 detect clearing, degradation, fire scars and landslides.
- Alerts go to the Van Panchayat and the project team when a monitored area changes.
- This feeds the permanence-buffer calculation and the risk section of each report.

### 5.4 Data quality checks
- Flags impossible or suspicious plot entries, such as a tree height inconsistent with its diameter or a GPS point outside the boundary.
- Compares plot values with the satellite estimate and queues large gaps for human review.

### 5.5 AI assistant for communities
- A chat assistant that explains carbon credits, the MRV process, and the project’s own results in simple language.
- Answers come from the project’s documents, agreements and data (retrieval-augmented generation), so it cites the source instead of inventing answers.
- Planned support for Hindi and an English fallback, with voice input for low-literacy users.
- The model layer is swappable. The current plan uses Google’s open Gemma models, with the backend written so that another model or API can replace them without changing the app.
- The assistant explains and guides. It does not give legal or financial advice, and it is not a decision-maker on credits.

### 5.6 Report drafting
- Language models help draft the narrative parts of the report from structured results. Every number in a report comes from the computation layer, never from generated text.

## 6. Data sources

| Data | Used for | Source |
|---|---|---|
| Sentinel-2 surface reflectance (10 m) | Vegetation, canopy and change | Copernicus, via Google Earth Engine (`COPERNICUS/S2_SR_HARMONIZED`) |
| Sentinel-1 SAR | Biomass signal that sees through clouds, structure | Copernicus, via Google Earth Engine (`COPERNICUS/S1_GRD`) |
| GEDI and ICESat-2 | Canopy height and structure footprints used as training signal | NASA GEDI (L4A biomass product in Earth Engine) and ICESat-2 ATL08 (NSIDC) |
| Hansen Global Forest Change | Historical forest loss | University of Maryland, via Earth Engine |
| Elevation (SRTM or Copernicus DEM) | Terrain correction, elevation bands | NASA and ESA |
| Soil organic carbon maps | Prior for the soil pool | ISRIC SoilGrids |
| Field plots | Ground truth for training and validation | Collected by the project |
| Administrative boundaries | District and project extent | OpenStreetMap, Survey of India references, Van Panchayat records |

Check each dataset’s licence and version before publishing results.

## 7. Carbon accounting method

Carbon is tracked in the five pools defined by the IPCC: above-ground biomass, below-ground biomass, deadwood, litter and soil organic carbon. The dashboard groups deadwood and litter together.

```text
Carbon stock (tC)   = Biomass (t dry matter) × carbon fraction     (IPCC default about 0.47)
CO2 equivalent      = Carbon (tC) × 44 / 12
Net removals        = (Stock at time t − Stock at baseline) − leakage − uncertainty deduction
Creditable amount   = Net removals × (1 − permanence buffer)
Revenue             = Creditable amount × price per credit
Community revenue   = Revenue × agreed Van Panchayat share
```

- **Above-ground biomass** is predicted by the model and calibrated with plot allometry. Region-appropriate allometric and volume equations (for example, those used by the Forest Survey of India) are preferred over generic ones.
- **Below-ground biomass** uses root-to-shoot ratios suited to the forest type.
- **Soil organic carbon** combines soil maps with field sampling, because it is the pool that satellites see least.
- **Permanence buffer** is a share of credits held back to cover fire, landslide and other reversal risk.
- **Baseline** is set before the project starts, using historical imagery.

Credits only exist once a recognised standard has validated the method and an accredited verifier has verified the results. We plan to align with established registries, such as Verra (VCS) and Gold Standard, and with India’s emerging domestic carbon market rules, and to confirm which methodology applies before any claim is made.

## 8. System architecture

```mermaid
flowchart LR
    subgraph Sources
      S2[Sentinel-2]
      S1[Sentinel-1 SAR]
      LD[GEDI / ICESat-2]
      FD[Field plots app]
    end
    subgraph Processing
      GEE[Google Earth Engine scripts]
      ML[Biomass and carbon model]
      QC[Quality checks and change alerts]
    end
    subgraph Platform
      API[Backend API]
      DB[(Database and audit log)]
      LLM[AI assistant - retrieval + LLM]
    end
    subgraph Users
      UI[Web dashboard and report]
      VP[Van Panchayat and farmers]
      VER[Third-party verifier]
    end
    S2 --> GEE
    S1 --> GEE
    LD --> GEE
    GEE --> ML
    FD --> ML
    ML --> QC
    QC --> API
    API <--> DB
    API <--> LLM
    API --> UI
    UI --> VP
    DB --> VER
```

## 9. Repository structure

Folders marked *(planned)* are part of the design and may not exist yet.

```text
├── index.html          # Website: dashboard, map, estimator, 5-page report
├── style.css           # Styling for the site and the A4 report pages
├── script.js           # Map, charts, estimator and PDF export
├── backend/            # (planned) API for the AI assistant and data services
├── data/               # (planned) Sample datasets and mock JSON
├── docs/               # (planned) Method notes, project design documents
├── forms/              # (planned) Farmer and Van Panchayat agreement templates
├── gee-scripts/        # Google Earth Engine satellite processing code
└── readme.md
```

`script.js` replaces the earlier `map-chart.js` and `calculator-report.js`.

## 10. Run it locally

The site is plain HTML, CSS and JavaScript. Libraries (Leaflet, Chart.js, html2pdf) load from CDNs, so it needs an internet connection.

```bash
git clone https://github.com/utkarsh-singh-1729/Himalayan-Carbon-Labs.git
cd Himalayan-Carbon-Labs
python3 -m http.server 8000
# open http://localhost:8000
```

Serving over `http://localhost` is better than opening the file directly, because map tiles and the PDF export behave more reliably.

## 11. Roadmap

**Phase 1: Prototype (done)**
- [x] Dashboard, interactive map, carbon estimator
- [x] Five-page PDF assessment report

**Phase 2: Data foundation**
- [ ] Define the first project boundary with a Van Panchayat
- [ ] Earth Engine pipeline for cloud-free Sentinel-2 and Sentinel-1 composites
- [ ] Baseline forest cover and historical loss for Uttarkashi
- [ ] Publish a sample dataset in `data/`

**Phase 3: Field data**
- [ ] Plot design: number, size and placement across elevation bands
- [ ] Offline-first mobile form for plot measurements
- [ ] First field campaign, with local assistants trained
- [ ] Soil sampling protocol

**Phase 4: AI carbon model**
- [ ] Baseline model on plot data (random forest or gradient boosting)
- [ ] Spatial cross-validation and published accuracy metrics
- [ ] Uncertainty quantification and conservative crediting
- [ ] Replace the flat 5 tCO2e per hectare factor in the estimator with model outputs

**Phase 5: Monitoring and verification**
- [ ] Forest change and fire or landslide alerts
- [ ] Automated plot quality checks
- [ ] Audit trail with versioned data, code and models
- [ ] Evidence pack export for third-party verifiers

**Phase 6: Community AI assistant**
- [ ] Retrieval over project documents and results
- [ ] Hindi interface and voice input
- [ ] User testing with Van Panchayat members

**Phase 7: Scale**
- [ ] Extend to other districts of Uttarakhand
- [ ] Select a standard and methodology, and prepare for validation
- [ ] Open API for other community-forest projects

## 12. Community, data ownership and ethics

- **Free, prior and informed consent.** No forest is mapped or enrolled without the community’s agreement, in a language they understand. Templates for this live in `forms/`.
- **Data belongs to the community.** Boundaries, plot data and results are owned by the Van Panchayat. They can export or delete them.
- **Transparent benefit sharing.** The revenue split is written down, published to every household, and shown in reports.
- **No guarantees.** We never promise a price, a payout or a timeline.
- **Privacy.** Personal data of farmers is kept apart from project data and is not shared without consent.
- **Responsible AI.** Models are documented, their accuracy and limits are published, and every automated flag can be overruled by a person.

## 13. Limitations and honest caveats

- The current estimator is a **planning tool**. Its factor, buffer and revenue share are assumptions, and its outputs are **not verified carbon credits** and must not be sold or claimed as offsets.
- Satellite-only biomass estimates in steep, dense Himalayan forest carry large errors. Field data is what makes the estimates trustworthy, which is why the plan depends on it.
- Credit prices vary by standard, buyer and year, and the revenue figures are only scenarios.
- Which carbon standard and methodology apply to community forests in Uttarakhand has to be confirmed with the relevant registry and Indian regulations before any credit is issued.
- AI models can be wrong. They support the people doing the work, and they do not replace field measurement or accredited verification.

## 14. Contributing

Contributions are welcome, especially from remote sensing, forestry, machine learning, GIS and community-development backgrounds.

1. Open an issue to describe what you would like to work on.
2. Fork the repository and create a branch.
3. Keep changes focused, and explain your method and data sources.
4. Open a pull request.

Useful places to start: Earth Engine scripts, field data forms, translating the assistant into Hindi, validating allometric equations for Himalayan species, and test data.

## 15. Contact

**Himalayan Carbon Labs**
Block B, Government Institute of Technology Baun, Uttarkashi, Uttarakhand 249193, India
Email: businessutkarsh22@gmail.com
Phone: +91 9453756580
Office hours: Monday to Friday, 9:30 am to 5:30 pm IST. Field visits by appointment.

**Licence:** not yet chosen. Add a `LICENSE` file (for example MIT or Apache-2.0 for code, and CC BY for documentation and data) before accepting outside contributions.

© 2026 Himalayan Carbon Labs
