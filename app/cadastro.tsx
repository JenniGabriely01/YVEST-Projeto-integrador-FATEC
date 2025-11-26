import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function Cadastro() {
    const router = useRouter();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [confirmarSenha, setConfirmarSenha] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleCadastro() {
        if (!name || !email || !senha || !confirmarSenha) {
            Alert.alert("Erro", "Preencha todos os campos.");
            return;
        }
        if (senha !== confirmarSenha) {
            Alert.alert("Erro", "As senhas não coincidem.");
            return;
        }

        setLoading(true);

        try {
            console.log("🚀 Tentando cadastro...");
            
            const payload = {
                name: name.trim(),
                username: name.toLowerCase().replace(/\s+/g, "_"),
                email: email.trim().toLowerCase(),
                password: senha,
            };

            console.log("📤 Enviando payload:", { ...payload, password: "***" });

            const response = await fetch('http://localhost:8087/api/auth/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            console.log("📨 Status da resposta:", response.status);

            if (response.ok) {
                const data = await response.json();
                console.log("✅ Cadastro bem-sucedido:", data);
                Alert.alert("Sucesso", "Conta criada com sucesso!");
                router.push("/login");
            } else {
                const errorText = await response.text();
                console.log("❌ Erro do servidor:", errorText);
                
                let errorMessage = "Erro ao criar conta";
                try {
                    const errorData = JSON.parse(errorText);
                    errorMessage = errorData.message || errorMessage;
                } catch (e) {
                    // Se não for JSON, usa o texto original
                }
                
                if (response.status === 400) {
                    errorMessage = "Dados inválidos: " + errorMessage;
                } else if (response.status === 409) {
                    errorMessage = "Email já cadastrado";
                } else if (response.status === 401) {
                    errorMessage = "Não autorizado - verifique configuração do servidor";
                } else if (response.status === 500) {
                    errorMessage = "Erro interno do servidor";
                }
                
                Alert.alert("Erro", errorMessage);
            }

        } catch (error: any) {
            console.log("💥 Erro de rede:", error.message);
            Alert.alert(
                "Erro de Conexão", 
                "Não foi possível conectar ao servidor.\n\n" +
                "Verifique:\n" +
                "• Spring Boot está rodando?\n" +
                "• CORS está configurado?\n" +
                "• Porta 8087 está correta?"
            );
        } finally {
            setLoading(false);
        }
    }

    // Remove o teste de conexão problemático ou substitui por um que funcione
    React.useEffect(() => {
        console.log("🔗 Cadastro carregado - Backend: localhost:8087");
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.title}>Crie sua conta</Text>
                <Text style={styles.subtitle}>Crie sua conta para continuar</Text>

                <Text style={styles.label}>Nome completo</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Digite seu nome completo"
                    placeholderTextColor="#808080"
                    value={name}
                    onChangeText={setName}
                    editable={!loading}
                />

                <Text style={styles.label}>Email</Text>
                <TextInput
                    style={styles.input}
                    placeholder="seu@email.com"
                    placeholderTextColor="#808080"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    editable={!loading}
                />

                <Text style={styles.label}>Senha</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Mínimo 6 caracteres"
                    placeholderTextColor="#808080"
                    secureTextEntry
                    value={senha}
                    onChangeText={setSenha}
                    editable={!loading}
                />

                <Text style={styles.label}>Confirmar senha</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Digite a senha novamente"
                    placeholderTextColor="#808080"
                    secureTextEntry
                    value={confirmarSenha}
                    onChangeText={setConfirmarSenha}
                    editable={!loading}
                />

                <TouchableOpacity 
                    style={[styles.button, loading && styles.buttonDisabled]} 
                    onPress={handleCadastro}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>
                        {loading ? "Cadastrando..." : "Criar conta"}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.linkContainer} 
                    onPress={() => !loading && router.push("/login")}
                    disabled={loading}
                >
                    <Text style={[styles.link, loading && styles.linkDisabled]}>
                        Já tem conta? Faça login
                    </Text>
                </TouchableOpacity>

                {/* Informação simplificada */}
                <View style={styles.debugInfo}>
                    <Text style={styles.debugText}>
                        Backend: localhost:8087
                    </Text>
                    <Text style={styles.debugText}>
                        Status: {loading ? "Processando..." : "Pronto para cadastro"}
                    </Text>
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
        paddingHorizontal: 20 
    },
    content: { 
        width: "100%", 
        alignItems: "flex-start" 
    },
    title: { 
        color: "#084DA6", 
        fontSize: 30, 
        marginBottom: 5, 
        fontWeight: "bold" 
    },
    subtitle: { 
        color: "#084DA6", 
        fontSize: 20, 
        marginBottom: 40, 
        fontWeight: "400" 
    },
    label: { 
        color: "#000", 
        fontSize: 16, 
        marginBottom: 8, 
        fontWeight: "500" 
    },
    input: { 
        width: "100%", 
        padding: 12, 
        borderRadius: 8, 
        fontSize: 14, 
        marginBottom: 25, 
        borderWidth: 1, 
        borderColor: "#808080",
        backgroundColor: "#f9f9f9"
    },
    button: { 
        backgroundColor: "#084DA6", 
        padding: 15, 
        borderRadius: 8, 
        width: "100%", 
        alignItems: "center", 
        marginTop: 15 
    },
    buttonDisabled: {
        backgroundColor: "#cccccc",
    },
    buttonText: { 
        color: "white", 
        fontWeight: "bold", 
        fontSize: 18 
    },
    link: { 
        color: "#084DA6", 
        fontWeight: "400", 
        textDecorationLine: "underline", 
        marginTop: 10, 
        fontSize: 16, 
        alignSelf: "center" 
    },
    linkDisabled: {
        color: "#cccccc",
    },
    linkContainer: { 
        width: "100%", 
        alignItems: "center", 
        marginTop: 10 
    },
    debugInfo: {
        width: "100%",
        alignItems: "center",
        marginTop: 20,
        padding: 10,
        backgroundColor: "#f0f0f0",
        borderRadius: 5,
    },
    debugText: {
        fontSize: 12,
        color: "#666",
    },
});