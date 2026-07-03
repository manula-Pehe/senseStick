import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';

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
    var map = L.map('map', { zoomControl: false }).setView([7.8731, 80.7718], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    var marker = null;
    var hasCentered = false;

    function updateMarker(lat, lng) {
      if (!marker) {
        marker = L.marker([lat, lng]).addTo(map);
      } else {
        marker.setLatLng([lat, lng]);
      }
      if (!hasCentered) {
        map.setView([lat, lng], 16);
        hasCentered = true;
      }
    }

    document.addEventListener('message', handleMessage);
    window.addEventListener('message', handleMessage);

    function handleMessage(event) {
      try {
        var data = JSON.parse(event.data);
        if (data.type === 'UPDATE_POSITION') {
          updateMarker(data.lat, data.lng);
        } else if (data.type === 'CENTER_ON_MARKER') {
          if (marker) map.setView(marker.getLatLng(), 16);
        }
      } catch (e) {}
    }

    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
  </script>
</body>
</html>
`;



export default function LiveTrackingScreen({ navigation }) {
  const webviewRef = useRef(null);
  const { profile } = useAuth();
  const isUser = profile?.role === 'user';

  const [mapReady, setMapReady] = useState(false);
  const [lastPosition, setLastPosition] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [targetUserId, setTargetUserId] = useState(null);

  // --- USER SIDE: simulate + write position to Supabase ---
  const locationSubscriptionRef = useRef(null);

  const startSimulation = async () => {
    if (simulating) return;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Location permission is required to share your position.');
      return;
    }

    setSimulating(true);

    locationSubscriptionRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 5 },
      async (loc) => {
        const { error } = await supabase.from('positions').upsert(
          {
            user_id: profile.id,
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

        if (error) {
          console.log('POSITION UPSERT ERROR:', error);
        }
      }
    );
  };

  const stopSimulation = () => {
    setSimulating(false);
    if (locationSubscriptionRef.current) {
      locationSubscriptionRef.current.remove();
      locationSubscriptionRef.current = null;
    }
  };

  useEffect(() => {
  if (!profile) return;

  if (isUser) {
    setTargetUserId(profile.id);
    return;
  }

  // Guardian: find the user whose linked_guardian_id matches this guardian's id
  supabase
    .from('profiles')
    .select('id')
    .eq('linked_guardian_id', profile.id)
    .maybeSingle()
    .then(({ data, error }) => {
      if (error) console.log('LINKED USER LOOKUP ERROR:', error);
      setTargetUserId(data?.id || null);
    });
  }, [profile]);

  // --- BOTH SIDES: subscribe to realtime position updates ---
  useEffect(() => {
  if (!targetUserId) return;

  // fetch current position first
  supabase
    .from('positions')
    .select('*')
    .eq('user_id', targetUserId)
    .single()
    .then(({ data }) => {
      if (data) {
        setLastPosition(data);
        webviewRef.current?.postMessage(
          JSON.stringify({ type: 'UPDATE_POSITION', lat: data.lat, lng: data.lng })
        );
      }
    });

  const channel = supabase
    .channel('positions-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'positions',
        filter: `user_id=eq.${targetUserId}`,
      },
      (payload) => {
        const { lat, lng } = payload.new;
        setLastPosition(payload.new);
        webviewRef.current?.postMessage(
          JSON.stringify({ type: 'UPDATE_POSITION', lat: lat, lng: lng })
        );
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
  }, [targetUserId]);

  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') setMapReady(true);
    } catch (e) {}
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{'‹ Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <View style={{ width: 50 }} />
      </View>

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
      </View>

      {lastPosition && (
        <View style={styles.infoBar}>
          <Text style={styles.infoText}>
            Last update: {new Date(lastPosition.updated_at).toLocaleTimeString()}
          </Text>
        </View>
      )}

      {isUser && (
        <View style={styles.controls}>
          {!simulating ? (
            <TouchableOpacity style={styles.simButton} onPress={startSimulation}>
              <Text style={styles.simButtonText}>Start Sharing Location</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.simButton, styles.simButtonStop]} onPress={stopSimulation}>
              <Text style={styles.simButtonText}>Stop Sharing Location</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {!isUser && !targetUserId && (
        <View style={styles.warningBar}>
          <Text style={styles.warningText}>
            No linked user found for this guardian account yet.
          </Text>
        </View>
      )}
    </View>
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
  mapWrap: { flex: 1, marginHorizontal: 16, borderRadius: 12, overflow: 'hidden', marginBottom: 12 },
  map: { flex: 1 },
  mapLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoBar: { paddingHorizontal: 20, marginBottom: 8 },
  infoText: { color: '#888888', fontSize: 12, textAlign: 'center' },
  controls: { paddingHorizontal: 16, marginBottom: 24 },
  simButton: {
    backgroundColor: '#6B4EFF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  simButtonStop: { backgroundColor: '#E74C3C' },
  simButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  warningBar: { paddingHorizontal: 20, marginBottom: 24 },
  warningText: { color: '#E74C3C', fontSize: 13, textAlign: 'center' },
});