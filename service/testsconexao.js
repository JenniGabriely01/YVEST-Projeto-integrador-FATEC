import React, { useEffect } from 'react';
import { View, Text, Button, Alert } from 'react-native';
import api from './services/api';

export default function TesteConexao() {
    const testarConexao = async () => {
        try {
            console.log("🔍 Testando conexão...");
            const response = await api.get('/test');
            Alert.alert("✅ Sucesso!", response.data);
            console.log("Resposta:", response.data);
        } catch (error) {
            Alert.alert("❌ Erro", error.message);
            console.log("Erro completo:", error);
        }
    };

    useEffect(() => {
        testarConexao();
    }, []);

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text>Testando conexão com API...</Text>
            <Button title="Testar Novamente" onPress={testarConexao} />
        </View>
    );
}