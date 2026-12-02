// Transporte Web Bluetooth para módulo serial BLE (FFE0 / FFE1).
// Fatia o envio em pedaços de 20 bytes e remonta o que chega até o "\n".

import { CONFIG } from './config.js';

export class TransporteBLE {
  constructor() {
    this.dispositivo = null;
    this.carac = null;
    this.buffer = '';
    this.aoReceberLinha = () => {};
    this.aoDesconectar = () => {};
    this.decoder = new TextDecoder();
    this.encoder = new TextEncoder();
    this.filaEscrita = Promise.resolve();
    this._aoMudar = (ev) => this._receber(ev.target.value);
  }

  static disponivel() {
    return typeof navigator !== 'undefined' && !!navigator.bluetooth;
  }

  get conectado() {
    return !!(this.dispositivo && this.dispositivo.gatt.connected && this.carac);
  }

  get nome() {
    return this.dispositivo?.name || 'módulo BLE';
  }

  // Abre a lista de dispositivos (exige toque do usuário).
  async conectar() {
    this.dispositivo = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [CONFIG.BLE_SERVICO],
    });
    this.dispositivo.addEventListener('gattserverdisconnected', () => {
      this.carac = null;
      this.aoDesconectar();
    });
    await this._abrir();
  }

  // Reconecta ao mesmo dispositivo, sem abrir a lista.
  // Desiste depois de 12 s, para que uma tentativa pendurada não bloqueie as próximas.
  async reconectar() {
    if (!this.dispositivo) throw new Error('Nenhum dispositivo escolhido.');
    let timer;
    const limite = new Promise((_, rejeitar) => {
      timer = setTimeout(() => rejeitar(new Error('Tempo esgotado ao reconectar.')), 12000);
    });
    try {
      await Promise.race([this._abrir(), limite]);
    } catch (e) {
      this.carac = null;
      try { this.dispositivo.gatt.disconnect(); } catch (_) { /* ignora */ }
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  async _abrir() {
    if (this.carac) this.carac.removeEventListener('characteristicvaluechanged', this._aoMudar);
    this.carac = null;
    const servidor = await this.dispositivo.gatt.connect();
    const servico = await servidor.getPrimaryService(CONFIG.BLE_SERVICO);
    const carac = await servico.getCharacteristic(CONFIG.BLE_CARACTERISTICA);
    this.buffer = '';
    this.decoder = new TextDecoder();
    carac.removeEventListener('characteristicvaluechanged', this._aoMudar); // evita listener duplicado
    carac.addEventListener('characteristicvaluechanged', this._aoMudar);
    await carac.startNotifications();
    this.carac = carac;
  }

  _receber(dataView) {
    this.buffer += this.decoder.decode(dataView, { stream: true });
    let pos;
    while ((pos = this.buffer.indexOf('\n')) >= 0) {
      const linha = this.buffer.slice(0, pos).replace(/\r$/, '');
      this.buffer = this.buffer.slice(pos + 1);
      if (linha.trim()) this.aoReceberLinha(linha);
    }
    if (this.buffer.length > 512) this.buffer = ''; // lixo sem \n: descarta
  }

  // Envia uma linha (já com \n), em pedaços de 20 bytes, um após o outro.
  enviar(linha) {
    const bytes = this.encoder.encode(linha);
    const tarefa = this.filaEscrita.then(async () => {
      if (!this.conectado) throw new Error('Desconectado.');
      const comResposta = this.carac.properties.write;
      for (let i = 0; i < bytes.length; i += CONFIG.BLE_TAM_PEDACO) {
        const pedaco = bytes.slice(i, i + CONFIG.BLE_TAM_PEDACO);
        if (comResposta) await this.carac.writeValueWithResponse(pedaco);
        else await this.carac.writeValueWithoutResponse(pedaco);
      }
    });
    // Uma escrita que falha (ex.: Arduino desligado) não pode travar as seguintes.
    this.filaEscrita = tarefa.catch(() => {});
    return tarefa;
  }

  desconectar() {
    if (this.dispositivo?.gatt.connected) this.dispositivo.gatt.disconnect();
  }
}
