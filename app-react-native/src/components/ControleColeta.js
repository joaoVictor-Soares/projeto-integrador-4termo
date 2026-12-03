
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  verificarEquipamentos,
  iniciarColeta,
  pararColeta,
  acionarCilindro,
  mensagemDeErro,
} from '../services/controleService';

function Item({ nome, ok }) {
  return (
    <View style={styles.itemContainer}>
      <View style={[styles.indicador, ok ? styles.indicadorOk : styles.indicadorFalha]} />
      <Text style={[styles.item, ok ? styles.ok : styles.falha]}>
        {ok ? '✔' : '✖'} {nome}
      </Text>
    </View>
  );
}

export default function ControleColeta({ perfil, coletaAtiva, onMudou }) {
  const [verificacao, setVerificacao] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const isAdmin = String(perfil || '').toUpperCase() === 'ADMIN';
  const podeIniciar = verificacao?.tudoOk === true && !coletaAtiva;

  async function executar(acao, titulo) {
    try {
      setOcupado(true);
      const resultado = await acao();
      if (onMudou) onMudou();
      return resultado;
    } catch (erro) {
      Alert.alert(titulo, mensagemDeErro(erro));
      return null;
    } finally {
      setOcupado(false);
    }
  }

  async function handleVerificar() {
    const resultado = await executar(verificarEquipamentos, 'Verificação');
    if (resultado) setVerificacao(resultado);
  }

  async function handleIniciar() {
    await executar(iniciarColeta, 'Iniciar coleta');
    setVerificacao(null);
  }

  async function handleParar() {
    await executar(pararColeta, 'Parar coleta');
  }

  function handleAcionarCilindro() {
    Alert.alert(
      'Acionar cilindro',
      'Confirma o acionamento manual do cilindro, fora do processo automático?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Acionar',
          style: 'destructive',
          onPress: () => executar(acionarCilindro, 'Acionar cilindro'),
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>⚙</Text>
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.titulo}>CONTROLE DA COLETA</Text>
          <Text style={styles.subtitulo}>
            Gerenciamento dos comandos operacionais
          </Text>
        </View>

        <View style={[styles.statusBadge, coletaAtiva ? styles.statusAtivo : styles.statusInativo]}>
          <View style={[styles.statusDot, coletaAtiva ? styles.dotAtivo : styles.dotInativo]} />
          <Text style={[styles.statusTexto, coletaAtiva ? styles.textoAtivo : styles.textoInativo]}>
            {coletaAtiva ? 'ATIVA' : 'INATIVA'}
          </Text>
        </View>
      </View>

      {verificacao && (
        <View style={styles.verificacao}>
          <Text style={styles.verificacaoTitulo}>STATUS DOS EQUIPAMENTOS</Text>

          <View style={styles.itensVerificacao}>
            <Item nome="Câmera" ok={verificacao.camera?.ok} />
            <Item nome="ESP" ok={verificacao.esp?.ok} />
            <Item nome="IA" ok={verificacao.ia?.ok} />
          </View>
        </View>
      )}

      {ocupado && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#39E58C" size="small" />
          <Text style={styles.loadingTexto}>Executando operação...</Text>
        </View>
      )}

      <View style={styles.gradeBotoes}>
        <Botao
          texto="VERIFICAR"
          descricao="Checar equipamentos"
          simbolo="⌕"
          variante="verificar"
          onPress={handleVerificar}
          disabled={ocupado}
        />

        <Botao
          texto="INICIAR"
          descricao="Iniciar coleta"
          simbolo="▶"
          variante="iniciar"
          onPress={handleIniciar}
          disabled={ocupado || !podeIniciar}
        />

        <Botao
          texto="PARAR"
          descricao="Interromper coleta"
          simbolo="■"
          variante="parar"
          onPress={handleParar}
          disabled={ocupado || !coletaAtiva}
        />

        {isAdmin && (
          <Botao
            texto="ACIONAR CILINDRO"
            descricao="Acionamento manual"
            simbolo="↕"
            variante="cilindro"
            onPress={handleAcionarCilindro}
            disabled={ocupado}
          />
        )}
      </View>
    </View>
  );
}

function Botao({ texto, descricao, simbolo, variante, onPress, disabled }) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[
        styles.botao,
        styles[`botao_${variante}`],
        disabled && styles.botaoDesativado,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <View style={[styles.botaoIcone, styles[`icone_${variante}`]]}>
        <Text style={[styles.simbolo, styles[`simbolo_${variante}`]]}>
          {simbolo}
        </Text>
      </View>

      <View style={styles.botaoTextos}>
        <Text style={[styles.botaoTexto, styles[`texto_${variante}`]]}>
          {texto}
        </Text>
        <Text style={styles.botaoDescricao}>{descricao}</Text>
      </View>

      <Text style={styles.seta}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#0B1510',
    borderWidth: 1,
    borderColor: '#205C3D',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },

  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#153B29',
    borderWidth: 1,
    borderColor: '#286B48',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  headerIconText: {
    color: '#45E795',
    fontSize: 23,
    fontWeight: 'bold',
  },

  headerInfo: {
    flex: 1,
  },

  titulo: {
    color: '#64EBA5',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },

  subtitulo: {
    color: '#81968A',
    fontSize: 10,
    marginTop: 4,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },

  statusAtivo: {
    backgroundColor: '#123D29',
    borderColor: '#2B9E64',
  },

  statusInativo: {
    backgroundColor: '#202923',
    borderColor: '#45534A',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },

  dotAtivo: {
    backgroundColor: '#42E995',
  },

  dotInativo: {
    backgroundColor: '#87948B',
  },

  statusTexto: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  textoAtivo: {
    color: '#55EBA0',
  },

  textoInativo: {
    color: '#A1ACA4',
  },

  verificacao: {
    backgroundColor: '#101F17',
    borderWidth: 1,
    borderColor: '#244A34',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  verificacaoTitulo: {
    color: '#91B5A0',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
    marginBottom: 10,
  },

  itensVerificacao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },

  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  indicador: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },

  indicadorOk: {
    backgroundColor: '#39E58C',
  },

  indicadorFalha: {
    backgroundColor: '#FF5368',
  },

  item: {
    fontSize: 11,
    fontWeight: '600',
  },

  ok: {
    color: '#42E995',
  },

  falha: {
    color: '#FF6678',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 8,
  },

  loadingTexto: {
    color: '#A4B7AA',
    fontSize: 11,
  },

  gradeBotoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  botao: {
    width: '48%',
    minHeight: 76,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },

  botao_verificar: {
    backgroundColor: '#122C20',
    borderColor: '#28764D',
  },

  botao_iniciar: {
    backgroundColor: '#103D29',
    borderColor: '#36B978',
  },

  botao_parar: {
    backgroundColor: '#351C20',
    borderColor: '#91414B',
  },

  botao_cilindro: {
    backgroundColor: '#29251A',
    borderColor: '#88713A',
  },

  botaoDesativado: {
    opacity: 0.38,
  },

  botaoIcone: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },

  icone_verificar: {
    backgroundColor: '#1D4932',
  },

  icone_iniciar: {
    backgroundColor: '#1C6641',
  },

  icone_parar: {
    backgroundColor: '#642D35',
  },

  icone_cilindro: {
    backgroundColor: '#574925',
  },

  simbolo: {
    fontSize: 19,
    fontWeight: 'bold',
  },

  simbolo_verificar: {
    color: '#70DFA5',
  },

  simbolo_iniciar: {
    color: '#6CF0A9',
  },

  simbolo_parar: {
    color: '#FF8290',
  },

  simbolo_cilindro: {
    color: '#E9CB75',
  },

  botaoTextos: {
    flex: 1,
  },

  botaoTexto: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },

  texto_verificar: {
    color: '#83E6B0',
  },

  texto_iniciar: {
    color: '#70F0AB',
  },

  texto_parar: {
    color: '#FF8B98',
  },

  texto_cilindro: {
    color: '#EBD38C',
  },

  botaoDescricao: {
    color: '#A0B1A6',
    fontSize: 9,
    marginTop: 4,
  },

  seta: {
    color: '#789184',
    fontSize: 20,
    marginLeft: 3,
  },
});
