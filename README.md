# CityScout 📍

A single-screen React Native app where you long-press a map to drop a pin and get an AI-generated summary of that location — including history, a fun fact, and a local food recommendation.

## Setup

```bash
git clone https://github.com/codyrutscher/city-scout-repo.git
cd city-scout-repo
npm install
```

Create a `.env` file in the project root (see `.env.example`):

```
OPENAI_API_KEY=sk-your-key-here
```

Get a key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys).

## Running

### Web

```bash
npx expo start --web
```

Open `http://localhost:8081` in your browser. Long-press (click and hold ~700ms) or right-click the map to drop a pin.

### Mobile (iOS / Android)

```bash
npx expo start
```

Scan the QR code with [Expo Go](https://expo.dev/go). Long-press the map to drop a pin.

## How It Works

Everything lives in `App.js`. The flow when you drop a pin:

1. **Coordinates captured** — the map's long-press handler stores the latitude/longitude in state
2. **Reverse geocoding** — the coordinates are sent to [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) to resolve a city and country name
3. **LLM call** — the city name is sent to OpenAI's `gpt-4o-mini` model via a `fetch` POST to `/v1/chat/completions`. The prompt asks for a structured JSON response with three fields: `summary`, `fact`, and `food`
4. **Display** — the parsed JSON populates an animated bottom panel

The prompt is designed to return parseable JSON directly:

```
Provide a brief interesting summary of {city}.
Return ONLY valid JSON: {"city":"...","summary":"...","fact":"...","food":"..."}
```

### Platform-specific maps

The map component uses React Native's platform file extensions to avoid bundling native-only code on web:

- `MapComponent.native.js` — uses `react-native-maps` (Apple/Google Maps)
- `MapComponent.web.js` — uses [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles

## Tech Stack

- [Expo](https://expo.dev/) (React Native)
- [react-native-maps](https://github.com/react-native-maps/react-native-maps) (iOS/Android)
- [Leaflet](https://leafletjs.com/) (Web)
- [OpenAI GPT-4o-mini](https://platform.openai.com/docs/models/gpt-4o-mini)
- [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) (reverse geocoding)
