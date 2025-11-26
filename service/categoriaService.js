// src/services/categoriaService.js
import api from "./api";

export const categoriaService = {
  // Criar categoria
  criarCategoria: async (dados) => {
    try {
      const response = await api.post("/api/categories", dados);
      return response.data;
    } catch (error) {
      console.error("Erro ao criar categoria:", error);
      throw error;
    }
  },

  // Listar categorias
  listarCategorias: async () => {
    try {
      const response = await api.get("/api/categories");
      return response.data;  // Deve retornar um array de objetos: [{ id, category_name }]
    } catch (error) {
      console.error("Erro ao listar categorias:", error);
      throw error;
    }
  },

  // Buscar categoria por ID
  obterCategoria: async (id) => {
    try {
      const response = await api.get(`/api/categories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Erro ao obter categoria:", error);
      throw error;
    }
  },

  // Atualizar categoria
  atualizarCategoria: async (id, dados) => {
    try {
      const response = await api.put(`/api/categories/${id}`, dados);
      return response.data;
    } catch (error) {
      console.error("Erro ao atualizar categoria:", error);
      throw error;
    }
  },

  // Deletar categoria
  deletarCategoria: async (id) => {
    try {
      const response = await api.delete(`/api/categories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Erro ao deletar categoria:", error);
      throw error;
    }
  }
};

export default categoriaService;
