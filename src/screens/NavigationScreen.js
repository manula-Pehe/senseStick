import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

// Recent places data (static for UI display)
const RECENT_PLACES = [
  { id: '1', name: 'Home', distance: '2.5 km', icon: 'home' },
  { id: '2', name: 'Work', distance: '5.8 km', icon: 'briefcase' },
  { id: '3', name: 'Hospital', distance: '3.2 km', icon: 'medkit' },
];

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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ── Top Bar ── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="arrow-back" size={24} color="#1B1B3A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Navigation</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* ── Map Area ── */}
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

        {/* ── Bottom Panel ── */}
        <View style={styles.bottomPanel}>
          {/* Route Info (shown after route is calculated) */}
          {routeInfo && (
            <View style={styles.routeInfoBar}>
              <View style={styles.routeInfoItem}>
                <Ionicons name="speedometer-outline" size={18} color="#6B4EFF" />
                <View style={styles.routeInfoTextGroup}>
                  <Text style={styles.routeInfoLabel}>Distance</Text>
                  <Text style={styles.routeInfoValue}>{routeInfo.distanceKm} km</Text>
                </View>
              </View>
              <View style={styles.routeInfoDivider} />
              <View style={styles.routeInfoItem}>
                <Ionicons name="time-outline" size={18} color="#6B4EFF" />
                <View style={styles.routeInfoTextGroup}>
                  <Text style={styles.routeInfoLabel}>Est. Time</Text>
                  <Text style={styles.routeInfoValue}>{routeInfo.durationMin} min</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearRoute}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={22} color="#E74C3C" />
              </TouchableOpacity>
            </View>
          )}

          {/* Set Destination */}
          <Text style={styles.sectionTitle}>Set Destination</Text>

          {/* Search Bar */}
          <View style={styles.searchBarWrap}>
            <Ionicons name="search-outline" size={20} color="#AAAAAA" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search destination"
              placeholderTextColor="#BBBBBB"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searching ? (
              <ActivityIndicator color="#6B4EFF" size="small" style={styles.searchLoader} />
            ) : (
              query.length > 0 && (
                <TouchableOpacity
                  onPress={handleSearch}
                  style={styles.searchGoButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="arrow-forward-circle" size={28} color="#6B4EFF" />
                </TouchableOpacity>
              )
            )}
          </View>

          {/* Search Results Dropdown */}
          {results.length > 0 && (
            <FlatList
              style={styles.resultsList}
              data={results}
              keyExtractor={(item, index) => `${item.place_id || index}`}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.resultItem}
                  onPress={() => handleSelectResult(item)}
                  activeOpacity={0.6}
                >
                  <Ionicons name="location-outline" size={18} color="#6B4EFF" style={styles.resultIcon} />
                  <Text style={styles.resultText} numberOfLines={2}>
                    {item.display_name}
                  </Text>
                </TouchableOpacity>
              )}
            />
          )}

          {/* Recent Places */}
          {results.length === 0 && !routeInfo && (
            <View style={styles.recentSection}>
              <Text style={styles.recentTitle}>Recent Places</Text>
              {RECENT_PLACES.map((place, index) => (
                <View
                  key={place.id}
                  style={[
                    styles.recentItem,
                    index < RECENT_PLACES.length - 1 && styles.recentItemBorder,
                  ]}
                >
                  <View style={styles.recentIconCircle}>
                    <Ionicons name={place.icon} size={18} color="#6B4EFF" />
                  </View>
                  <Text style={styles.recentName}>{place.name}</Text>
                  <Text style={styles.recentDistance}>{place.distance}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F8FC',
  },

  /* ── Header ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B1B3A',
  },
  headerSpacer: {
    width: 36,
  },

  /* ── Map ── */
  mapWrap: {
    flex: 1,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  mapLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  routingText: {
    marginTop: 10,
    color: '#6B4EFF',
    fontWeight: '600',
  },

  /* ── Bottom Panel ── */
  bottomPanel: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: Platform.OS === 'ios' ? 16 : 20,
    marginTop: -16,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },

  /* ── Route Info ── */
  routeInfoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5FA',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  routeInfoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeInfoTextGroup: {
    marginLeft: 8,
  },
  routeInfoDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },
  routeInfoLabel: {
    color: '#999999',
    fontSize: 11,
    marginBottom: 1,
  },
  routeInfoValue: {
    color: '#1B1B3A',
    fontSize: 15,
    fontWeight: 'bold',
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },

  /* ── Search ── */
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1B1B3A',
    marginBottom: 14,
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#EEEEEE',
    paddingBottom: 10,
    marginBottom: 4,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
    paddingVertical: 4,
  },
  searchLoader: {
    marginLeft: 8,
  },
  searchGoButton: {
    marginLeft: 8,
  },

  /* ── Results ── */
  resultsList: {
    maxHeight: 180,
    marginTop: 4,
    marginBottom: 4,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  resultIcon: {
    marginRight: 12,
  },
  resultText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
  },

  /* ── Recent Places ── */
  recentSection: {
    marginTop: 18,
  },
  recentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1B1B3A',
    marginBottom: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  recentItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F3F3',
  },
  recentIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0EEFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  recentName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#1B1B3A',
  },
  recentDistance: {
    fontSize: 14,
    color: '#999999',
  },
});