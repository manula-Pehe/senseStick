import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

const LEAFLET_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([7.8731, 80.7718], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    var originMarker = null;
    var destMarker = null;
    var routeLine = null;

    function clearRoute() {
      if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
      if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
      if (destMarker) { map.removeLayer(destMarker); destMarker = null; }
    }

    function drawRoute(originLat, originLng, destLat, destLng, coords) {
      clearRoute();

      originMarker = L.marker([originLat, originLng]).addTo(map).bindPopup('Start');
      destMarker = L.marker([destLat, destLng]).addTo(map).bindPopup('Destination');

      var latlngs = coords.map(function(c) { return [c[1], c[0]]; });
      routeLine = L.polyline(latlngs, { color: '#6B4EFF', weight: 5 }).addTo(map);

      map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
    }

    function setCenter(lat, lng, zoom) {
      map.setView([lat, lng], zoom || 14);
    }

    // Receive messages from React Native
    document.addEventListener('message', handleMessage);
    window.addEventListener('message', handleMessage);

    function handleMessage(event) {
      try {
        var data = JSON.parse(event.data);
        if (data.type === 'DRAW_ROUTE') {
          drawRoute(data.originLat, data.originLng, data.destLat, data.destLng, data.coords);
        } else if (data.type === 'SET_CENTER') {
          setCenter(data.lat, data.lng, data.zoom);
        } else if (data.type === 'CLEAR_ROUTE') {
          clearRoute();
        }
      } catch (e) {
        // ignore malformed messages
      }
    }

    // Let RN know the map is ready
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
  </script>
</body>
</html>
`;

export default function NavigationScreen({ navigation }) {
  const webviewRef = useRef(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [routing, setRouting] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null); // { distanceKm, durationMin }
  const [mapReady, setMapReady] = useState(false);
  const [origin, setOrigin] = useState(null); // { lat, lng }

  // Geocode search text via Nominatim (OSM's free geocoder)
  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setResults([]);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&limit=5&countrycodes=lk`;

      const res = await fetch(url, {
        headers: {
          'User-Agent': 'SmartCaneApp/1.0',
        },
      });
      const data = await res.json();
      setResults(data);

      if (data.length === 0) {
        Alert.alert('No results', 'Try a different search term.');
      }
    } catch (err) {
      Alert.alert('Search failed', 'Could not reach the location search service.');
    } finally {
      setSearching(false);
    }
  };

  // Get current device location (fallback: fixed point if permission denied)
  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      // Using browser-less fallback via navigator if available in RN Web,
      // otherwise this expects expo-location to be installed.
      try {
        // eslint-disable-next-line global-require
        const Location = require('expo-location');
        (async () => {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            resolve(null);
            return;
          }
          const loc = await Location.getCurrentPositionAsync({});
          resolve({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        })();
      } catch (e) {
        resolve(null);
      }
    });
  };

  const handleSelectResult = async (item) => {
    setResults([]);
    setQuery(item.display_name);
    setRouteInfo(null);
    setRouting(true);

    const destLat = parseFloat(item.lat);
    const destLng = parseFloat(item.lon);

    let originCoords = origin;
    if (!originCoords) {
      originCoords = await getCurrentLocation();
      if (!originCoords) {
        // Fallback: center of Sri Lanka if location unavailable
        originCoords = { lat: 7.8731, lng: 80.7718 };
        Alert.alert(
          'Location unavailable',
          'Using a default starting point since your location could not be determined.'
        );
      }
      setOrigin(originCoords);
    }

    await fetchRoute(originCoords, { lat: destLat, lng: destLng });
  };

  // Fetch route from public OSRM API
  const fetchRoute = async (originCoords, destCoords) => {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.lat};${destCoords.lng},${destCoords.lat}?overview=full&geometries=geojson`;

      const res = await fetch(url);
      const data = await res.json();

      if (!data.routes || data.routes.length === 0) {
        Alert.alert('No route found', 'Could not calculate a route to this destination.');
        setRouting(false);
        return;
      }

      const route = data.routes[0];
      const coords = route.geometry.coordinates; // [ [lng, lat], ... ]

      setRouteInfo({
        distanceKm: (route.distance / 1000).toFixed(1),
        durationMin: Math.round(route.duration / 60),
      });

      webviewRef.current?.postMessage(
        JSON.stringify({
          type: 'DRAW_ROUTE',
          originLat: originCoords.lat,
          originLng: originCoords.lng,
          destLat: destCoords.lat,
          destLng: destCoords.lng,
          coords,
        })
      );
    } catch (err) {
      Alert.alert('Routing failed', 'Could not reach the routing service.');
    } finally {
      setRouting(false);
    }
  };

  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        setMapReady(true);
      }
    } catch (e) {
      // ignore
    }
  };

  const handleClearRoute = () => {
    setRouteInfo(null);
    setQuery('');
    setResults([]);
    webviewRef.current?.postMessage(JSON.stringify({ type: 'CLEAR_ROUTE' }));
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{'‹ Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Navigation</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.searchBarWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search destination..."
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch} disabled={searching}>
          {searching ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.searchButtonText}>Go</Text>
          )}
        </TouchableOpacity>
      </View>

      {results.length > 0 && (
        <FlatList
          style={styles.resultsList}
          data={results}
          keyExtractor={(item, index) => `${item.place_id || index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.resultItem}
              onPress={() => handleSelectResult(item)}
            >
              <Text style={styles.resultText} numberOfLines={2}>
                {item.display_name}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      <View style={styles.mapWrap}>
        <WebView
          ref={webviewRef}
          originWhitelist={['*']}
          source={{ html: LEAFLET_HTML }}
          style={styles.map}
          onMessage={handleWebViewMessage}
          javaScriptEnabled
          domStorageEnabled
        />
        {!mapReady && (
          <View style={styles.mapLoadingOverlay}>
            <ActivityIndicator color="#6B4EFF" size="large" />
          </View>
        )}
        {routing && (
          <View style={styles.mapLoadingOverlay}>
            <ActivityIndicator color="#6B4EFF" size="large" />
            <Text style={styles.routingText}>Calculating route...</Text>
          </View>
        )}
      </View>

      {routeInfo && (
        <View style={styles.routeInfoBar}>
          <View>
            <Text style={styles.routeInfoLabel}>Distance</Text>
            <Text style={styles.routeInfoValue}>{routeInfo.distanceKm} km</Text>
          </View>
          <View>
            <Text style={styles.routeInfoLabel}>Est. Time</Text>
            <Text style={styles.routeInfoValue}>{routeInfo.durationMin} min</Text>
          </View>
          <TouchableOpacity style={styles.clearButton} onPress={handleClearRoute}>
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
  },
  backText: { color: '#6B4EFF', fontSize: 15, fontWeight: '600', width: 50 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1B1B3A' },
  searchBarWrap: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    marginRight: 8,
  },
  searchButton: {
    backgroundColor: '#6B4EFF',
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  resultsList: {
    maxHeight: 180,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  resultItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  resultText: { fontSize: 13, color: '#1B1B3A' },
  mapWrap: { flex: 1, marginHorizontal: 16, borderRadius: 12, overflow: 'hidden', marginBottom: 12 },
  map: { flex: 1 },
  mapLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  routingText: { marginTop: 10, color: '#6B4EFF', fontWeight: '600' },
  routeInfoBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F5F5FA',
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    paddingVertical: 14,
  },
  routeInfoLabel: { color: '#888888', fontSize: 12, marginBottom: 2 },
  routeInfoValue: { color: '#1B1B3A', fontSize: 16, fontWeight: 'bold' },
  clearButton: {
    backgroundColor: '#FFE5E5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  clearButtonText: { color: '#E74C3C', fontWeight: '600', fontSize: 13 },
});