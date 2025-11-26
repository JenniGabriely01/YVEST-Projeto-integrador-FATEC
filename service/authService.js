// service/authService.js
import AsyncStorage from '@react-native-async-storage/async-storage';

export const authService = {
  // Salvar token após login
  salvarToken: async (token) => {
    try {
      await AsyncStorage.setItem('token', token);
      console.log('✅ Token salvo com sucesso');
      return true;
    } catch (error) {
      console.error('❌ Erro ao salvar token:', error);
      return false;
    }
  },

  // Recuperar token
  recuperarToken: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      return token;
    } catch (error) {
      console.error('❌ Erro ao recuperar token:', error);
      return null;
    }
  },

  // Remover token (logout)
  removerToken: async () => {
    try {
      await AsyncStorage.removeItem('token');
      console.log('✅ Token removido com sucesso');
      return true;
    } catch (error) {
      console.error('❌ Erro ao remover token:', error);
      return false;
    }
  },

  // Verificar se usuário está autenticado
  estaAutenticado: async () => {
    const token = await AsyncStorage.getItem('token');
    return !!token;
  }
};