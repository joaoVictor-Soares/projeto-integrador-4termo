
import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import {
  listarEsteiras,
  buscarHistoricoProducao,
} from '../../services/monitoramentoService';

type Esteira = {
  id: number;
  nomeIdentificador?: string;
};

type RegistroProducao = {
  id: number;
  esteiraId?: number;
  dataHoraInicio?: string;
  totalProcessadas?: number;
  totalAprovadas?: number;
  totalRecusadas?: number;
  taxaRecusa?: number;
};

function extrairLista(resposta: any): any[] {
  if (Array.isArray(resposta)) {
    return resposta;
  }

  if (Array.isArray(resposta?.content)) {
    return resposta.content;
  }

  if (Array.isArray(resposta?.data)) {
    return resposta.data;
  }

  return [];
}

function formatarData(data?: string) {
  if (!data) {
    return 'Não informada';
  }

  const convertida = new Date(data);

  if (Number.isNaN(convertida.getTime())) {
    return String(data);
  }

  return convertida.toLocaleString('pt-BR');
}

function exibirValor(valor?: number, unidade = '') {
  if (valor === null || valor === undefined) {
    return 'Não informado';
  }

  return `${valor}${unidade}`;
}

function Cartao({
  registro,
  indice,
}: {
  registro: RegistroProducao;
  indice: number;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        REGISTRO #{indice + 1}
      </Text>

      <Text style={styles.label}>Início da produção</Text>
      <Text style={styles.value}>
        {formatarData(registro.dataHoraInicio)}
      </Text>

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.metric}>
          <Text style={styles.metricValue}>
            {exibirValor(registro.totalProcessadas)}
          </Text>
          <Text style={styles.metricLabel}>PROCESSADAS</Text>
        </View>

        <View style={styles.metric}>
          <Text style={[styles.metricValue, styles.green]}>
            {exibirValor(registro.totalAprovadas)}
          </Text>
          <Text style={styles.metricLabel}>APROVADAS</Text>
        </View>

        <View style={styles.metric}>
          <Text style={[styles.metricValue, styles.red]}>
            {exibirValor(registro.totalRecusadas)}
          </Text>
          <Text style={styles.metricLabel}>RECUSADAS</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.label}>Taxa de recusa</Text>
      <Text style={styles.rate}>
        {exibirValor(registro.taxaRecusa, '%')}
      </Text>
    </View>
  );
}

export default function HistoricoProducaoScreen() {
  const [esteira, setEsteira] = useState<Esteira | null>(null);
  const [historico, setHistorico] = useState<RegistroProducao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const montadoRef = useRef(false);
  const carregandoRef = useRef(false);

  const carregarHistorico = useCallback(async (manual = false) => {
    if (carregandoRef.current) {
      return;
    }

    carregandoRef.current = true;

    if (manual && montadoRef.current) {
      setAtualizando(true);
    }

    try {
      const respostaEsteiras = await listarEsteiras();
      const listaEsteiras = extrairLista(respostaEsteiras);
      const esteiraAtual = listaEsteiras[0] || null;

      if (montadoRef.current) {
        setEsteira(esteiraAtual);
      }

      if (!esteiraAtual?.id) {
        if (montadoRef.current) {
          setHistorico([]);
          setErro('Nenhuma esteira cadastrada no sistema.');
        }
        return;
      }

      const respostaHistorico = await buscarHistoricoProducao(
        esteiraAtual.id
      );

      if (montadoRef.current) {
        setHistorico(extrairLista(respostaHistorico));
        setErro('');
      }
    } catch (error: any) {
      console.error('Erro ao consultar histórico:', error);

      if (montadoRef.current) {
        setErro(
          error.response?.data?.message ||
          'Não foi possível consultar o histórico de produção.'
        );
      }
    } finally {
      carregandoRef.current = false;

      if (montadoRef.current) {
        setCarregando(false);
        setAtualizando(false);
      }
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;

    const iniciar = async () => {
      await carregarHistorico();
    };

    iniciar();

    return () => {
      montadoRef.current = false;
    };
  }, [carregarHistorico]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={atualizando}
          onRefresh={() => carregarHistorico(true)}
          tintColor="#00ff88"
          colors={['#00ff88']}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>HISTÓRICO DE PRODUÇÃO</Text>

        <Text style={styles.subtitle}>
          REGISTROS E INDICADORES INDUSTRIAIS
        </Text>
      </View>

      <View style={styles.esteiraBox}>
        <Text style={styles.label}>ESTEIRA MONITORADA</Text>

        <Text style={styles.esteiraNome}>
          {esteira?.nomeIdentificador || 'Não identificada'}
        </Text>

        <Text style={styles.label}>
          Identificação: {esteira?.id ?? 'Não disponível'}
        </Text>
      </View>

      {carregando ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#00ff88" />
          <Text style={styles.loadingText}>
            CONSULTANDO HISTÓRICO...
          </Text>
        </View>
      ) : erro ? (
        <View style={styles.warning}>
          <Text style={styles.warningText}>{erro}</Text>
        </View>
      ) : historico.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            NENHUM REGISTRO ENCONTRADO
          </Text>

          <Text style={styles.emptyText}>
            Ainda não existem registros de produção para esta esteira.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>
              TOTAL DE REGISTROS
            </Text>

            <Text style={styles.summaryValue}>
              {historico.length}
            </Text>
          </View>

          {historico.map((registro, indice) => (
            <Cartao
              key={registro.id ?? indice}
              registro={registro}
              indice={indice}
            />
          ))}
        </>
      )}

      <Text style={styles.footer}>
        PUXE A TELA PARA BAIXO PARA ATUALIZAR
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050807',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    marginTop: 35,
    marginBottom: 22,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#00ff88',
  },
  title: {
    color: '#00ff88',
    fontSize: 22,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  subtitle: {
    color: '#65b98c',
    fontSize: 10,
    marginTop: 8,
    fontFamily: 'monospace',
  },
  esteiraBox: {
    backgroundColor: '#0b1510',
    borderWidth: 1,
    borderColor: '#17663e',
    borderRadius: 6,
    padding: 16,
    marginBottom: 18,
  },
  esteiraNome: {
    color: '#00ff88',
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  label: {
    color: '#78a88a',
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: 5,
  },
  card: {
    backgroundColor: '#0b1510',
    borderWidth: 1,
    borderColor: '#17663e',
    borderRadius: 6,
    padding: 16,
    marginBottom: 15,
  },
  cardTitle: {
    color: '#00ff88',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginBottom: 15,
  },
  value: {
    color: '#e0eee5',
    fontSize: 14,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#26382c',
    marginVertical: 13,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metric: {
    flex: 1,
    alignItems: 'center',
  },
  metricValue: {
    color: '#e0eee5',
    fontSize: 18,
    fontWeight: 'bold',
  },
  metricLabel: {
    color: '#78a88a',
    fontSize: 9,
    marginTop: 6,
    textAlign: 'center',
  },
  green: {
    color: '#00ff88',
  },
  red: {
    color: '#ff5570',
  },
  rate: {
    color: '#00ff88',
    fontSize: 20,
    fontWeight: 'bold',
  },
  summary: {
    backgroundColor: '#0b1510',
    borderWidth: 1,
    borderColor: '#17663e',
    borderRadius: 6,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    color: '#78a88a',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  summaryValue: {
    color: '#00ff88',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 5,
  },
  loading: {
    alignItems: 'center',
    padding: 35,
  },
  loadingText: {
    color: '#00ff88',
    fontSize: 11,
    marginTop: 15,
    fontFamily: 'monospace',
  },
  warning: {
    backgroundColor: '#291d08',
    borderWidth: 1,
    borderColor: '#a87922',
    padding: 15,
    borderRadius: 6,
  },
  warningText: {
    color: '#ffd477',
    fontSize: 12,
  },
  empty: {
    backgroundColor: '#0b1510',
    borderWidth: 1,
    borderColor: '#17663e',
    padding: 20,
    borderRadius: 6,
  },
  emptyTitle: {
    color: '#00ff88',
    fontWeight: 'bold',
    fontSize: 13,
    marginBottom: 10,
  },
  emptyText: {
    color: '#a8c2b0',
    fontSize: 12,
  },
  footer: {
    color: '#47765a',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 20,
    fontFamily: 'monospace',
  },
});
