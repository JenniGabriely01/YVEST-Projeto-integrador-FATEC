import { useEffect, useState } from 'react';
import { testarConexao } from '../services/testarConexao';

export const useConexao = () => {
  const [conectado, setConectado] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const verificarConexao = async () => {
    setCarregando(true);
    setErro(null);
    
    try {
      const resultado = await testarConexao();
      setConectado(resultado.conectado);
      if (!resultado.conectado) {
        setErro(resultado.mensagem);
      }
    } catch (error) {
      setConectado(false);
      setErro('Erro ao testar conexão');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    verificarConexao();

    // Verificar a cada 30 segundos se necessário
    const interval = setInterval(verificarConexao, 30000);
    
    return () => clearInterval(interval);
  }, []);

  return {
    conectado,
    carregando,
    erro,
    recarregar: verificarConexao
  };
};