import React from "react";
import MapView, { Marker } from "react-native-maps";

export default function MapComponent({ style, initialRegion, pin, onLongPress }) {
  return (
    <MapView
      style={style}
      initialRegion={initialRegion}
      onLongPress={onLongPress}
    >
      {pin && <Marker coordinate={pin} pinColor="#e74c3c" />}
    </MapView>
  );
}
