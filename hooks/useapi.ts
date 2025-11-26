import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Função para obter a URL base dinamicamente
  const getApiBaseUrl = useCallback(() => {
    if (Platform.OS === 'web') {
      return 'http://localhost:8087'; // Web - mesma porta do seu backend
    } else {
      // Para Android/iOS - ajuste conforme seu IP
      return 'http://192.168.56.1:8087'; // ⚠️ Use seu IP real
    }
  }, []);

  // Função genérica para chamadas API
  const execute = useCallback(async <T>(
    apiCall: () => Promise<T>,
    successMessage?: string
  ): Promise<T> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall();
      
      if (successMessage) {
        console.log('✅', successMessage);
      }
      
      return result;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Erro na requisição';
      setError(errorMessage);
      console.error('❌ Erro na API:', errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    execute,
    clearError,
    getApiBaseUrl
  };
};