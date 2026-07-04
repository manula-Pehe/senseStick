import { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';

const RECENT_KEY = 'recent_destinations';
const MAX_RECENTS = 5;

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
  const searchInputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [routing, setRouting] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [origin, setOrigin] = useState(null);
  const [searchMode, setSearchMode] = useState(false);
  const [recentPlaces, setRecentPlaces] = useState([]);

  // Load recent places on mount
  useEffect(() => {
    loadRecents();
  }, []);

  const loadRecents = async () => {
    try {
      const stored = await AsyncStorage.getItem(RECENT_KEY);
      if (stored) setRecentPlaces(JSON.parse(stored));
    } catch (e) {
      console.log('LOAD RECENTS ERROR:', e);
    }
  };

  const saveRecent = async (item) => {
    try {
      const stored = await AsyncStorage.getItem(RECENT_KEY);
      let list = stored ? JSON.parse(stored) : [];
      // Remove duplicate if exists
      list = list.filter((p) => p.display_name !== item.display_name);
      // Add to front
      list.unshift({
        display_name: item.display_name,
        lat: item.lat,
        lon: item.lon,
      });
      // Keep only max
      list = list.slice(0, MAX_RECENTS);
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(list));
      setRecentPlaces(list);
    } catch (e) {
      console.log('SAVE RECENT ERROR:', e);
    }
  };

  const enterSearchMode = () => {
    setSearchMode(true);
    setTimeout(() => searchInputRef.current?.focus(), 100);
  };

  const exitSearchMode = () => {
    Keyboard.dismiss();
    setSearchMode(false);
    setResults([]);
    if (!routeInfo) setQuery('');
  };

  // Geocode search text via Nominatim (OSM's free geocoder)
  const handleSearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setSearching(true);
    setResults([]);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&limit=5&countrycodes=lk`;

      const res = await fetch(url, {
        headers: { 'User-Agent': 'SmartCaneApp/1.0' },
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
    setSearchMode(false);
    Keyboard.dismiss();
    setRouteInfo(null);
    setRouting(true);

    const destLat = parseFloat(item.lat);
    const destLng = parseFloat(item.lon);

    // Always re-fetch origin for a fresh position
    let originCoords = await getCurrentLocation();
    if (!originCoords) {
      originCoords = { lat: 7.8731, lng: 80.7718 };
      Alert.alert(
        'Location unavailable',
        'Using a default starting point since your location could not be determined.'
      );
    }
    setOrigin(originCoords);

    await fetchRoute(originCoords, { lat: destLat, lng: destLng });

    // Save to recents after successful route
    saveRecent({ display_name: item.display_name, lat: String(destLat), lon: String(destLng) });
  };

  const handleSelectRecent = (place) => {
    handleSelectResult({
      display_name: place.display_name,
      lat: place.lat,
      lon: place.lon,
    });
  };

  // Fetch route from public OSRM API
  const fetchRoute = async (originCoords, destCoords) => {
    try {
      const url = `https://router.project-osrm.org/route/v1/foot/${originCoords.lng},${originCoords.lat};${destCoords.lng},${destCoords.lat}?overview=full&geometries=geojson`;

      const res = await fetch(url);
      const data = await res.json();

      if (!data.routes || data.routes.length === 0) {
        Alert.alert('No route found', 'Could not calculate a route to this destination.');
        setRouting(false);
        return;
      }

      const route = data.routes[0];
      const coords = route.geometry.coordinates;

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
      if (data.type === 'MAP_READY') setMapReady(true);
    } catch (e) {
      // ignore
    }
  };

  const handleClearRoute = () => {
    setRouteInfo(null);
    setQuery('');
    setResults([]);
    setOrigin(null);
    webviewRef.current?.postMessage(JSON.stringify({ type: 'CLEAR_ROUTE' }));
  };

  const handleRecenter = () => {
    if (origin) {
      webviewRef.current?.postMessage(
        JSON.stringify({ type: 'SET_CENTER', lat: origin.lat, lng: origin.lng, zoom: 16 })
      );
    }
  };

  // ─── Full-screen search mode ───
  if (searchMode) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.searchFullScreen}>
          {/* Search input row */}
          <View style={styles.searchFullBar}>
            <TouchableOpacity
              onPress={exitSearchMode}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.searchCancelBtn}
            >
              <Ionicons name="arrow-back" size={24} color="#1B1B3A" />
            </TouchableOpacity>
            <View style={styles.searchFullInputWrap}>
              <Ionicons name="search-outline" size={18} color="#AAAAAA" style={{ marginRight: 10 }} />
              <TextInput
                ref={searchInputRef}
                style={styles.searchFullInput}
                placeholder="Search destination"
                placeholderTextColor="#BBBBBB"
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
                autoFocus
              />
              {searching ? (
                <ActivityIndicator color="#6B4EFF" size="small" />
              ) : (
                query.length > 0 && (
                  <TouchableOpacity onPress={handleSearch} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="arrow-forward-circle" size={26} color="#6B4EFF" />
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>

          <ScrollView
            style={styles.searchFullBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Search Results */}
            {results.length > 0 && (
              <View style={styles.searchResultsSection}>
                <Text style={styles.searchSectionLabel}>Results</Text>
                {results.map((item, index) => (
                  <TouchableOpacity
                    key={`${item.place_id || index}`}
                    style={styles.searchResultRow}
                    onPress={() => handleSelectResult(item)}
                    activeOpacity={0.6}
                  >
                    <View style={styles.searchResultIconCircle}>
                      <Ionicons name="location-outline" size={18} color="#6B4EFF" />
                    </View>
                    <Text style={styles.searchResultText} numberOfLines={2}>
                      {item.display_name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Recent Places */}
            {results.length === 0 && (
              <View style={styles.searchResultsSection}>
                <Text style={styles.searchSectionLabel}>Recent</Text>
                {recentPlaces.length === 0 ? (
                  <View style={styles.emptyRecents}>
                    <Ionicons name="time-outline" size={28} color="#CCCCCC" />
                    <Text style={styles.emptyRecentsText}>Your recent searches will appear here</Text>
                  </View>
                ) : (
                  recentPlaces.map((place, index) => (
                    <TouchableOpacity
                      key={`recent-${index}`}
                      style={styles.searchResultRow}
                      onPress={() => handleSelectRecent(place)}
                      activeOpacity={0.6}
                    >
                      <View style={styles.recentIconCircle}>
                        <Ionicons name="time-outline" size={18} color="#6B4EFF" />
                      </View>
                      <Text style={styles.searchResultText} numberOfLines={2}>
                        {place.display_name}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // ─── Normal map view ───
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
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

          {/* Floating search card */}
          <TouchableOpacity
            style={styles.floatingSearchCard}
            onPress={enterSearchMode}
            activeOpacity={0.9}
          >
            <Ionicons name="search-outline" size={18} color="#AAAAAA" style={{ marginRight: 10 }} />
            <Text style={query ? styles.floatingSearchText : styles.floatingSearchPlaceholder} numberOfLines={1}>
              {query || 'Search destination'}
            </Text>
          </TouchableOpacity>

          {/* Recenter floating button */}
          {mapReady && origin && (
            <TouchableOpacity
              style={styles.recenterButton}
              onPress={handleRecenter}
              activeOpacity={0.8}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="locate-outline" size={22} color="#6B4EFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Route Info Bar (shown after route is calculated) ── */}
        {routeInfo && (
          <View style={styles.routePanel}>
            <View style={styles.walkingLabel}>
              <Ionicons name="walk-outline" size={16} color="#6B4EFF" />
              <Text style={styles.walkingLabelText}>Walking route</Text>
            </View>
            <View style={styles.routeInfoBar}>
              <View style={styles.routeInfoItem}>
                <Ionicons name="speedometer-outline" size={18} color="#6B4EFF" />
                <View style={styles.routeInfoTextGroup}>
                  <Text style={styles.routeInfoLabel} textBreakStrategy="simple">Distance</Text>
                  <Text style={styles.routeInfoValue} textBreakStrategy="simple">{routeInfo.distanceKm} km</Text>
                </View>
              </View>
              <View style={styles.routeInfoDivider} />
              <View style={styles.routeInfoItem}>
                <Ionicons name="time-outline" size={18} color="#6B4EFF" />
                <View style={styles.routeInfoTextGroup}>
                  <Text style={styles.routeInfoLabel} textBreakStrategy="simple">Est. Time</Text>
                  <Text style={styles.routeInfoValue} textBreakStrategy="simple">{routeInfo.durationMin} min</Text>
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
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B1B3A',
    textAlign: 'center',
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
    alignSelf: 'stretch',
    marginTop: 10,
    color: '#6B4EFF',
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },

  /* ── Floating Search Card ── */
  floatingSearchCard: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  floatingSearchPlaceholder: {
    flex: 1,
    fontSize: 15,
    color: '#BBBBBB',
  },
  floatingSearchText: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
  },

  /* ── Recenter ── */
  recenterButton: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },

  /* ── Route Panel ── */
  routePanel: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 16 : 20,
    marginTop: -12,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  walkingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  walkingLabelText: {
    minWidth: 120,
    color: '#6B4EFF',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
    includeFontPadding: false,
  },
  routeInfoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5FA',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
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
    flexShrink: 1,
    color: '#999999',
    fontSize: 11,
    marginBottom: 1,
    includeFontPadding: false,
  },
  routeInfoValue: {
    minWidth: 80,
    color: '#1B1B3A',
    fontSize: 15,
    fontWeight: 'bold',
    includeFontPadding: false,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },

  /* ── Full-Screen Search Mode ── */
  searchFullScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchFullBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  searchCancelBtn: {
    padding: 8,
    marginRight: 4,
  },
  searchFullInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
  },
  searchFullInput: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
    paddingVertical: 2,
  },
  searchFullBody: {
    flex: 1,
    paddingHorizontal: 20,
  },
  searchResultsSection: {
    marginTop: 20,
  },
  searchSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#999999',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  searchResultIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0EEFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  searchResultText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
  },
  recentIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0EEFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  emptyRecents: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyRecentsText: {
    alignSelf: 'stretch',
    color: '#BBBBBB',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    includeFontPadding: false,
  },
  },
});