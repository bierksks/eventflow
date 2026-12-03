import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
export const BASE_URL = 'http://192.168.1.12:3000'; // TROQUE pelo IP do PC ou URL da API hospedada
export const AuthContext = React.createContext();
export const getToken = () => AsyncStorage.getItem('token');
export const setToken = t => (t ? AsyncStorage.setItem('token', t) : AsyncStorage.removeItem('token'));
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { Authorization: 'Bearer ' + (await getToken()) };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE_URL + path, { method, headers, body: form || (body && JSON.stringify(body)) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.erro || 'Erro na requisição');
  return data;
}
