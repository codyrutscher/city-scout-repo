import React, { useEffect, useRef, useCallback } from "react";

export default function WebMap({ initialRegion, pin, onLongPress }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const onLongPressRef = useRef(onLongPress);
  const pressTimerRef = useRef(null);

  // Keep callback ref fresh so the closure in initMap always calls the latest
  useEffect(() => {
    onLongPressRef.current = onLongPress;
  }, [onLongPress]);

  const clearTimer = useCallback(() => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    // Inject Leaflet CSS
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => initMap();
    document.head.appendChild(script);

    return () => {
      clearTimer();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const initMap = () => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const L = window.L;

    // Disable default dragging so mousedown doesn't immediately start a drag
    const map = L.map(mapRef.current, {
      dragging: true,
    }).setView([initialRegion.latitude, initialRegion.longitude], 3);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    // Use contextmenu (right-click) as a reliable alternative,
    // plus a manual long-press via pointer events on the container
    map.on("contextmenu", (e) => {
      e.originalEvent.preventDefault();
      onLongPressRef.current({
        nativeEvent: {
          coordinate: { latitude: e.latlng.lat, longitude: e.latlng.lng },
        },
      });
    });

    mapInstanceRef.current = map;

    // Long-press via pointer events on the map container
    const container = map.getContainer();
    let startPos = null;

    container.addEventListener("pointerdown", (e) => {
      startPos = { x: e.clientX, y: e.clientY };
      clearTimer();
      pressTimerRef.current = setTimeout(() => {
        // Convert pixel position to lat/lng
        const point = L.point(
          e.clientX - container.getBoundingClientRect().left,
          e.clientY - container.getBoundingClientRect().top
        );
        const latlng = map.containerPointToLatLng(point);
        onLongPressRef.current({
          nativeEvent: {
            coordinate: { latitude: latlng.lat, longitude: latlng.lng },
          },
        });
        pressTimerRef.current = null;
      }, 700);
    });

    container.addEventListener("pointermove", (e) => {
      if (startPos) {
        const dx = e.clientX - startPos.x;
        const dy = e.clientY - startPos.y;
        if (Math.sqrt(dx * dx + dy * dy) > 10) {
          clearTimer();
        }
      }
    });

    container.addEventListener("pointerup", () => {
      clearTimer();
      startPos = null;
    });

    container.addEventListener("pointercancel", () => {
      clearTimer();
      startPos = null;
    });
  };

  useEffect(() => {
    const L = window.L;
    if (!mapInstanceRef.current || !L) return;

    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    if (pin) {
      markerRef.current = L.marker([pin.latitude, pin.longitude]).addTo(
        mapInstanceRef.current
      );
    }
  }, [pin]);

  return (
    <div
      ref={mapRef}
      style={{ flex: 1, width: "100%", height: "100%" }}
    />
  );
}
