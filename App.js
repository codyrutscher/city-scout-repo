import { useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Platform,
} from "react-native";
import MapComponent from "./MapComponent";
import { OPENAI_API_KEY } from "@env";

const PANEL_HEIGHT = 320;
const INITIAL_REGION = {
  latitude: 40.7128,
  longitude: -74.006,
  latitudeDelta: 30,
  longitudeDelta: 30,
};

export default function App() {
  const [pin, setPin] = useState(null);
  const [locationName, setLocationName] = useState("");
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const panelY = useRef(new Animated.Value(PANEL_HEIGHT)).current;

  const showPanel = () => {
    Animated.spring(panelY, {
      toValue: 0,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const hidePanel = () => {
    Animated.timing(panelY, {
      toValue: PANEL_HEIGHT,
      duration: 250,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const reverseGeocode = async (latitude, longitude) => {
    try {
      const res = await fetch(
        "https://nominatim.openstreetmap.org/reverse?lat=" +
          latitude + "&lon=" + longitude +
          "&format=json&accept-language=en",
        { headers: { "User-Agent": "CityScout/1.0" } }
      );
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.state || "";
      const country = addr.country || "";
      const name = [city, country].filter(Boolean).join(", ");
      console.log("Geocode result:", name, data.address);
      return name || "Unknown location";
    } catch (e) {
      console.log("Geocode error:", e);
      return latitude.toFixed(4) + ", " + longitude.toFixed(4);
    }
  };

  const fetchAISummary = async (cityName) => {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + OPENAI_API_KEY,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content:
              "Provide a brief interesting summary of " +
              cityName +
              ". Return ONLY valid JSON with this exact structure, no markdown: " +
              '{"city":"' + cityName + '","summary":"One sentence about its history.","fact":"One fun fact.","food":"One local food recommendation."}',
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      }),
    });
    if (!response.ok) {
      const errBody = await response.text();
      console.log("AI API error:", response.status, errBody);
      throw new Error("API error: " + response.status);
    }
    const data = await response.json();
    console.log("AI response:", data.choices[0].message.content);
    return JSON.parse(data.choices[0].message.content.trim());
  };

  const handleLongPress = async (event) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setPin({ latitude, longitude });
    setAiData(null);
    setError(null);
    setLoading(true);
    showPanel();
    try {
      const name = await reverseGeocode(latitude, longitude);
      setLocationName(name);
      const result = await fetchAISummary(name);
      setAiData(result);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    hidePanel();
    setTimeout(() => {
      setPin(null);
      setAiData(null);
      setLocationName("");
      setError(null);
    }, 300);
  };

  return (
    <View style={styles.container}>
      <MapComponent
        style={styles.map}
        initialRegion={INITIAL_REGION}
        pin={pin}
        onLongPress={handleLongPress}
      />
      {!pin && (
        <View style={styles.hint} pointerEvents="none">
          <Text style={styles.hintText}>Long-press anywhere to drop a pin</Text>
        </View>
      )}
      {pin && (
        <Animated.View
          style={[styles.panel, { transform: [{ translateY: panelY }] }]}
        >
          <View style={styles.panelHandle} />
          <Text style={styles.cityName}>{locationName || "Loading..."}</Text>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3498db" />
              <Text style={styles.loadingText}>Asking AI about this place...</Text>
            </View>
          )}
          {error && <Text style={styles.errorText}>{error}</Text>}
          {aiData && (
            <View style={styles.aiContent}>
              <Text style={styles.sectionLabel}>Summary</Text>
              <Text style={styles.sectionText}>{aiData.summary}</Text>
              <Text style={styles.sectionLabel}>Fun Fact</Text>
              <Text style={styles.sectionText}>{aiData.fact}</Text>
              <Text style={styles.sectionLabel}>Local Food</Text>
              <Text style={styles.sectionText}>{aiData.food}</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClear}
            accessibilityRole="button"
            accessibilityLabel="Clear pin and close panel"
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  hint: {
    position: "absolute",
    top: 40,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 1000,
  },
  hintText: { color: "#fff", fontSize: 14 },
  panel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: PANEL_HEIGHT,
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    zIndex: 1000,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 10,
  },
  panelHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#ccc",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  cityName: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 10,
    color: "#2c3e50",
  },
  loadingContainer: { alignItems: "center", paddingVertical: 20 },
  loadingText: { marginTop: 8, color: "#7f8c8d", fontSize: 14 },
  errorText: { color: "#e74c3c", fontSize: 14, marginVertical: 8 },
  aiContent: { flex: 1 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3498db",
    marginTop: 6,
  },
  sectionText: {
    fontSize: 14,
    color: "#34495e",
    lineHeight: 20,
    marginBottom: 2,
  },
  clearButton: {
    backgroundColor: "#e74c3c",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  clearButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
