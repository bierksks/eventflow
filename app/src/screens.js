import React, { useContext, useCallback, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, Image, TouchableOpacity, StyleSheet, Alert, ScrollView, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext, api, BASE_URL } from './api';
const brl = v => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
const useLoad = (path, deps = '') => {
  const [data, setData] = useState([]);
  const load = useCallback(() => { api(path).then(setData).catch(e => Alert.alert('Erro', e.message)); }, [path + deps]);
  useFocusEffect(load); return [data, load];
};

export function Login() {
  const { signIn } = useContext(AuthContext);
  const [email, setEmail] = useState(''), [senha, setSenha] = useState('');
  const go = () => signIn(email.trim(), senha).catch(e => Alert.alert('Erro', e.message));
  return (
    <View style={[s.c, { justifyContent: 'center' }]}>
      <Text style={s.title}>EventFlow</Text>
      <TextInput style={s.in} placeholder="E-mail" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.in} placeholder="Senha" secureTextEntry value={senha} onChangeText={setSenha} />
      <Button title="Entrar" onPress={go} />
    </View>
  );
}

export function Events({ navigation }) {
  const [q, setQ] = useState('');
  const [events] = useLoad('/events?q=' + encodeURIComponent(q), q);
  return (
    <View style={s.c}>
      <TextInput style={s.in} placeholder="Buscar evento ou categoria" value={q} onChangeText={setQ} />
      <Button title="+ Novo evento" onPress={() => navigation.navigate('Formulário')} />
      <FlatList data={events} keyExtractor={e => String(e.id)} renderItem={({ item: e }) => (
        <TouchableOpacity style={s.card} onPress={() => navigation.navigate('Detalhes', { id: e.id })}>
          {e.imagem ? <Image source={{ uri: BASE_URL + e.imagem }} style={s.thumb} /> : <View style={s.thumb} />}
          <View style={{ flex: 1 }}>
            <Text style={s.bold}>{e.nome}</Text><Text>{e.data} {e.hora}</Text>
            <Text>{brl(e.preco)} · {e.categoria || 'Sem categoria'}</Text>
          </View>
        </TouchableOpacity>)} />
    </View>
  );
}

export function EventDetail({ route, navigation }) {
  const [e] = useLoad('/events/' + route.params.id);
  if (!e || !e.id) return null;
  return (
    <ScrollView style={s.c}>
      {e.imagem && <Image source={{ uri: BASE_URL + e.imagem }} style={{ height: 200, borderRadius: 8 }} />}
      <Text style={s.title}>{e.nome}</Text>
      <Text>{e.descricao}</Text>
      <Text>Data: {e.data} às {e.hora}</Text><Text>Preço: {brl(e.preco)}</Text>
      <Text>Categoria: {e.categoria}</Text><Text>Local: {e.local} {e.endereco ? '- ' + e.endereco : ''}</Text>
      <Text>Coordenadas: {e.latitude}, {e.longitude}</Text>
      <Button title="Editar" onPress={() => navigation.navigate('Formulário', { event: e })} />
    </ScrollView>
  );
}

export function EventForm({ route, navigation }) {
  const ev = route.params?.event;
  const [f, setF] = useState({ nome: ev?.nome || '', descricao: ev?.descricao || '', data: ev?.data || '', hora: ev?.hora || '',
    preco: String(ev?.preco ?? ''), category_id: ev?.category_id, location_id: ev?.location_id });
  const [img, setImg] = useState(null);
  const [cats] = useLoad('/categories'), [locs] = useLoad('/locations');
  const pick = async cam => {
    const fn = cam ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    if (cam) await ImagePicker.requestCameraPermissionsAsync();
    const r = await fn({ mediaTypes: ['images'], quality: 0.7 });
    if (!r.canceled) setImg(r.assets[0]);
  };
  const save = async () => {
    if (!f.nome || !f.location_id) return Alert.alert('Informe ao menos nome e local');
    const form = new FormData();
    Object.entries(f).forEach(([k, v]) => v != null && form.append(k, String(v)));
    if (img) form.append('imagem', { uri: img.uri, name: 'foto.jpg', type: 'image/jpeg' });
    try { await api(ev ? '/events/' + ev.id : '/events', { method: ev ? 'PUT' : 'POST', form }); navigation.navigate('Tabs'); }
    catch (e) { Alert.alert('Erro', e.message); }
  };
  const chips = (list, key) => (
    <ScrollView horizontal style={{ marginVertical: 6 }}>
      {list.map(i => <TouchableOpacity key={i.id} onPress={() => setF({ ...f, [key]: i.id })}
        style={[s.chip, f[key] === i.id && { backgroundColor: '#4f46e5' }]}>
        <Text style={f[key] === i.id && { color: '#fff' }}>{i.nome}</Text></TouchableOpacity>)}
    </ScrollView>);
  const t = (k, p, extra) => <TextInput style={s.in} placeholder={p} value={f[k]} onChangeText={v => setF({ ...f, [k]: v })} {...extra} />;
  return (
    <ScrollView style={s.c}>
      {t('nome', 'Nome')}{t('descricao', 'Descrição', { multiline: true })}
      {t('data', 'Data (AAAA-MM-DD)')}{t('hora', 'Hora (HH:MM)')}{t('preco', 'Preço', { keyboardType: 'numeric' })}
      <Text style={s.bold}>Categoria</Text>{chips(cats, 'category_id')}
      <Text style={s.bold}>Local</Text>{chips(locs, 'location_id')}
      {(img || ev?.imagem) && <Image source={{ uri: img?.uri || BASE_URL + ev.imagem }} style={{ height: 160, marginVertical: 8 }} />}
      <Button title="Escolher da galeria" onPress={() => pick(false)} />
      <View style={{ height: 6 }} /><Button title="Tirar foto" onPress={() => pick(true)} />
      <View style={{ height: 12 }} /><Button title="Salvar" onPress={save} /><View style={{ height: 40 }} />
    </ScrollView>
  );
}

export function MapScreen({ navigation }) {
  const [events] = useLoad('/events');
  return (
    <MapView style={{ flex: 1 }} initialRegion={{ latitude: -10.0, longitude: -67.8, latitudeDelta: 8, longitudeDelta: 8 }}>
      {events.filter(e => e.latitude != null).map(e => (
        <Marker key={e.id} coordinate={{ latitude: e.latitude, longitude: e.longitude }}>
          <Callout onPress={() => navigation.navigate('Detalhes', { id: e.id })}>
            <View style={{ width: 170 }}>
              <Text style={s.bold}>{e.nome}</Text><Text>{e.data}</Text><Text>{brl(e.preco)}</Text>
              <Text style={{ color: '#4f46e5' }}>Ver Detalhes</Text>
            </View>
          </Callout>
        </Marker>))}
    </MapView>
  );
}

export function Crud({ title, path, fields }) {
  const [items, load] = useLoad(path);
  const [form, setForm] = useState(null);
  const save = async () => {
    try { await api(path + (form.id ? '/' + form.id : ''), { method: form.id ? 'PUT' : 'POST', body: form }); setForm(null); load(); }
    catch (e) { Alert.alert('Erro', e.message); }
  };
  return (
    <View style={s.c}>
      <Button title={`+ Nova (${title})`} onPress={() => setForm({})} />
      <FlatList data={items} keyExtractor={i => String(i.id)} renderItem={({ item }) => (
        <TouchableOpacity style={s.card} onPress={() => setForm(item)}>
          <View><Text style={s.bold}>{item.nome}</Text>
            {item.latitude != null && <Text>{item.latitude}, {item.longitude}</Text>}</View>
        </TouchableOpacity>)} />
      <Modal visible={!!form} animationType="slide">
        <ScrollView style={s.c}>
          <Text style={s.title}>{form?.id ? 'Editar' : 'Novo'}</Text>
          {fields.map(fl => <TextInput key={fl.key} style={s.in} placeholder={fl.label} keyboardType={fl.num ? 'numeric' : 'default'}
            value={form?.[fl.key] == null ? '' : String(form[fl.key])} onChangeText={v => setForm({ ...form, [fl.key]: fl.num ? v.replace(',', '.') : v })} />)}
          <Button title="Salvar" onPress={save} /><View style={{ height: 8 }} /><Button title="Cancelar" color="gray" onPress={() => setForm(null)} />
        </ScrollView>
      </Modal>
    </View>
  );
}

export function Profile() {
  const { user, signOut } = useContext(AuthContext);
  return (
    <View style={[s.c, { justifyContent: 'center' }]}>
      <Text style={s.title}>{user?.nome}</Text><Text style={{ marginBottom: 20 }}>{user?.email}</Text>
      <Button title="Sair" color="crimson" onPress={signOut} />
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 26, fontWeight: 'bold', marginVertical: 12 }, bold: { fontWeight: 'bold', fontSize: 16 },
  in: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, marginBottom: 10 },
  card: { flexDirection: 'row', gap: 10, padding: 12, borderBottomWidth: 1, borderColor: '#eee', alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#ddd' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e5e7eb', marginRight: 8 },
});
