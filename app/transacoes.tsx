import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import transacaoService from '../service/transacaoService';
import categoriaService from '../service/categoriaService';

interface Transacao {
  id: number;
  amount: number;
  description: string;
  date: string;
  status: 'INCOME' | 'EXPENSE';
  category: {
    id: number;
    category_name: string;
  };
}

interface Categoria {
  id: number;
  category_name: string;
}

interface Usuario {
  id: number;
  username: string;
  email: string;
}

interface Totais {
  income: number;
  expense: number;
  balance: number;
}

export default function Transacoes() {
  const router = useRouter();
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [filtroModalVisible, setFiltroModalVisible] = useState(false);
  const [totais, setTotais] = useState<Totais>({ income: 0, expense: 0, balance: 0 });

  // Estados para nova transação
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<Categoria | null>(null);
  const [tipoTransacao, setTipoTransacao] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [salvando, setSalvando] = useState(false);

  // Estados para filtros
  const [filtroCategoria, setFiltroCategoria] = useState<number | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'INCOME' | 'EXPENSE'>('TODOS');
  const [pesquisa, setPesquisa] = useState('');

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Carregar token e usuário
      const userToken = await AsyncStorage.getItem('token');
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      
      setToken(userToken);
      if (usuarioSalvo) {
        setUsuario(JSON.parse(usuarioSalvo));
      }

      // Sempre carrega categorias (não precisa de token)
      await carregarCategorias();

      // Só carrega transações e totais se tiver token
      if (userToken) {
        await Promise.all([
          carregarTransacoes(),
          carregarTotais()
        ]);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar os dados');
    } finally {
      setLoading(false);
    }
  };

  const carregarTransacoes = async () => {
    try {
      const response = await transacaoService.listarTransacoes();
      setTransacoes(response);
    } catch (error: any) {
      console.error('Erro ao carregar transações:', error);
      if (error.response?.status === 401) {
        await handleLogout();
      }
      throw error;
    }
  };

  const carregarCategorias = async () => {
    try {
      const response = await categoriaService.listarCategorias();
      setCategorias(response);
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
      throw error;
    }
  };

  const carregarTotais = async () => {
    try {
      const response = await transacaoService.obterTotais();
      setTotais(response);
    } catch (error: any) {
      console.error('Erro ao carregar totais:', error);
      if (error.response?.status === 401) {
        await handleLogout();
      }
      throw error;
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('usuario');
    setToken(null);
    setUsuario(null);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await carregarDados();
    setRefreshing(false);
  };

  const handleNovaTransacao = async () => {
    if (!token) {
      Alert.alert('Autenticação Necessária', 'Faça login para cadastrar transações', [
        {
          text: 'Fazer Login',
          onPress: () => router.push('/login')
        },
        {
          text: 'Cancelar',
          style: 'cancel'
        }
      ]);
      return;
    }

    if (!valor || !descricao || !categoriaSelecionada) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios');
      return;
    }

    if (Number(valor) <= 0) {
      Alert.alert('Atenção', 'O valor deve ser maior que zero');
      return;
    }

    try {
      setSalvando(true);
      
      const transacaoData = {
        amount: Number(valor),
        description: descricao.trim(),
        date: new Date().toISOString().split('T')[0],
        status: tipoTransacao,
        category: {
          id: categoriaSelecionada.id
        }
      };

      await transacaoService.criarTransacao(transacaoData);
      
      Alert.alert('Sucesso', 'Transação cadastrada com sucesso!');
      setModalVisible(false);
      limparFormulario();
      await carregarDados();
      
    } catch (error: any) {
      console.error('Erro ao salvar transação:', error);
      
      if (error.response?.status === 401) {
        Alert.alert('Sessão Expirada', 'Faça login novamente');
        await handleLogout();
      } else {
        Alert.alert('Erro', 'Não foi possível salvar a transação');
      }
    } finally {
      setSalvando(false);
    }
  };

  const limparFormulario = () => {
    setValor('');
    setDescricao('');
    setCategoriaSelecionada(null);
    setTipoTransacao('EXPENSE');
  };

  const limparFiltros = () => {
    setFiltroCategoria(null);
    setFiltroTipo('TODOS');
    setPesquisa('');
  };

  // Filtrar transações
  const transacoesFiltradas = transacoes.filter(transacao => {
    const matchesCategoria = filtroCategoria ? transacao.category.id === filtroCategoria : true;
    const matchesTipo = filtroTipo !== 'TODOS' ? transacao.status === filtroTipo : true;
    const matchesPesquisa = pesquisa ? 
      transacao.description.toLowerCase().includes(pesquisa.toLowerCase()) : true;
    
    return matchesCategoria && matchesTipo && matchesPesquisa;
  });

  const formatarData = (dataString: string) => {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR');
  };

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  // Função para criar ícones simples com texto
  const criarIcone = (texto: string, cor: string) => (
    <View style={[styles.iconePlaceholder, { backgroundColor: cor }]}>
      <Text style={styles.iconeTexto}>{texto}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#002E80" />
        <Text style={styles.loadingText}>Carregando transações...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Simplificado */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transações</Text>
        <TouchableOpacity onPress={() => setFiltroModalVisible(true)} style={styles.filterButton}>
          <Text style={styles.filterText}>Filtrar</Text>
        </TouchableOpacity>
      </View>

      {/* Conteúdo Principal */}
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Cards de Resumo */}
        {token && (
          <>
            <View style={styles.cardsRow}>
              <View style={[styles.resumoCard, styles.entradaCard]}>
                {criarIcone('↑', '#2E8B57')}
                <View>
                  <Text style={styles.resumoLabel}>Entradas</Text>
                  <Text style={styles.resumoValor}>{formatarMoeda(totais.income)}</Text>
                </View>
              </View>

              <View style={[styles.resumoCard, styles.saidaCard]}>
                {criarIcone('↓', '#DC143C')}
                <View>
                  <Text style={styles.resumoLabel}>Saídas</Text>
                  <Text style={styles.resumoValor}>{formatarMoeda(totais.expense)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.saldoCard}>
              <Text style={styles.saldoLabel}>Saldo Total</Text>
              <Text style={[
                styles.saldoValor,
                { color: totais.balance >= 0 ? '#2E8B57' : '#DC143C' }
              ]}>
                {formatarMoeda(totais.balance)}
              </Text>
            </View>
          </>
        )}

        {/* Barra de Pesquisa */}
        <View style={styles.pesquisaContainer}>
          <TextInput
            placeholder="Pesquisar transações..."
            style={styles.pesquisaInput}
            value={pesquisa}
            onChangeText={setPesquisa}
          />
          <Text style={styles.pesquisaIcon}>🔍</Text>
        </View>

        {/* Aviso se não estiver logado */}
        {!token && (
          <View style={styles.authWarning}>
            <Text style={styles.authWarningText}>
              🔐 Faça login para ver suas transações
            </Text>
            <TouchableOpacity 
              style={styles.loginButton} 
              onPress={() => router.push('/login')}
            >
              <Text style={styles.loginButtonText}>Fazer Login</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Lista de Transações */}
        {token && (
          <>
            <View style={styles.transacoesHeader}>
              <Text style={styles.transacoesTitle}>
                Últimas Transações {transacoesFiltradas.length > 0 ? `(${transacoesFiltradas.length})` : ''}
              </Text>
            </View>

            {transacoesFiltradas.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>💸</Text>
                <Text style={styles.emptyText}>
                  {transacoes.length === 0 ? 'Nenhuma transação encontrada' : 'Nenhuma transação com os filtros aplicados'}
                </Text>
                <Text style={styles.emptySubtext}>
                  {transacoes.length === 0 ? 'Cadastre sua primeira transação!' : 'Tente alterar os filtros de busca'}
                </Text>
              </View>
            ) : (
              transacoesFiltradas.map((transacao) => (
                <View key={transacao.id} style={styles.transacaoCard}>
                  <View style={styles.transacaoLeft}>
                    <View style={[
                      styles.transacaoIcon,
                      { backgroundColor: transacao.status === 'INCOME' ? '#E8F5E8' : '#FFE8E8' }
                    ]}>
                      <Text style={styles.transacaoTipoIcon}>
                        {transacao.status === 'INCOME' ? '↑' : '↓'}
                      </Text>
                    </View>
                    <View style={styles.transacaoInfo}>
                      <Text style={styles.transacaoDescricao}>{transacao.description}</Text>
                      <Text style={styles.transacaoCategoria}>{transacao.category.category_name}</Text>
                      <Text style={styles.transacaoData}>{formatarData(transacao.date)}</Text>
                    </View>
                  </View>
                  <Text style={[
                    styles.transacaoValor,
                    { color: transacao.status === 'INCOME' ? '#2E8B57' : '#DC143C' }
                  ]}>
                    {transacao.status === 'INCOME' ? '+' : '-'} {formatarMoeda(transacao.amount)}
                  </Text>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Botão Nova Transação */}
      {token && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Modal Nova Transação */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nova Transação</Text>

            {/* Seletor de Tipo */}
            <View style={styles.tipoContainer}>
              <TouchableOpacity
                style={[
                  styles.tipoButton,
                  tipoTransacao === 'EXPENSE' && styles.tipoButtonActive
                ]}
                onPress={() => setTipoTransacao('EXPENSE')}
              >
                <Text style={[
                  styles.tipoButtonText,
                  tipoTransacao === 'EXPENSE' && styles.tipoButtonTextActive
                ]}>
                  Saída
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tipoButton,
                  tipoTransacao === 'INCOME' && styles.tipoButtonActive
                ]}
                onPress={() => setTipoTransacao('INCOME')}
              >
                <Text style={[
                  styles.tipoButtonText,
                  tipoTransacao === 'INCOME' && styles.tipoButtonTextActive
                ]}>
                  Entrada
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Valor (ex: 150.50)"
              style={styles.input}
              keyboardType="numeric"
              value={valor}
              onChangeText={setValor}
            />

            <TextInput
              placeholder="Descrição"
              style={styles.input}
              value={descricao}
              onChangeText={setDescricao}
              multiline
            />

            <Text style={styles.selectLabel}>Categoria</Text>
            <ScrollView style={styles.categoriasList} nestedScrollEnabled={true}>
              {categorias.map((categoria) => (
                <TouchableOpacity
                  key={categoria.id}
                  style={[
                    styles.categoriaItem,
                    categoriaSelecionada?.id === categoria.id && styles.categoriaItemSelected
                  ]}
                  onPress={() => setCategoriaSelecionada(categoria)}
                >
                  <Text style={[
                    styles.categoriaText,
                    categoriaSelecionada?.id === categoria.id && styles.categoriaTextSelected
                  ]}>
                    {categoria.category_name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  limparFormulario();
                }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton, salvando && styles.saveButtonDisabled]}
                onPress={handleNovaTransacao}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Filtros */}
      <Modal
        visible={filtroModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Filtrar Transações</Text>

            <Text style={styles.filterLabel}>Tipo de Transação</Text>
            <View style={styles.filterOptions}>
              {['TODOS', 'INCOME', 'EXPENSE'].map((tipo) => (
                <TouchableOpacity
                  key={tipo}
                  style={[
                    styles.filterOption,
                    filtroTipo === tipo && styles.filterOptionSelected
                  ]}
                  onPress={() => setFiltroTipo(tipo as any)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    filtroTipo === tipo && styles.filterOptionTextSelected
                  ]}>
                    {tipo === 'TODOS' ? 'Todos' : tipo === 'INCOME' ? 'Entradas' : 'Saídas'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterLabel}>Categoria</Text>
            <ScrollView style={styles.categoriasList} nestedScrollEnabled={true}>
              <TouchableOpacity
                style={[
                  styles.categoriaItem,
                  !filtroCategoria && styles.categoriaItemSelected
                ]}
                onPress={() => setFiltroCategoria(null)}
              >
                <Text style={[
                  styles.categoriaText,
                  !filtroCategoria && styles.categoriaTextSelected
                ]}>
                  Todas as categorias
                </Text>
              </TouchableOpacity>
              {categorias.map((categoria) => (
                <TouchableOpacity
                  key={categoria.id}
                  style={[
                    styles.categoriaItem,
                    filtroCategoria === categoria.id && styles.categoriaItemSelected
                  ]}
                  onPress={() => setFiltroCategoria(categoria.id)}
                >
                  <Text style={[
                    styles.categoriaText,
                    filtroCategoria === categoria.id && styles.categoriaTextSelected
                  ]}>
                    {categoria.category_name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={limparFiltros}
              >
                <Text style={styles.cancelButtonText}>Limpar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={() => setFiltroModalVisible(false)}
              >
                <Text style={styles.saveButtonText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#002E80',
  },
  backButton: {
    padding: 10,
  },
  backText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  filterButton: {
    padding: 10,
  },
  filterText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 15,
  },
  cardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  resumoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    elevation: 2,
  },
  entradaCard: {
    backgroundColor: '#E8F5E8',
  },
  saidaCard: {
    backgroundColor: '#FFE8E8',
  },
  iconePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  iconeTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resumoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  resumoValor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  saldoCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
  },
  saldoLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  saldoValor: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  pesquisaContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  pesquisaInput: {
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    paddingLeft: 45,
    borderRadius: 10,
    fontSize: 16,
    elevation: 2,
  },
  pesquisaIcon: {
    position: 'absolute',
    left: 15,
    top: 12,
    fontSize: 16,
    color: '#666',
  },
  authWarning: {
    backgroundColor: '#FFF3CD',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    marginBottom: 20,
  },
  authWarningText: {
    color: '#856404',
    fontSize: 14,
    marginBottom: 10,
  },
  loginButton: {
    backgroundColor: '#002E80',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  transacoesHeader: {
    marginBottom: 15,
  },
  transacoesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002E80',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  transacaoCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },
  transacaoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transacaoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transacaoTipoIcon: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  transacaoInfo: {
    flex: 1,
  },
  transacaoDescricao: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  transacaoCategoria: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  transacaoData: {
    fontSize: 12,
    color: '#999',
  },
  transacaoValor: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 25,
    width: 60,
    height: 60,
    backgroundColor: '#002E80',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  fabText: {
    color: '#fff',
    fontSize: 34,
    marginTop: -3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#002E80',
    marginBottom: 20,
    textAlign: 'center',
  },
  tipoContainer: {
    flexDirection: 'row',
    marginBottom: 15,
    borderRadius: 10,
    backgroundColor: '#f2f2f2',
    padding: 4,
  },
  tipoButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  tipoButtonActive: {
    backgroundColor: '#002E80',
  },
  tipoButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  tipoButtonTextActive: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  selectLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  categoriasList: {
    maxHeight: 150,
    marginBottom: 20,
  },
  categoriaItem: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 5,
    backgroundColor: '#f8f9fa',
  },
  categoriaItemSelected: {
    backgroundColor: '#002E80',
  },
  categoriaText: {
    fontSize: 16,
    color: '#333',
  },
  categoriaTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  saveButton: {
    backgroundColor: '#002E80',
  },
  saveButtonDisabled: {
    backgroundColor: '#7a9cd6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    marginTop: 10,
  },
  filterOptions: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  filterOption: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    marginHorizontal: 5,
  },
  filterOptionSelected: {
    backgroundColor: '#002E80',
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterOptionTextSelected: {
    color: '#fff',
  },
});