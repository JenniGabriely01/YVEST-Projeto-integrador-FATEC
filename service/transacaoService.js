import api from './api';

export const transacaoService = {
  // Criar transação
  criarTransacao: async (dadosTransacao) => {
    try {
      const response = await api.post('/api/transactions', dadosTransacao);
      return response.data;
    } catch (error) {
      console.error('Erro ao criar transação:', error);
      throw error;
    }
  },

  // Listar todas as transações
  listarTransacoes: async () => {
    try {
      const response = await api.get('/api/transactions');
      return response.data;
    } catch (error) {
      console.error('Erro ao listar transações:', error);
      throw error;
    }
  },

  // Obter transação por ID
  obterTransacao: async (id) => {
    try {
      const response = await api.get(`/api/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao obter transação:', error);
      throw error;
    }
  },

  // Atualizar transação
  atualizarTransacao: async (id, dadosTransacao) => {
    try {
      const response = await api.put(`/api/transactions/${id}`, dadosTransacao);
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar transação:', error);
      throw error;
    }
  },

  // Deletar transação
  deletarTransacao: async (id) => {
    try {
      const response = await api.delete(`/api/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao deletar transação:', error);
      throw error;
    }
  },

  // Listar transações por categoria
  listarTransacoesPorCategoria: async (categoriaId) => {
    try {
      const response = await api.get(`/api/transactions/category/${categoriaId}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao listar transações por categoria:', error);
      throw error;
    }
  },

  // Listar transações por período
  listarTransacoesPorPeriodo: async (dataInicio, dataFim) => {
    try {
      const response = await api.get('/api/transactions/date-range', {
        params: {
          startDate: dataInicio,
          endDate: dataFim
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao listar transações por período:', error);
      throw error;
    }
  },

  // Obter saldo total
  obterSaldo: async () => {
    try {
      const response = await api.get('/api/transactions/balance');
      return response.data;
    } catch (error) {
      console.error('Erro ao obter saldo:', error);
      throw error;
    }
  },

  // Obter totais (income, expense, balance)
  obterTotais: async () => {
    try {
      const response = await api.get('/api/transactions/totals');
      return response.data;
    } catch (error) {
      console.error('Erro ao obter totais:', error);
      throw error;
    }
  }
};

export default transacaoService;
