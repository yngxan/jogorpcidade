// Servidor WebSocket RFC 6455 nativo em Node 22 puro (zero dependências externas)
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 KB por mensagem

function codificarFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf || '');
  const len = payload.length;
  let header;

  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, payload]);
}

class ConexaoWS extends EventEmitter {
  constructor(socket) {
    super();
    this.socket = socket;
    this.aberta = true;
    this._fechouEmitido = false;
    this.viva = true;
    this._buffer = Buffer.alloc(0);
    this._fragOpcode = null;
    this._fragChunks = [];
    this._fragLen = 0;

    socket.setNoDelay(true);

    socket.on('data', (chunk) => {
      this._buffer = this._buffer.length ? Buffer.concat([this._buffer, chunk]) : chunk;
      this._processarBuffer();
    });

    const emitirFechamento = () => {
      this.aberta = false;
      if (this._fechouEmitido) return;
      this._fechouEmitido = true;
      this.emit('close');
    };

    socket.on('end', emitirFechamento);
    socket.on('close', emitirFechamento);
    socket.on('error', emitirFechamento);
  }

  send(dados) {
    if (!this.aberta || this.socket.destroyed) return false;
    const texto = typeof dados === 'string' ? dados : JSON.stringify(dados);
    try {
      this.socket.write(codificarFrame(0x1, Buffer.from(texto, 'utf8')));
      return true;
    } catch (_) {
      return false;
    }
  }

  ping() {
    if (!this.aberta || this.socket.destroyed) return false;
    try {
      this.socket.write(codificarFrame(0x9, Buffer.alloc(0)));
      return true;
    } catch (_) {
      return false;
    }
  }

  pong(payload = Buffer.alloc(0)) {
    if (!this.aberta || this.socket.destroyed) return false;
    try {
      this.socket.write(codificarFrame(0xA, payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  close(codigo = 1000, razao = '') {
    if (!this.aberta) return;
    this.aberta = false;
    try {
      const rBuf = Buffer.from(String(razao || '').slice(0, 120), 'utf8');
      const body = Buffer.allocUnsafe(2 + rBuf.length);
      body.writeUInt16BE(codigo, 0);
      rBuf.copy(body, 2);
      this.socket.end(codificarFrame(0x8, body));
    } catch (_) {
      this.socket.destroy();
    }
  }

  terminate() {
    this.aberta = false;
    try {
      this.socket.destroy();
    } catch (_) {}
  }

  _processarBuffer() {
    while (this.aberta && this._buffer.length >= 2) {
      const b0 = this._buffer[0];
      const b1 = this._buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this._buffer.length < 4) return;
        payloadLen = this._buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this._buffer.length < 10) return;
        const bigLen = this._buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_PAYLOAD_BYTES)) {
          this.close(1009, 'Payload muito grande');
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > MAX_PAYLOAD_BYTES) {
        this.close(1009, 'Payload muito grande');
        return;
      }

      const maskLen = masked ? 4 : 0;
      const totalLen = offset + maskLen + payloadLen;
      if (this._buffer.length < totalLen) return;

      if (!masked) {
        this.close(1002, 'Frame do cliente sem mascara');
        return;
      }

      const maskKey = this._buffer.subarray(offset, offset + 4);
      const rawPayload = this._buffer.subarray(offset + 4, totalLen);
      this._buffer = this._buffer.subarray(totalLen);

      const payload = Buffer.allocUnsafe(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        payload[i] = rawPayload[i] ^ maskKey[i & 3];
      }

      this.viva = true;

      if (opcode === 0x8) {
        this.close(1000, 'Bye');
        return;
      }
      if (opcode === 0x9) {
        this.pong(payload);
        continue;
      }
      if (opcode === 0xA) {
        this.emit('pong');
        continue;
      }

      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          if (opcode === 0x1) {
            this.emit('message', payload.toString('utf8'));
          } else {
            this.emit('message', payload);
          }
        } else {
          this._fragOpcode = opcode;
          this._fragChunks = [payload];
          this._fragLen = payload.length;
        }
      } else if (opcode === 0x0) {
        if (this._fragOpcode === null) {
          this.close(1002, 'Continuacao inesperada');
          return;
        }
        this._fragLen += payload.length;
        if (this._fragLen > MAX_PAYLOAD_BYTES) {
          this.close(1009, 'Mensagem fragmentada excedeu limite');
          return;
        }
        this._fragChunks.push(payload);
        if (fin) {
          const completo = Buffer.concat(this._fragChunks);
          const op = this._fragOpcode;
          this._fragOpcode = null;
          this._fragChunks = [];
          this._fragLen = 0;
          if (op === 0x1) {
            this.emit('message', completo.toString('utf8'));
          } else {
            this.emit('message', completo);
          }
        }
      } else {
        this.close(1003, 'Opcode nao suportado');
        return;
      }
    }
  }
}

export function criarServidorWS(httpServer, opcoes = {}) {
  const rotaWS = opcoes.path || '/ws';
  const heartbeatMs = opcoes.heartbeatMs ?? 25000;
  const clientes = new Set();
  const emitter = new EventEmitter();

  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname !== rotaWS) {
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const upgradeHdr = String(req.headers.upgrade || '').toLowerCase();
    const key = req.headers['sec-websocket-key'];
    if (upgradeHdr !== 'websocket' || !key) {
      socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash('sha1')
      .update(String(key).trim() + WS_GUID)
      .digest('base64');

    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n',
    ];
    socket.write(headers.join('\r\n'));

    const cliente = new ConexaoWS(socket);
    clientes.add(cliente);

    cliente.on('close', () => {
      clientes.delete(cliente);
    });

    if (head && head.length > 0) {
      socket.unshift(head);
    }

    emitter.emit('connection', cliente, req);
  });

  const timer = setInterval(() => {
    for (const c of clientes) {
      if (!c.viva) {
        clientes.delete(c);
        c.terminate();
        continue;
      }
      c.viva = false;
      c.ping();
    }
  }, heartbeatMs);
  timer.unref?.();

  function broadcast(dados, filtro = null) {
    const texto = typeof dados === 'string' ? dados : JSON.stringify(dados);
    for (const c of clientes) {
      if (!c.aberta) continue;
      if (filtro && !filtro(c)) continue;
      c.send(texto);
    }
  }

  function fecharTudo() {
    clearInterval(timer);
    for (const c of clientes) {
      c.close(1001, 'Servidor reiniciando');
    }
    clientes.clear();
  }

  return {
    clientes,
    on: (ev, cb) => emitter.on(ev, cb),
    broadcast,
    fecharTudo,
  };
}
