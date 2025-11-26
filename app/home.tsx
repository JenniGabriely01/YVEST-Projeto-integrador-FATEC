import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert
} from "react-native";
import { useRouter } from 'expo-router';
import Header from "../components/header";
import Menu from "../components/menu";
import categoriaService from "../service/categoriaService.js";
import transacaoService from "../service/transacaoService.js";
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Categoria {
  id: number;
  category_name: string;
}

interface Usuario {
  id: number;
  username: string;
  email: string;
}

interface ResumoFinanceiro {
  totalGastosMes: number;
  totalEntradasMes: number;
  saldoMes: number;
  percentualVariacao: number;
}

export default function Home() {
  const router = useRouter();
  const [mainModalVisible, setMainModalVisible] = useState(false);
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [selectedAction, setSelectedAction] = useState("");

  const [category_name, setNomeCategoria] = useState("");
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("");
  const [categoriaSelecionadaId, setCategoriaSelecionadaId] = useState<number | null>(null);

  const [showCategoryOptions, setShowCategoryOptions] = useState(false);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [tokenLoading, setTokenLoading] = useState(true);

  // Novo estado para resumo financeiro
  const [resumoFinanceiro, setResumoFinanceiro] = useState<ResumoFinanceiro>({
    totalGastosMes: 0,
    totalEntradasMes: 0,
    saldoMes: 0,
    percentualVariacao: 0
  });
  const [loadingResumo, setLoadingResumo] = useState(true);
  const [mostrarValores, setMostrarValores] = useState(true);

  // CARREGAR TOKEN, USUÁRIO, CATEGORIAS E RESUMO
  useEffect(() => {
    carregarDadosUsuario();
  }, []);

  const carregarDadosUsuario = async () => {
    try {
      setTokenLoading(true);
      setLoadingResumo(true);

      // Carregar token do AsyncStorage
      const userToken = await AsyncStorage.getItem('token');
      setToken(userToken);

      // Carregar dados do usuário
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      if (usuarioSalvo) {
        const usuarioData = JSON.parse(usuarioSalvo);
        // Verificar se o objeto de usuário é válido
        if (usuarioData && typeof usuarioData === 'object' && usuarioData.username) {
          setUsuario(usuarioData);
        } else {
          console.warn('Dados do usuário inválidos:', usuarioData);
          await AsyncStorage.removeItem('usuario');
        }
      }

      console.log('🔐 Token carregado:', userToken ? 'Sim' : 'Não');
      console.log('👤 Usuário carregado:', usuarioSalvo);

      // Carregar categorias independente do token
      await carregarCategorias();

      // Carregar resumo financeiro se tiver token
      if (userToken) {
        await carregarResumoFinanceiro();
      }

    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      setError("Erro de autenticação");
    } finally {
      setTokenLoading(false);
      setLoadingResumo(false);
    }
  };

  // FUNÇÃO PARA CARREGAR RESUMO FINANCEIRO
  const carregarResumoFinanceiro = async () => {
    try {
      setLoadingResumo(true);

      // Tenta buscar os totais mensais primeiro
      try {
        const totais = await transacaoService.obterTotais();
        setResumoFinanceiro({
          totalGastosMes: totais.expense || 0,
          totalEntradasMes: totais.income || 0,
          saldoMes: totais.balance || 0,
          percentualVariacao: 0
        });
      } catch (error) {
        console.log('Falha ao buscar totais:', error);
        // Define valores zerados em caso de erro
        setResumoFinanceiro({
          totalGastosMes: 0,
          totalEntradasMes: 0,
          saldoMes: 0,
          percentualVariacao: 0
        });
      }

    } catch (error) {
      console.error("Erro ao carregar resumo financeiro:", error);
      // Define valores zerados em caso de erro
      setResumoFinanceiro({
        totalGastosMes: 0,
        totalEntradasMes: 0,
        saldoMes: 0,
        percentualVariacao: 0
      });
    } finally {
      setLoadingResumo(false);
    }
  };

  // FUNÇÃO PARA SALVAR DADOS DO USUÁRIO (chamar após login bem-sucedido)
  const salvarDadosUsuario = async (userData: Usuario, userToken: string) => {
    try {
      // Validar dados do usuário antes de salvar
      if (!userData || !userData.username || !userData.id) {
        console.error('Dados do usuário inválidos:', userData);
        return;
      }

      await AsyncStorage.setItem('token', userToken);
      await AsyncStorage.setItem('usuario', JSON.stringify(userData));

      setToken(userToken);
      setUsuario(userData);

      console.log('✅ Dados do usuário salvos:', userData.username);

      // Recarregar resumo financeiro após login
      await carregarResumoFinanceiro();
    } catch (error) {
      console.error('❌ Erro ao salvar dados do usuário:', error);
    }
  };

  // FUNÇÃO PARA FAZER LOGOUT
  const handleLogout = async () => {
    Alert.alert(
      "Sair",
      "Deseja realmente sair da aplicação?",
      [
        {
          text: "Cancelar",
          style: "cancel"
        },
        {
          text: "Sair",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('token');
              await AsyncStorage.removeItem('usuario');
              setToken(null);
              setUsuario(null);
              // Resetar resumo financeiro
              setResumoFinanceiro({
                totalGastosMes: 0,
                totalEntradasMes: 0,
                saldoMes: 0,
                percentualVariacao: 0
              });
              console.log('✅ Logout realizado com sucesso');
            } catch (error) {
              console.error('❌ Erro ao fazer logout:', error);
            }
          }
        }
      ]
    );
  };

  const carregarCategorias = async () => {
    try {
      setLoading(true);
      const resposta = await categoriaService.listarCategorias();

      if (Array.isArray(resposta)) {
        setCategorias(resposta);
      } else {
        console.warn("Formato inesperado:", resposta);
        setCategorias([]);
      }
      setError("");
    } catch (error: any) {
      console.error("Erro ao carregar categorias:", error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setError("Erro de autenticação ao carregar categorias");
      } else {
        setError("Erro ao carregar categorias");
      }
    } finally {
      setLoading(false);
    }
  };

  // VALIDAÇÕES
  const validarFormulario = () => {
    // Verificar autenticação para ações que precisam de token
    if ((selectedAction === "entrada" || selectedAction === "saida" || selectedAction === "categoria") && !token) {
      Alert.alert(
        "Autenticação Necessária",
        "Você precisa estar logado para realizar esta ação.",
        [
          {
            text: "Fazer Login",
            onPress: () => {
              console.log("Navegar para tela de login");
              router.push('/login');
            }
          },
          { text: "Cancelar", style: "cancel" }
        ]
      );
      return false;
    }

    if (selectedAction === "categoria") {
      if (!category_name.trim()) {
        alert("Por favor, informe o nome da categoria");
        return false;
      }
    } else if (selectedAction === "entrada" || selectedAction === "saida") {
      if (!categoriaSelecionadaId) {
        alert("Por favor, selecione uma categoria");
        return false;
      }
      if (!valor || Number(valor) <= 0) {
        alert("Por favor, informe um valor válido");
        return false;
      }
      if (!descricao.trim()) {
        alert("Por favor, informe uma descrição");
        return false;
      }
    }
    return true;
  };

  // ABRIR MODAL SECUNDÁRIO
  const openActionModal = (action: string) => {
    // Verificar autenticação antes de abrir o modal para ações que precisam de token
    if ((action === "entrada" || action === "saida" || action === "categoria") && !token) {
      Alert.alert(
        "Autenticação Necessária",
        "Você precisa estar logado para realizar esta ação.",
        [
          {
            text: "Fazer Login",
            onPress: () => {
              console.log("Navegar para tela de login");
              router.push('/login');
            }
          },
          { text: "Cancelar", style: "cancel" }
        ]
      );
      return;
    }

    setSelectedAction(action);
    setMainModalVisible(false);

    // Resetar estados
    setNomeCategoria("");
    setValor("");
    setDescricao("");
    setCategoriaSelecionada("");
    setCategoriaSelecionadaId(null);
    setShowCategoryOptions(false);

    setActionModalVisible(true);
  };

  // FECHAR MODAIS
  const fecharModais = () => {
    setMainModalVisible(false);
    setActionModalVisible(false);
    setSaveLoading(false);
  };

  // CRIAR CATEGORIA
  const handleCriarCategoria = async () => {
    if (!validarFormulario()) return;

    try {
      setSaveLoading(true);
      await categoriaService.criarCategoria({ category_name: category_name.trim() });

      alert("Categoria criada com sucesso!");

      // Recarregar categorias para incluir a nova
      await carregarCategorias();

      fecharModais();
    } catch (error: any) {
      console.log("Erro ao criar categoria:", error);

      // Verificar se é erro de autenticação
      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert(
          "Sessão Expirada",
          "Sua sessão expirou. Faça login novamente.",
          [
            {
              text: "Fazer Login",
              onPress: async () => {
                await AsyncStorage.removeItem('token');
                await AsyncStorage.removeItem('usuario');
                setToken(null);
                setUsuario(null);
                router.push('/login');
              }
            }
          ]
        );
      } else {
        alert("Erro ao criar categoria");
      }
    } finally {
      setSaveLoading(false);
    }
  };

  // CRIAR TRANSAÇÃO
  const handleSalvarTransacao = async (tipo: string) => {
    if (!validarFormulario()) return;

    try {
      setSaveLoading(true);

      console.log('🔐 Token sendo usado:', token ? 'Sim' : 'Não');

      // CORREÇÃO: Usar os valores corretos do enum (EXPENSE/INCOME)
      const statusCorreto = tipo === "entrada" ? "INCOME" : "EXPENSE";

      // Estrutura corrigida para o backend
      const transacaoData = {
        amount: Number(valor),
        date: new Date().toISOString().split('T')[0],
        description: descricao.trim(),
        status: statusCorreto,
        category: {
          id: categoriaSelecionadaId
        }
      };

      console.log("📤 Enviando transação:", JSON.stringify(transacaoData, null, 2));
      console.log("🎯 Tipo:", tipo, "-> Status:", statusCorreto);

      const response = await transacaoService.criarTransacao(transacaoData);

      console.log("✅ Transação salva com sucesso:", response);

      alert(tipo === "entrada" ? "Entrada cadastrada!" : "Saída cadastrada!");
      fecharModais();

      // Recarregar resumo financeiro após salvar transação
      await carregarResumoFinanceiro();

    } catch (error: any) {
      console.log("❌ Erro ao salvar transação:", error);
      console.log("🔍 Detalhes do erro:", error.response?.data);

      // Tratamento específico para erros de autenticação
      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert(
          "Sessão Expirada",
          "Sua sessão expirou. Faça login novamente.",
          [
            {
              text: "Fazer Login",
              onPress: async () => {
                await AsyncStorage.removeItem('token');
                await AsyncStorage.removeItem('usuario');
                setToken(null);
                setUsuario(null);
                router.push('/login');
              }
            }
          ]
        );
      } else if (error.response?.status === 400) {
        const errorDetails = error.response?.data;
        let errorMessage = "Erro nos dados. Verifique os valores informados.";

        if (errorDetails) {
          if (typeof errorDetails === 'string') {
            errorMessage = errorDetails;
          } else if (errorDetails.message) {
            errorMessage = errorDetails.message;
          } else if (errorDetails.error) {
            errorMessage = errorDetails.error;
          }
        }

        alert(`Erro: ${errorMessage}`);
      } else {
        alert("Erro ao salvar transação. Tente novamente.");
      }
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSave = async () => {
    if (selectedAction === "categoria") {
      await handleCriarCategoria();
    } else if (selectedAction === "entrada") {
      await handleSalvarTransacao("entrada");
    } else if (selectedAction === "saida") {
      await handleSalvarTransacao("saida");
    }
  };

  // SELECIONAR CATEGORIA
  const selecionarCategoria = (categoria: Categoria) => {
    setCategoriaSelecionada(categoria.category_name);
    setCategoriaSelecionadaId(categoria.id);
    setShowCategoryOptions(false);
  };

  // BOTÃO DE LOGIN
  const handleLogin = () => {
    Alert.alert(
      "Login Necessária",
      "Para usar todas as funcionalidades, faça login na aplicação.",
      [
        {
          text: "Fazer Login",
          onPress: () => {
            console.log("Navegar para tela de login");
            router.push('/login');
          }
        },
        { text: "Cancelar", style: "cancel" }
      ]
    );
  };

  // BOTÃO DO FAB
  const handleFabPress = () => {
    if (!token) {
      handleLogin();
    } else {
      setMainModalVisible(true);
    }
  };

  // FUNÇÃO AUXILIAR PARA OBTER INICIAL DO USUÁRIO
  const getUsuarioInicial = () => {
    if (!usuario || !usuario.username) return '?';
    return usuario.username.charAt(0).toUpperCase();
  };

  // FUNÇÃO PARA FORMATAR MOEDA
  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  // FUNÇÃO PARA OBTER COR BASEADA NO SALDO
  const getCorSaldo = (saldo: number) => {
    return saldo >= 0 ? '#2E8B57' : '#DC143C'; // Verde para positivo, vermelho para negativo
  };

  // FUNÇÃO PARA OBTER ÍCONE BASEADO NO SALDO
  const getIconeSaldo = (saldo: number) => {
    return saldo >= 0 ? '📈' : '📉';
  };

  // ATUALIZAR: Botão de olho para mostrar/esconder valores
  const toggleMostrarValores = () => {
    setMostrarValores(!mostrarValores);
  };

  return (
    <View style={styles.container}>
      {/* Header personalizado com nome do usuário */}
      <View style={styles.customHeader}>
        <View>
          <Text style={styles.welcomeText}>
            {usuario && usuario.username ? `Olá, ${usuario.username}! 👋` : 'Bem-vindo! 👋'}
          </Text>
          <Text style={styles.subtitleText}>
            Gerencie suas finanças de forma fácil e rápida
          </Text>
        </View>

        {usuario && (
          <TouchableOpacity style={styles.userBadge} onPress={() => router.push('/configuracoes')}>
            <Text style={styles.userInitial}>
              {getUsuarioInicial()}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Indicador de autenticação */}
      {!token && !tokenLoading && (
        <View style={styles.authWarning}>
          <Text style={styles.authWarningText}>
            🔐 Você não está autenticado. Faça login para usar todas as funcionalidades.
          </Text>
          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={{ paddingBottom: 220 }}>
        {/* Valor Mensal - AGORA DINÂMICO */}
        <View style={styles.balanceContainer}>
          <View>
            <Text style={styles.label}>Valor mensal gasto</Text>
            {loadingResumo ? (
              <ActivityIndicator size="small" color="#002E80" />
            ) : (
              <Text style={styles.value}>
                {mostrarValores ? formatarMoeda(resumoFinanceiro.totalGastosMes) : '••••••'}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={toggleMostrarValores}>
            <Image
              source={require("../assets/icons/eye.png")}
              style={[
                styles.eyeIcon,
                { tintColor: mostrarValores ? '#002E80' : '#999' }
              ]}
            />
          </TouchableOpacity>
        </View>

        {/* Cards de Resumo Expandidos - SÓ MOSTRA SE ESTIVER LOGADO */}
        {token && (
          <View style={styles.resumoContainer}>
            <View style={styles.resumoCard}>
              <View style={styles.resumoHeader}>
                <Text style={styles.resumoTitle}>Resumo Financeiro</Text>
                <Text style={styles.resumoPeriod}>
                  {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </Text>
              </View>

              <View style={styles.resumoRow}>
                <View style={styles.resumoItem}>
                  <Text style={styles.resumoLabel}>Entradas</Text>
                  <Text style={[styles.resumoValor, styles.entradaValor]}>
                    {mostrarValores ? formatarMoeda(resumoFinanceiro.totalEntradasMes) : '••••'}
                  </Text>
                </View>

                <View style={styles.resumoItem}>
                  <Text style={styles.resumoLabel}>Saídas</Text>
                  <Text style={[styles.resumoValor, styles.saidaValor]}>
                    {mostrarValores ? formatarMoeda(resumoFinanceiro.totalGastosMes) : '••••'}
                  </Text>
                </View>
              </View>

              <View style={styles.saldoContainer}>
                <Text style={styles.saldoLabel}>Saldo Total</Text>
                <View style={styles.saldoRow}>
                  <Text style={styles.saldoIcon}>
                    {getIconeSaldo(resumoFinanceiro.saldoMes)}
                  </Text>
                  <Text style={[styles.saldoValor, { color: getCorSaldo(resumoFinanceiro.saldoMes) }]}>
                    {mostrarValores ? formatarMoeda(resumoFinanceiro.saldoMes) : '••••••'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* 3 Cards */}
        <View style={styles.mainCardsRow}>
          <TouchableOpacity
            style={styles.mainCard}
            onPress={() => token ? router.push('/transacoes') : handleLogin()}
          >
            <Image source={require("../assets/icons/financas.png")} style={styles.mainCardIcon} />
            <Text style={styles.mainCardLabel}>Finanças</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mainCard}
            onPress={() => token ? router.push('/transacoes') : handleLogin()}
          >
            <Image source={require("../assets/icons/despesas.png")} style={styles.mainCardIcon} />
            <Text style={styles.mainCardLabel}>Despesas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mainCard}
            onPress={() => token ? router.push('/assistente') : handleLogin()}
          >
            <Text style={styles.assistantIcon}>🤖</Text>
            <Text style={styles.mainCardLabel}>Assistente</Text>
          </TouchableOpacity>
        </View>

        {/* CATEGORIAS */}
        <Text style={styles.sectionTitle}>Categorias</Text>

        <View style={styles.cardsRow}>
          {loading ? (
            <ActivityIndicator size="small" color="#002E80" />
          ) : error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : categorias.length === 0 ? (
            <Text style={styles.noDataText}>Nenhuma categoria encontrada</Text>
          ) : (
            categorias.map((item) => (
              <View style={styles.card} key={item.id}>
                <Image source={require("../assets/icons/financasCa.png")} style={styles.cardIcon} />
                <Text style={styles.cardLabel}>{item.category_name}</Text>
              </View>
            ))
          )}
        </View>

        {/* NOTÍCIAS */}
        <View style={styles.newsContainer}>
          <View style={styles.newsHeader}>
            <Text style={styles.newsTitle}>Notícias Recentes</Text>
            <Text style={styles.newsOptions}>•••</Text>
          </View>

          <View style={styles.newsCard}>
            <Image source={require("../assets/icons/not1.png")} style={styles.newsImage} />
            <View style={styles.newsContent}>
              <Text style={styles.newsText}>
                Mercado financeiro registra queda preocupante após taxações dos EUA
              </Text>
              <Text style={styles.newsDate}>14/10/2025</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Botão + */}
      <TouchableOpacity
        style={[styles.fab, !token && styles.fabDisabled]}
        onPress={handleFabPress}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* MODAL PRINCIPAL */}
      <Modal transparent visible={mainModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => openActionModal("categoria")}
            >
              <Text style={styles.modalButtonText}>Criar Categoria</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => openActionModal("entrada")}
            >
              <Text style={styles.modalButtonText}>Cadastrar Entrada</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => openActionModal("saida")}
            >
              <Text style={styles.modalButtonText}>Cadastrar Saída</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={fecharModais}>
              <Text style={styles.closeModal}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL SECUNDÁRIO */}
      <Modal transparent visible={actionModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.formModal}>
            <Text style={styles.formTitle}>
              {selectedAction === "categoria"
                ? "Criar Categoria"
                : selectedAction === "entrada"
                  ? "Cadastrar Entrada"
                  : "Cadastrar Saída"}
            </Text>

            {/* Criar Categoria */}
            {selectedAction === "categoria" && (
              <>
                <TextInput
                  placeholder="Nome da categoria"
                  style={styles.input}
                  value={category_name}
                  onChangeText={setNomeCategoria}
                  maxLength={50}
                />

                <TouchableOpacity
                  style={[styles.saveButton, saveLoading && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={saveLoading}
                >
                  {saveLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>Salvar Categoria</Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Entrada / Saída */}
            {(selectedAction === "entrada" || selectedAction === "saida") && (
              <>
                <TouchableOpacity
                  style={styles.select}
                  onPress={() => setShowCategoryOptions(!showCategoryOptions)}
                >
                  <Text style={{ color: categoriaSelecionada ? "#000" : "#666" }}>
                    {categoriaSelecionada || "Selecione a categoria"}
                  </Text>
                </TouchableOpacity>

                {showCategoryOptions && (
                  <View style={styles.optionsBox}>
                    <ScrollView nestedScrollEnabled={true}>
                      {categorias.length === 0 ? (
                        <Text style={styles.optionItem}>Nenhuma categoria disponível</Text>
                      ) : (
                        categorias.map((c) => (
                          <TouchableOpacity
                            key={c.id}
                            style={styles.optionItem}
                            onPress={() => selecionarCategoria(c)}
                          >
                            <Text>{c.category_name}</Text>
                          </TouchableOpacity>
                        ))
                      )}
                    </ScrollView>
                  </View>
                )}

                <TextInput
                  placeholder="Valor"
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
                  maxLength={100}
                />

                <TouchableOpacity
                  style={[styles.saveButton, saveLoading && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={saveLoading}
                >
                  {saveLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>
                      {selectedAction === "entrada" ? "Salvar Entrada" : "Salvar Saída"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity onPress={fecharModais}>
              <Text style={styles.closeModal}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Menu onPlusPress={handleFabPress} />
    </View>
  );
}

// Estilos atualizados
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff"
  },
  customHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#002E80',
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitleText: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginTop: 4,
  },
  userBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInitial: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002E80',
  },
  authWarning: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    margin: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
  },
  authWarningText: {
    color: '#856404',
    fontSize: 14,
    marginBottom: 8,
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
  balanceContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 15,
    marginTop: 25,
    alignItems: "center",
  },
  label: {
    fontSize: 18,
    color: "#3A3A3A"
  },
  value: {
    fontSize: 20,
    color: "#002E80",
    fontWeight: "700"
  },
  eyeIcon: {
    width: 24,
    height: 24,
  },
  resumoContainer: {
    paddingHorizontal: 15,
    marginTop: 15,
  },
  resumoCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  resumoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  resumoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002E80',
  },
  resumoPeriod: {
    fontSize: 14,
    color: '#666',
  },
  resumoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  resumoItem: {
    flex: 1,
    alignItems: 'center',
  },
  resumoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  resumoValor: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  entradaValor: {
    color: '#2E8B57',
  },
  saidaValor: {
    color: '#DC143C',
  },
  saldoContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 15,
    alignItems: 'center',
  },
  saldoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  saldoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saldoIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  saldoValor: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mainCardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    marginTop: 30,
  },
  mainCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 12,
    width: 110,
    borderRadius: 10,
    alignItems: "center",
    elevation: 3,
  },
  mainCardIcon: {
    width: 22,
    height: 22,
    marginRight: 8
  },
  assistantIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  mainCardLabel: {
    fontSize: 14,
    fontWeight: "600"
  },
  sectionTitle: {
    marginLeft: 15,
    marginTop: 25,
    fontWeight: "600",
    fontSize: 16
  },
  errorText: {
    color: "red",
    textAlign: 'center'
  },
  noDataText: {
    color: "#666",
    textAlign: 'center'
  },
  fabDisabled: {
    backgroundColor: '#7a9cd6',
    opacity: 0.6,
  },
  cardsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    paddingHorizontal: 15,
    marginTop: 20,
    minHeight: 80,
    alignItems: "center",
    gap: 10,
  },
  card: {
    backgroundColor: "#fff",
    width: 90,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    elevation: 4,
    marginBottom: 10,
  },
  cardIcon: {
    width: 24,
    height: 24
  },
  cardLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center'
  },
  newsContainer: {
    marginTop: 30,
    paddingHorizontal: 15
  },
  newsHeader: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  newsTitle: {
    fontWeight: "700",
    fontSize: 16,
    color: "#002E80"
  },
  newsOptions: {
    fontSize: 20,
    color: "#002E80"
  },
  newsCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 10,
    marginTop: 15,
    elevation: 3,
  },
  newsImage: {
    width: 80,
    height: 80,
    borderRadius: 10
  },
  newsContent: {
    flex: 1,
    marginLeft: 10
  },
  newsText: {
    fontWeight: "600"
  },
  newsDate: {
    color: "#777",
    fontSize: 12
  },
  fab: {
    position: "absolute",
    bottom: 80,
    right: 25,
    width: 60,
    height: 60,
    backgroundColor: "#002E80",
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    elevation: 10,
  },
  fabText: {
    color: "#fff",
    fontSize: 34,
    marginTop: -3
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    width: 260,
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 14,
    alignItems: "center",
  },
  modalButton: {
    backgroundColor: "#002E80",
    paddingVertical: 12,
    width: "100%",
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center",
  },
  modalButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600"
  },
  closeModal: {
    color: "#002E80",
    marginTop: 10,
    fontWeight: "700"
  },
  formModal: {
    width: 320,
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    maxHeight: '80%',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 15
  },
  input: {
    width: "100%",
    backgroundColor: "#f2f2f2",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  select: {
    width: "100%",
    backgroundColor: "#f2f2f2",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  optionsBox: {
    width: "100%",
    maxHeight: 140,
    backgroundColor: "#fff",
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  optionItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f2f2f2",
  },
  saveButton: {
    backgroundColor: "#002E80",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 6,
  },
  saveButtonDisabled: {
    backgroundColor: '#7a9cd6',
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700"
  },
});