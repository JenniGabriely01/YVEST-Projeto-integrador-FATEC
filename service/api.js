import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// URL da API (ajuste conforme necessário)
const API_URL = 'http://localhost:8087';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor para adicionar token no React Native
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem("token");
    
    console.log('🔐 Token recuperado:', token);

    if (token) {
      // Tente diferentes formatos de header
      config.headers['token'] = token; // Header personalizado
      config.headers['token'] = token; // Header padrão
    } else {
      console.warn('⚠️ Nenhum token encontrado no AsyncStorage');
    }

    console.log('📱 [RN] Request Headers:', config.headers);
    console.log('📱 [RN] Request URL:', config.baseURL + config.url);

    return config;
  } catch (error) {
    console.log('❌ [RN] Erro ao obter token:', error);
    return config;
  }
});

api.interceptors.response.use(
  response => {
    console.log('✅ [RN] Response:', response.status);
    return response;
  },
  error => {
    console.log('❌ [RN] Erro completo:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      headers: error.response?.headers
    });
    return Promise.reject(error);
  }
);

export default api;