import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE_URL = "http://localhost:8087/api";

interface Usuario {
  id: number;
  username: string;
  email: string;
}

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);

  // Função para salvar dados do usuário
  const salvarDadosUsuario = async (userData: Usuario, userToken: string) => {
    try {
      await AsyncStorage.setItem('token', userToken);
      await AsyncStorage.setItem('usuario', JSON.stringify(userData));
      
      console.log('✅ Dados do usuário salvos:', userData.username);
      console.log('🔐 Token salvo com sucesso!');
      
      return true;
    } catch (error) {
      console.error('❌ Erro ao salvar dados do usuário:', error);
      return false;
    }
  };

  const handleLogin = async () => {
    if (!email || !senha) {
      Alert.alert("Erro", "Por favor, preencha todos os campos");
      return;
    }

    if (!email.includes("@")) {
      Alert.alert("Erro", "Por favor, insira um email válido");
      return;
    }

    setLoading(true);

    try {
      console.log("📤 Enviando login...", { email });

      const response = await fetch(`${API_BASE_URL}/auth/signin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password: senha,
        }),
      });

      console.log("📩 Status do login:", response.status);

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Login bem-sucedido:", data);

        // Verificar se temos token e dados do usuário
        if (data.token) {
          // Estrutura baseada na resposta real da sua API
          const usuarioData: Usuario = {
            id: data.id || data.user?.id || 0,
            username: data.username || data.user?.username || "Usuário",
            email: data.email || data.user?.email || email
          };

          console.log("👤 Dados do usuário:", usuarioData);

          // Salvar token e dados do usuário
          const salvou = await salvarDadosUsuario(usuarioData, data.token);
          
          if (salvou) {
            console.log("🚀 Navegando para home...");
            Alert.alert("Sucesso", `Bem-vindo, ${usuarioData.username}!`);
            
            // Navegar para home após login bem-sucedido
            setTimeout(() => {
              router.replace("/home");
            }, 500);
            
          } else {
            Alert.alert("Erro", "Erro ao salvar dados do usuário");
          }
        } else {
          Alert.alert("Erro", "Token não recebido do servidor");
        }
      } else {
        // Tentar parsear como JSON primeiro
        try {
          const errorData = await response.json();
          console.log("❌ Erro no login (JSON):", response.status, errorData);
          
          if (response.status === 401) {
            Alert.alert("Erro", "Email ou senha incorretos");
          } else if (response.status === 404) {
            Alert.alert("Erro", "Usuário não encontrado");
          } else {
            Alert.alert("Erro", errorData.message || "Erro no login");
          }
        } catch (jsonError) {
          // Se não for JSON, usar text
          const errorText = await response.text();
          console.log("❌ Erro no login (text):", response.status, errorText);

          if (response.status === 401) {
            Alert.alert("Erro", "Email ou senha incorretos");
          } else if (response.status === 404) {
            Alert.alert("Erro", "Usuário não encontrado");
          } else {
            Alert.alert("Erro", `Erro no servidor: ${response.status}`);
          }
        }
      }
    } catch (error) {
      console.log("❌ Erro de conexão:", error);
      Alert.alert(
        "Erro de Conexão", 
        "Não foi possível conectar ao servidor. Verifique:\n\n• Sua conexão com a internet\n• Se o servidor está rodando\n• A URL da API"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCadastro = () => {
    router.push("/cadastro");
  };

  // Função para preencher campos de teste (remova em produção)
  const preencherTeste = () => {
    setEmail("usuario@exemplo.com");
    setSenha("senha123");
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Faça Login</Text>
        <Text style={styles.subtitle}>Acesse sua conta para continuar</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Endereço de email</Text>
          <TextInput
            style={styles.input}
            placeholder="seu@email.com"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="Sua senha"
            secureTextEntry
            placeholderTextColor="#999"
            value={senha}
            onChangeText={setSenha}
            autoComplete="password"
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Entrar</Text>
          )}
        </TouchableOpacity>


        <View style={styles.footer}>
          <Text style={styles.footerText}>Não tem uma conta?</Text>
          <TouchableOpacity onPress={handleCadastro}>
            <Text style={styles.link}>Cadastre-se aqui</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  content: {
    width: "100%",
    maxWidth: 400,
    alignItems: "flex-start",
  },
  title: {
    color: "#002E80",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 8,
    textAlign: "left",
  },
  subtitle: {
    color: "#666",
    fontSize: 16,
    marginBottom: 40,
    fontWeight: "400",
  },
  inputGroup: {
    width: "100%",
    marginBottom: 20,
  },
  label: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#f8f9fa",
  },
  button: {
    backgroundColor: "#002E80",
    padding: 16,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#002E80",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  testButton: {
    backgroundColor: "#10B981",
  },
  buttonDisabled: {
    backgroundColor: "#9CA3AF",
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  footer: {
    width: "100%",
    alignItems: "center",
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  footerText: {
    color: "#666",
    fontSize: 14,
    marginBottom: 8,
  },
  link: {
    color: "#002E80",
    fontWeight: "600",
    fontSize: 14,
    textDecorationLine: "underline",
  },
});