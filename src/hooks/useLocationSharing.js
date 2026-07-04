import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../services/supabase';

/**
 * Custom hook that automatically starts sharing the device's GPS position
 * to the Supabase `positions` table when a User is logged in.
 * Cleans up the subscription on unmount (logout / screen leave).
 *
 * @param {object|null} profile - The user's profile from AuthContext.
 */
export default function useLocationSharing(profile) {
  const subscriptionRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  // Fetch and subscribe to connection_status
  useEffect(() => {
    if (!profile || profile.role !== 'user') return;

    const fetchStatus = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('connection_status')
        .eq('id', profile.id)
        .single();
      if (data) {
        setConnectionStatus(data.connection_status || 'connected');
      }
    };
    fetchStatus();

    const channel = supabase
      .channel(`profile-connection-status-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${profile.id}`,
        },
        (payload) => {
          if (payload.new.connection_status) {
            setConnectionStatus(payload.new.connection_status);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, profile?.role]);

  // Handle location watching based on connectionStatus
  useEffect(() => {
    // Only run for logged-in users with role === 'user'
    if (!profile || profile.role !== 'user') return;

    if (connectionStatus === 'disconnected') {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const startSharing = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Location Permission',
            'Location permission is required to share your position with your guardian.'
          );
          return;
        }

        if (cancelled) return;

        subscriptionRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 20000,
            distanceInterval: 15,
          },
          async (loc) => {
            const timestamp = new Date().toISOString();
            
            // 1. Update current position
            const { error: upsertError } = await supabase.from('positions').upsert(
              {
                user_id: profile.id,
                lat: loc.coords.latitude,
                lng: loc.coords.longitude,
                updated_at: timestamp,
              },
              { onConflict: 'user_id' }
            );

            if (upsertError) {
              console.log('POSITION UPSERT ERROR:', upsertError);
            }

            // 2. Append to history
            const { error: historyError } = await supabase.from('position_history').insert({
              user_id: profile.id,
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              recorded_at: timestamp,
            });

            if (historyError) {
              console.log('POSITION HISTORY INSERT ERROR:', historyError);
            }
          }
        );
      } catch (err) {
        console.log('LOCATION SHARING ERROR:', err);
        if (subscriptionRef.current) {
          subscriptionRef.current.remove();
          subscriptionRef.current = null;
        }
      }
    };

    startSharing();

    return () => {
      cancelled = true;
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };
  }, [profile, connectionStatus]);
}
