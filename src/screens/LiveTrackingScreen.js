import { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
    .custom-marker {
      display: flex; align-items: center; justify-content: center;
      width: 44px; height: 44px; border-radius: 22px;
      background: #1B8A5A; border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 8px rgba(27,138,90,0.25), 0 2px 8px rgba(0,0,0,0.2);
    }
    .custom-marker svg { fill: #FFFFFF; width: 22px; height: 22px; }
    @keyframes pulse { 0%,100% { box-shadow: 0 0 0 8px rgba(27,138,90,0.25), 0 2px 8px rgba(0,0,0,0.2); } 50% { box-shadow: 0 0 0 16px rgba(27,138,90,0.1), 0 2px 8px rgba(0,0,0,0.2); } }
    .custom-marker { animation: pulse 2s ease-in-out infinite; }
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

    var walkIcon = L.divIcon({
      className: '',
      html: '<div class="custom-marker"><svg viewBox="0 0 512 512"><path d="M314.21 482.32l-56.77-114.74-44.89-57.39a72.82 72.82 0 01-10.13-37.05V144h15.67a40.22 40.22 0 0140.23 40.22v183.36M127.9 293.05l-28.63 62.81a32 32 0 01-29.11 18.78H48M296.24 158.65l46.59 64.79a48 48 0 017.39 25.52v80.64M232.18 304h79.64M256 48a32 32 0 1032 32 32 32 0 00-32-32z"/></svg></div>',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });

    function updateMarker(lat, lng) {
      if (!marker) {
        marker = L.marker([lat, lng], { icon: walkIcon }).addTo(map);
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

function formatTimeAgo(seconds) {
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return mins === 1 ? '1 min ago' : `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  return hrs === 1 ? '1 hour ago' : `${hrs} hours ago`;
}

export default function LiveTrackingScreen({ navigation }) {
  const webviewRef = useRef(null);
  const { profile } = useAuth();

  const [mapReady, setMapReady] = useState(false);
  const [lastPosition, setLastPosition] = useState(null);
  const [targetUserId, setTargetUserId] = useState(null);
  const [linkedUserProfile, setLinkedUserProfile] = useState(null);
  const [lookingUpUser, setLookingUpUser] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(null);
  const [address, setAddress] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [historyLogs, setHistoryLogs] = useState([]);

  // Lookup linked user
  const lookupLinkedUser = async () => {
    if (!profile) return;
    setLookingUpUser(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('linked_guardian_id', profile.id)
      .maybeSingle();
    if (error) console.log('LINKED USER LOOKUP ERROR:', error);
    setTargetUserId(data?.id || null);
    setLinkedUserProfile(data || null);
    setLookingUpUser(false);
  };

  useEffect(() => {
    if (profile?.id) lookupLinkedUser();
  }, [profile?.id]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!targetUserId) return;

    // Fetch initial position
    supabase
      .from('positions')
      .select('*')
      .eq('user_id', targetUserId)
      .single()
      .then(({ data }) => {
        if (data) {
          setLastPosition(data);
          fetchAddress(data.lat, data.lng);
          webviewRef.current?.postMessage(
            JSON.stringify({ type: 'UPDATE_POSITION', lat: data.lat, lng: data.lng })
          );
        }
      });

    // Fetch history
    const fetchHistory = async () => {
      const { data } = await supabase
        .from('position_history')
        .select('*')
        .eq('user_id', targetUserId)
        .order('recorded_at', { ascending: false })
        .limit(15);
      if (data) setHistoryLogs(data);
    };
    fetchHistory();

    const channel = supabase
      .channel(`guardian-room-${targetUserId}-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'positions', filter: `user_id=eq.${targetUserId}` },
        (payload) => {
          const { lat, lng } = payload.new;
          setLastPosition(payload.new);
          fetchAddress(lat, lng);
          webviewRef.current?.postMessage(JSON.stringify({ type: 'UPDATE_POSITION', lat, lng }));
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${targetUserId}` },
        (payload) => {
          setLinkedUserProfile((prev) => ({ ...prev, ...payload.new }));
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'position_history', filter: `user_id=eq.${targetUserId}` },
        (payload) => {
          setHistoryLogs((prev) => [payload.new, ...prev].slice(0, 15));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [targetUserId]);

  // Freshness ticker
  useEffect(() => {
    if (!lastPosition?.updated_at) {
      setSecondsAgo(null);
      return;
    }
    const tick = () => {
      const diff = Math.floor((Date.now() - new Date(lastPosition.updated_at).getTime()) / 1000);
      setSecondsAgo(Math.max(0, diff));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [lastPosition]);

  // Reverse geocode (only for main current location)
  const fetchAddress = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'SmartCaneApp/1.0' } }
      );
      const data = await res.json();
      if (data?.display_name) {
        // Trim to a shorter address (first 2-3 parts)
        const parts = data.display_name.split(', ');
        setAddress(parts.slice(0, 3).join(', '));
      }
    } catch (e) {
      setAddress(`${parseFloat(lat).toFixed(5)}, ${parseFloat(lng).toFixed(5)}`);
    }
  };

  // Manual refresh
  const handleRefresh = async () => {
    if (!targetUserId) return;
    setRefreshing(true);
    const { data } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', targetUserId)
      .single();
    if (data) {
      setLastPosition(data);
      fetchAddress(data.lat, data.lng);
      webviewRef.current?.postMessage(
        JSON.stringify({ type: 'UPDATE_POSITION', lat: data.lat, lng: data.lng })
      );
    }
    
    const { data: histData } = await supabase
      .from('position_history')
      .select('*')
      .eq('user_id', targetUserId)
      .order('recorded_at', { ascending: false })
      .limit(15);
    if (histData) setHistoryLogs(histData);
    
    setRefreshing(false);
  };

  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') setMapReady(true);
    } catch (e) {}
  };

  const userName = linkedUserProfile?.full_name || 'User';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#1B1B3A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* No linked user — card-style */}
      {!targetUserId && !lookingUpUser && (
        <View style={styles.noUserContainer}>
          <View style={styles.noUserCard}>
            <Ionicons name="people-outline" size={48} color="#CCCCCC" />
            <Text style={styles.noUserTitle}>No linked user</Text>
            <Text style={styles.noUserSubtext}>
              No user has registered with your guardian account yet.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={lookupLinkedUser}
              activeOpacity={0.75}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {lookingUpUser && (
        <View style={styles.noUserContainer}>
          <ActivityIndicator size="large" color="#1B8A5A" />
        </View>
      )}

      {/* Main content — only when a linked user is found */}
      {targetUserId && (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Connection State View */}
          {linkedUserProfile?.connection_status === 'connected' ? (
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
                  <ActivityIndicator color="#1B8A5A" size="large" />
                </View>
              )}
            </View>
          ) : (
            <View style={styles.disconnectedCard}>
              <Ionicons name="cloud-offline-outline" size={54} color="#A0A0A0" />
              <Text style={styles.disconnectedTitle}>Stick Disconnected</Text>
              <Text style={styles.disconnectedSubtext}>
                Stick is currently disconnected. Showing last known location history.
              </Text>
            </View>
          )}

          {/* User Info Card */}
          <View style={styles.infoCard}>
            {/* User row */}
            <View style={styles.userRow}>
              <View style={[styles.avatarCircle, linkedUserProfile?.connection_status === 'disconnected' && { backgroundColor: '#F0F0F0' }]}>
                <Ionicons name="person" size={26} color={linkedUserProfile?.connection_status === 'connected' ? '#1B8A5A' : '#999999'} />
              </View>
              <View style={styles.userTextArea}>
                <Text style={styles.userName}>{userName}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.onlineDot, linkedUserProfile?.connection_status === 'disconnected' && { backgroundColor: '#E74C3C' }]} />
                  <View style={styles.statusTextWrapper}>
                    <Text style={[styles.statusText, linkedUserProfile?.connection_status === 'disconnected' && { color: '#E74C3C' }]}>
                      {linkedUserProfile?.connection_status === 'connected' ? 'Online' : 'Offline'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Battery */}
            <View style={styles.detailRow}>
              <Ionicons name={linkedUserProfile?.connection_status === 'disconnected' ? "battery-dead-outline" : "battery-half-outline"} size={18} color={linkedUserProfile?.connection_status === 'disconnected' ? "#999999" : "#2E7D32"} style={styles.detailIcon} />
              <Text style={styles.detailText}>
                Battery: {linkedUserProfile?.connection_status === 'disconnected' ? 'Unavailable' : '80%'}
              </Text>
            </View>

            {/* Address */}
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={18} color="#1B8A5A" style={styles.detailIcon} />
              <Text style={styles.detailText} numberOfLines={2}>
                {address || (lastPosition ? 'Loading address...' : 'Waiting for location...')}
              </Text>
            </View>

            {/* Last Updated */}
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={18} color="#999999" style={styles.detailIcon} />
              <Text style={secondsAgo != null && secondsAgo > 30 ? styles.detailTextStale : styles.detailText}>
                {secondsAgo != null
                  ? secondsAgo > 30
                    ? `Last seen ${formatTimeAgo(secondsAgo)} (may be stale)`
                    : `Last seen ${formatTimeAgo(secondsAgo)}`
                  : 'Waiting for update...'}
              </Text>
            </View>

            {/* Refresh Button */}
            <TouchableOpacity
              style={[styles.refreshButton, linkedUserProfile?.connection_status === 'disconnected' && { backgroundColor: '#999999' }]}
              onPress={handleRefresh}
              disabled={refreshing}
              activeOpacity={0.8}
            >
              {refreshing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.refreshButtonText}>Refresh Location</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Location History Section */}
          <View style={styles.historySection}>
            <Text style={styles.historySectionTitle}>Location History</Text>
            {historyLogs.length === 0 ? (
              <Text style={styles.emptyHistoryText}>No history available yet.</Text>
            ) : (
              historyLogs.map((log, index) => {
                const isLatest = index === 0;
                const secondsSince = Math.floor((Date.now() - new Date(log.recorded_at).getTime()) / 1000);
                
                return (
                  <View key={log.id || log.recorded_at} style={styles.historyRow}>
                    <View style={styles.historyLeft}>
                      <View style={[styles.historyDot, isLatest && { backgroundColor: '#1B8A5A' }]} />
                      {index !== historyLogs.length - 1 && <View style={styles.historyLine} />}
                    </View>
                    
                    <View style={styles.historyContent}>
                      <Text style={[styles.historyCoords, isLatest && { color: '#1B1B3A', fontWeight: 'bold' }]}>
                        {parseFloat(log.lat).toFixed(5)}, {parseFloat(log.lng).toFixed(5)}
                      </Text>
                      <View style={styles.historyTimeRow}>
                        <Ionicons name="time-outline" size={14} color="#999999" />
                        <Text style={styles.historyTime}>
                          {formatTimeAgo(secondsSince)} - {new Date(log.recorded_at).toLocaleTimeString()}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
  backBtn: {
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

  /* ── Scroll ── */
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  /* ── Map / Disconnected State ── */
  mapWrap: {
    height: 340,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    overflow: 'visible',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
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
  disconnectedCard: {
    height: 340,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    backgroundColor: '#EAEAEA',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderStyle: 'dashed',
  },
  disconnectedTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 'bold',
    color: '#555555',
    marginTop: 16,
    marginBottom: 8,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  disconnectedSubtext: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    alignSelf: 'stretch',
    lineHeight: 20,
  },

  /* ── User Info Card ── */
  infoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 20,
    padding: 20,
    overflow: 'visible',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  userTextArea: {
    flex: 1,
  },
  userName: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B1B3A',
    marginBottom: 4,
    includeFontPadding: false,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
    marginRight: 6,
  },
  statusTextWrapper: {
    minWidth: 100,
  },
  statusText: {
    color: '#1B8A5A',
    fontSize: 13,
    fontWeight: '600',
    includeFontPadding: false,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailIcon: {
    marginRight: 10,
    marginTop: 1,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: '#555555',
    lineHeight: 20,
    includeFontPadding: false,
  },
  detailTextStale: {
    flex: 1,
    fontSize: 14,
    color: '#E67E22',
    fontWeight: '600',
    lineHeight: 20,
    includeFontPadding: false,
  },
  refreshButton: {
    backgroundColor: '#1B8A5A',
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    alignSelf: 'stretch',
  },

  /* ── Location History ── */
  historySection: {
    marginHorizontal: 16,
    marginTop: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    overflow: 'visible',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  historySectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1B1B3A',
    marginBottom: 20,
  },
  emptyHistoryText: {
    fontSize: 14,
    color: '#999999',
    fontStyle: 'italic',
  },
  historyRow: {
    flexDirection: 'row',
  },
  historyLeft: {
    alignItems: 'center',
    marginRight: 16,
  },
  historyDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D0D0D0',
    zIndex: 2,
    marginTop: 4,
  },
  historyLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#F0F0F0',
    marginTop: -4,
    marginBottom: -8,
  },
  historyContent: {
    flex: 1,
    paddingBottom: 24,
  },
  historyCoords: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 4,
  },
  historyTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyTime: {
    flex: 1,
    fontSize: 13,
    color: '#999999',
    marginLeft: 4,
    includeFontPadding: false,
  },

  /* ── No User State ── */
  noUserContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  noUserCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    overflow: 'visible',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  noUserTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 'bold',
    color: '#1B1B3A',
    marginTop: 16,
    marginBottom: 8,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  noUserSubtext: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    alignSelf: 'stretch',
    lineHeight: 20,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#1B8A5A',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 36,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
});