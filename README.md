# BigQuery Release Notes Explorer

A modern, interactive developer dashboard designed to fetch, parse, search, and filter official Google Cloud BigQuery release notes and updates. Built with a Flask backend and a responsive vanilla Javascript frontend.

## Features

- **Live Synchronization & Cache**: Retrieves the official Google Cloud Atom release notes feed and caches it in memory (10-minute expiry) to guarantee fast performance and bypass rate limits.
- **Granular Filtering**: Filter updates dynamically by types (e.g., Features, Announcements, Issues, Deprecated, General).
- **Keyword Search**: Instant real-time keyword search with safe inline HTML text highlighting.
- **Dual View Layouts**: Toggle between a structured vertical **Timeline View** and a modern multi-column **Grid Card View**.
- **Interactive Actions**: Tweet specific updates directly or copy direct anchor links to share.
- **Resilient Fallback**: Gracefully falls back to stale cache data if the external feed is unreachable.

## Tech Stack

- **Backend**: Python 3, Flask, Requests, BeautifulSoup4 (XML parsing)
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), Vanilla CSS (custom variables, glassmorphism), FontAwesome icons

## Directory Structure

```text
bigquery-release-notes-app/
├── static/
│   ├── app.js          # Client-side state, event listeners, and UI rendering
│   └── style.css       # Custom styles, transitions, grid/timeline layout definitions
├── templates/
│   └── index.html      # Main HTML dashboard template
├── app.py              # Main Flask server, cache coordinator, and XML parser
├── verify_parser.py    # Test utility for parsing validation
├── requirements.txt    # Python dependencies list
└── README.md           # Project documentation
```

## Getting Started

### Prerequisites

- Python 3.8 or higher installed on your system.

### Setup Instructions

1. **Clone the repository** (if not already local):
   ```bash
   git clone https://github.com/<your-username>/Malaika_Rehman-event-talks-app.git
   cd Malaika_Rehman-event-talks-app
   ```

2. **Set up a Virtual Environment**:
   ```bash
   python -m venv venv
   ```

3. **Activate the Virtual Environment**:
   - **Windows PowerShell**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Windows Command Prompt**:
     ```cmd
     .\venv\Scripts\activate.bat
     ```
   - **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```

4. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

### Running the Application

Start the Flask development server:
```bash
python app.py
```

The application will start on `http://127.0.0.1:5000/`. Open this URL in your web browser to explore the dashboard.

## API Endpoints

### `GET /api/releases`
Returns the parsed and structured release notes in JSON format.

**Sample Response**:
```json
{
  "success": true,
  "source": "live",
  "last_updated": 1719000000.0,
  "releases": [
    {
      "date": "June 15, 2026",
      "updated": "2026-06-15T00:00:00Z",
      "link": "https://cloud.google.com/bigquery/docs/release-notes",
      "items": [
        {
          "type": "Feature",
          "content": "Description of the new feature..."
        }
      ]
    }
  ]
}
```
