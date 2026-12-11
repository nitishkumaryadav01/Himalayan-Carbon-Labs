# Himalayan Carbon Labs


A satellite-based Measurement Reporting & Verification Platform designed to help Uttarakhand's farmers and Van Panchayats carbon credit. 

We are building this solve a real problem: measuring forest carbon credit biomass is expensive, but our open-source stack makes it accessible for rural communities.


##  What's inside?

*   **Interactive Dashboard:** Real-time tracking of mapped area, estimated credits.
*   **GIS Map Integration:** Leaflet.js map showing the pilot area boundaries in Uttarkashi.
*   **AI Chat Assistant (Gemma 4):** A localized assistant that helps farmers understand carbon credit calculations and MRV processes in simple terms.
*   **PDF Export:** One-click report generation for sharing data with stakeholders.


##  Repository Structure

```text
├── backend/          # Node.js/Python API handling Gemini API requests
├── data/             # Sample datasets and mock JSON files
├── docs/             # Project documentation and DPRs
├── forms/            # Farmer/Van Panchayat agreement templates
├── frontend/src/     # Main UI components (Leaflet, Chart.js)
├── gee-scripts/      # Google Earth Engine satellite processing code
├── calculator-report.js # Logic for credit calculation and PDF generation
├── map-chart.js      # Leaflet map and Chart.js initialization
├── index.html        # Main dashboard interface
└── readme.md
