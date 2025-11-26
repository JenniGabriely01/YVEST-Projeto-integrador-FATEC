import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const userService = {
  // Obter dados do usuário
  obterPerfil: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token de autenticação não encontrado');
      }

      const response = await api.get('/api/user/profile', {
        headers: {
          'token': token
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao obter perfil:', error);
      throw error;
    }
  },

  // Atualizar dados do usuário
  atualizarPerfil: async (dadosAtualizacao) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token de autenticação não encontrado');
      }

      const response = await api.put('/api/user/profile', dadosAtualizacao, {
        headers: {
          'token': token,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      throw error;
    }
  },

  // Alterar senha
  alterarSenha: async (senhaAtual, novaSenha) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token de autenticação não encontrado');
      }

      const response = await api.put('/api/user/password', {
        currentPassword: senhaAtual,
        newPassword: novaSenha
      }, {
        headers: {
          'token': token,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      throw error;
    }
  },

  // Deletar conta
  deletarConta: async (senha) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token de autenticação não encontrado');
      }

      const response = await api.delete('/api/user/account', {
        headers: {
          'token': token,
          'Content-Type': 'application/json'
        },
        data: {
          password: senha
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao deletar conta:', error);
      throw error;
    }
  },

  // Obter estatísticas do usuário
  obterEstatisticas: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token de autenticação não encontrado');
      }

      const response = await api.get('/api/user/stats', {
        headers: {
          'token': token
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao obter estatísticas:', error);
      throw error;
    }
  }
};

export default userService;