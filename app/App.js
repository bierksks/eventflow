import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthContext, api, getToken, setToken } from './src/api';
import { Login, Events, EventDetail, EventForm, MapScreen, Crud, Profile } from './src/screens';
const Stack = createNativeStackNavigator(), Tab = createBottomTabNavigator();
const Cats = () => <Crud title="Categorias" path="/categories" fields={[{ key: 'nome', label: 'Nome' }]} />;
const Locs = () => <Crud title="Locais" path="/locations" fields={[{ key: 'nome', label: 'Nome' },
  { key: 'latitude', label: 'Latitude', num: true }, { key: 'longitude', label: 'Longitude', num: true },
  { key: 'endereco', label: 'Endereço (opcional)' }]} />;
const Tabs = () => (
  <Tab.Navigator>
    <Tab.Screen name="Eventos" component={Events} />
    <Tab.Screen name="Mapa" component={MapScreen} />
    <Tab.Screen name="Categorias" component={Cats} />
    <Tab.Screen name="Locais" component={Locs} />
    <Tab.Screen name="Perfil" component={Profile} />
  </Tab.Navigator>
);
export default function App() {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false);
  useEffect(() => { (async () => {
    try { if (await getToken()) setUser(await api('/me')); } catch { await setToken(null); }
    setReady(true); })(); }, []);
  const auth = { user,
    signIn: async (email, senha) => { const r = await api('/auth/login', { method: 'POST', body: { email, senha } }); await setToken(r.token); setUser(r.user); },
    signOut: async () => { await setToken(null); setUser(null); } };
  if (!ready) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator size="large" /></View>;
  return (
    <AuthContext.Provider value={auth}>
      <NavigationContainer>
        <Stack.Navigator>
          {user ? (<>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="Detalhes" component={EventDetail} />
            <Stack.Screen name="Formulário" component={EventForm} options={{ title: 'Evento' }} />
          </>) : <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}
