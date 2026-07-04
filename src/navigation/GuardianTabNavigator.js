import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import GuardianDashboardScreen from '../screens/GuardianDashboardScreen';
import LiveTrackingScreen from '../screens/LiveTrackingScreen';
import GuardianProfileScreen from '../screens/GuardianProfileScreen';

const Tab = createBottomTabNavigator();

export default function GuardianTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Live Tracking') {
            iconName = focused ? 'location' : 'location-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#1B8A5A',
        tabBarInactiveTintColor: '#999999',
      })}
    >
      <Tab.Screen name="Dashboard" component={GuardianDashboardScreen} />
      <Tab.Screen name="Live Tracking" component={LiveTrackingScreen} />
      <Tab.Screen name="Profile" component={GuardianProfileScreen} />
    </Tab.Navigator>
  );
}
