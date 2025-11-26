import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

interface Mensagem {
  id: string;
  texto: string;
  isUsuario: boolean;
  timestamp: number;
  tipo?: 'pergunta' | 'resposta' | 'analise' | 'dica' | 'investimento';
}

interface Servico {
  nome: string;
  icone: string;
  descricao: string;
  tipo: 'analise' | 'dicas' | 'investimento' | 'pergunta';
}

export default function Assistente() {
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [pergunta, setPergunta] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<any>(null);
  const [modalServicosVisible, setModalServicosVisible] = useState(false);

  const servicos: Servico[] = [
    {
      nome: 'Análise Financeira',
      icone: '📊',
      descricao: 'Obtenha uma análise detalhada da sua situação financeira',
      tipo: 'analise'
    },
    {
      nome: 'Dicas de Economia',
      icone: '💡',
      descricao: 'Receba dicas personalizadas para economizar',
      tipo: 'dicas'
    },
    {
      nome: 'Conselhos de Investimento',
      icone: '📈',
      descricao: 'Recomendações de investimento baseadas no seu perfil',
      tipo: 'investimento'
    },
    {
      nome: 'Pergunta Livre',
      icone: '💬',
      descricao: 'Faça qualquer pergunta sobre finanças',
      tipo: 'pergunta'
    }
  ];

  useEffect(() => {
    carregarDadosUsuario();
    // Mensagem de boas-vindas
    setTimeout(() => {
      adicionarMensagem({
        id: Date.now().toString(),
        texto: 'Olá! Sou seu assistente financeiro inteligente. Como posso ajudar você hoje?',
        isUsuario: false,
        timestamp: Date.now(),
        tipo: 'resposta'
      });
    }, 500);
  }, []);

  const carregarDadosUsuario = async () => {
    try {
      const userToken = await AsyncStorage.getItem('token');
      const usuarioSalvo = await AsyncStorage.getItem('usuario');
      
      setToken(userToken);
      if (usuarioSalvo) {
        setUsuario(JSON.parse(usuarioSalvo));
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const adicionarMensagem = (mensagem: Mensagem) => {
    setMensagens(prev => [...prev, mensagem]);
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/home');
    }
  };

  const fazerPergunta = async (textoPergunta: string, tipo: string = 'pergunta') => {
    if (!token) {
      Alert.alert('Autenticação Necessária', 'Faça login para usar o assistente', [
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

    if (!textoPergunta.trim()) {
      Alert.alert('Atenção', 'Digite uma pergunta');
      return;
    }

    setCarregando(true);

    // Adiciona mensagem do usuário
    const mensagemUsuario: Mensagem = {
      id: Date.now().toString(),
      texto: textoPergunta,
      isUsuario: true,
      timestamp: Date.now(),
      tipo: 'pergunta'
    };
    adicionarMensagem(mensagemUsuario);

    try {
      let url = '';
      let body = null;

      switch (tipo) {
        case 'analise':
          url = '/api/finance-chat/analysis';
          break;
        case 'dicas':
          url = '/api/finance-chat/tips';
          break;
        case 'investimento':
          url = '/api/finance-chat/investment-advice';
          break;
        default:
          url = '/api/finance-chat/ask';
          body = JSON.stringify({ question: textoPergunta });
      }

      const response = await fetch(`http://localhost:8087${url}`, {
        method: tipo === 'pergunta' ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'token': token
        },
        body: body
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao processar solicitação');
      }

      // Adiciona resposta do assistente
      const respostaTexto = data.answer || data.analysis || data.tips || data.advice || 'Desculpe, não consegui processar sua solicitação.';
      const mensagemAssistente: Mensagem = {
        id: (Date.now() + 1).toString(),
        texto: respostaTexto,
        isUsuario: false,
        timestamp: Date.now(),
        tipo: tipo as any
      };
      adicionarMensagem(mensagemAssistente);

    } catch (error: any) {
      console.error('Erro ao fazer pergunta:', error);
      
      const mensagemErro: Mensagem = {
        id: (Date.now() + 1).toString(),
        texto: '❌ Erro ao conectar com o servidor. Verifique sua conexão e tente novamente.',
        isUsuario: false,
        timestamp: Date.now(),
        tipo: 'resposta'
      };
      adicionarMensagem(mensagemErro);

      if (error.message?.includes('401') || error.message?.includes('autenticação')) {
        Alert.alert('Sessão Expirada', 'Faça login novamente');
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('usuario');
        setToken(null);
        setUsuario(null);
      }
    } finally {
      setCarregando(false);
      setPergunta('');
    }
  };

  const handleEnviarPergunta = () => {
    if (pergunta.trim() && !carregando) {
      fazerPergunta(pergunta.trim());
    }
  };

  const handleServicoPress = (servico: Servico) => {
    setModalServicosVisible(false);
    
    let perguntaPadrao = '';
    switch (servico.tipo) {
      case 'analise':
        perguntaPadrao = 'Gostaria de uma análise completa da minha situação financeira';
        break;
      case 'dicas':
        perguntaPadrao = 'Quero receber dicas para economizar e melhorar minhas finanças';
        break;
      case 'investimento':
        perguntaPadrao = 'Gostaria de conselhos sobre investimentos adequados para meu perfil';
        break;
      default:
        return;
    }
    
    fazerPergunta(perguntaPadrao, servico.tipo);
  };

  const limparConversa = () => {
    Alert.alert(
      'Limpar Conversa',
      'Tem certeza que deseja limpar toda a conversa?',
      [
        {
          text: 'Cancelar',
          style: 'cancel'
        },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: () => {
            setMensagens([]);
            // Adiciona mensagem de boas-vindas novamente
            setTimeout(() => {
              adicionarMensagem({
                id: Date.now().toString(),
                texto: 'Conversa limpa! Como posso ajudar você agora?',
                isUsuario: false,
                timestamp: Date.now(),
                tipo: 'resposta'
              });
            }, 300);
          }
        }
      ]
    );
  };

  const formatarHora = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCorPorTipo = (tipo?: string) => {
    switch (tipo) {
      case 'analise':
        return '#10B981';
      case 'dicas':
        return '#F59E0B';
      case 'investimento':
        return '#8B5CF6';
      default:
        return '#002E80';
    }
  };

  const getIconePorTipo = (tipo?: string) => {
    switch (tipo) {
      case 'analise':
        return '📊';
      case 'dicas':
        return '💡';
      case 'investimento':
        return '📈';
      default:
        return '🤖';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Assistente Financeiro</Text>
          <Text style={styles.headerSubtitle}>
            {usuario ? `Olá, ${usuario.username}` : 'Faça login para usar'}
          </Text>
        </View>
        <TouchableOpacity onPress={limparConversa} style={styles.clearButton}>
          <Ionicons name="trash-outline" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Aviso de autenticação */}
      {!token && (
        <View style={styles.authWarning}>
          <Text style={styles.authWarningText}>
            🔐 Faça login para conversar com o assistente
          </Text>
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={() => router.push('/login')}
          >
            <Text style={styles.loginButtonText}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Área de Conversa */}
      <KeyboardAvoidingView 
        style={styles.conversationContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        >
          {mensagens.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>Assistente Financeiro</Text>
              <Text style={styles.emptyText}>
                Estou aqui para ajudar você com suas finanças!
              </Text>
              <Text style={styles.emptySubtext}>
                Faça perguntas, peça análises ou obtenha dicas personalizadas.
              </Text>
            </View>
          ) : (
            mensagens.map((mensagem) => (
              <View
                key={mensagem.id}
                style={[
                  styles.messageBubble,
                  mensagem.isUsuario ? styles.userBubble : styles.assistantBubble,
                ]}
              >
                {!mensagem.isUsuario && (
                  <View style={styles.assistantHeader}>
                    <Text style={styles.assistantIcon}>
                      {getIconePorTipo(mensagem.tipo)}
                    </Text>
                    <View style={[styles.typeBadge, { backgroundColor: getCorPorTipo(mensagem.tipo) }]}>
                      <Text style={styles.typeBadgeText}>
                        {mensagem.tipo === 'analise' ? 'Análise' : 
                         mensagem.tipo === 'dica' ? 'Dicas' : 
                         mensagem.tipo === 'investimento' ? 'Investimento' : 'Assistente'}
                      </Text>
                    </View>
                  </View>
                )}
                <Text style={[
                  styles.messageText,
                  mensagem.isUsuario ? styles.userText : styles.assistantText
                ]}>
                  {mensagem.texto}
                </Text>
                <Text style={[
                  styles.timestamp,
                  mensagem.isUsuario ? styles.userTimestamp : styles.assistantTimestamp
                ]}>
                  {formatarHora(mensagem.timestamp)}
                </Text>
              </View>
            ))
          )}
          
          {carregando && (
            <View style={[styles.messageBubble, styles.assistantBubble]}>
              <View style={styles.assistantHeader}>
                <Text style={styles.assistantIcon}>🤖</Text>
                <View style={[styles.typeBadge, { backgroundColor: '#002E80' }]}>
                  <Text style={styles.typeBadgeText}>Pensando</Text>
                </View>
              </View>
              <View style={styles.typingIndicator}>
                <ActivityIndicator size="small" color="#002E80" />
                <Text style={styles.typingText}>Assistente está digitando...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Área de Input */}
        <View style={styles.inputContainer}>
          <TouchableOpacity 
            style={styles.servicesButton}
            onPress={() => setModalServicosVisible(true)}
          >
            <Ionicons name="apps" size={20} color="#002E80" />
          </TouchableOpacity>
          
          <TextInput
            style={styles.textInput}
            placeholder={token ? "Digite sua pergunta..." : "Faça login para usar o assistente"}
            placeholderTextColor="#999"
            value={pergunta}
            onChangeText={setPergunta}
            multiline
            maxLength={500}
            editable={!!token && !carregando}
            onSubmitEditing={handleEnviarPergunta}
          />
          
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!pergunta.trim() || carregando || !token) && styles.sendButtonDisabled
            ]}
            onPress={handleEnviarPergunta}
            disabled={!pergunta.trim() || carregando || !token}
          >
            {carregando ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Modal de Serviços */}
      <Modal
        visible={modalServicosVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalServicosVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Serviços Disponíveis</Text>
              <TouchableOpacity 
                onPress={() => setModalServicosVisible(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.servicesList}>
              {servicos.map((servico, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.serviceItem}
                  onPress={() => handleServicoPress(servico)}
                >
                  <Text style={styles.serviceIcon}>{servico.icone}</Text>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{servico.nome}</Text>
                    <Text style={styles.serviceDescription}>{servico.descricao}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>
              ))}
            </ScrollView>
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
    padding: 8,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  clearButton: {
    padding: 8,
  },
  authWarning: {
    backgroundColor: '#FFF3CD',
    padding: 15,
    margin: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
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
  conversationContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 15,
    paddingBottom: 10,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#002E80',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  messageBubble: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#002E80',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
  },
  assistantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  assistantIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  userText: {
    color: '#fff',
  },
  assistantText: {
    color: '#333',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    opacity: 0.7,
  },
  userTimestamp: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
  },
  assistantTimestamp: {
    color: '#999',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 15,
    paddingTop: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  servicesButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxHeight: 100,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#002E80',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002E80',
  },
  modalCloseButton: {
    padding: 4,
  },
  servicesList: {
    maxHeight: 400,
  },
  serviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  serviceIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#666',
  },
});