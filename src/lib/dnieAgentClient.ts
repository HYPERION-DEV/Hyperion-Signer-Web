import type { PdfVisualConfig, SignerDocument } from '@/types/signer';

const DEFAULT_AGENT_WS =
  process.env.NEXT_PUBLIC_LOCAL_AGENT_WS || 'ws://127.0.0.1:9000';

export function checkLocalAgentStatus(timeoutMs = 2500): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const ws = new WebSocket(DEFAULT_AGENT_WS);
      const timer = setTimeout(() => {
        ws.close();
        resolve(false);
      }, timeoutMs);

      ws.onopen = () => {
        clearTimeout(timer);
        ws.close();
        resolve(true);
      };

      ws.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
    } catch {
      resolve(false);
    }
  });
}

export function signDocumentsWithAgent(
  documents: SignerDocument[],
  visualConfig: PdfVisualConfig
): Promise<{ documentId: string; fileName: string; signedPdfBase64: string }[]> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(DEFAULT_AGENT_WS);
    const reqId = `SIGN-${Date.now()}`;

    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error('Tiempo de espera agotado esperando la firma en HyperionDnieAgent.'));
    }, 90000);

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          requestId: reqId,
          action: 'SIGN_BATCH',
          documents: documents.map((d) => ({
            documentId: d.id,
            fileName: d.fileName,
            pdfBase64: d.pdfBase64,
          })),
          visualConfig: {
            page: visualConfig.page,
            x: visualConfig.x,
            y: visualConfig.y,
            width: visualConfig.width,
            height: visualConfig.height,
            reason: visualConfig.reason,
            location: visualConfig.location,
            // Nuevo campo que leerá HyperionDnieAgent para dibujar el sello 96x96
            stampImageBase64: visualConfig.stampImageBase64,
            fontSize: visualConfig.fontSize ?? 6.5,
          },
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const res = JSON.parse(event.data);
        const respReqId = res.requestId ?? res.RequestId;
        const respAction = res.action ?? res.Action;

        if (respReqId && respReqId !== reqId) return;
        if (!respReqId && respAction === 'PING') return;

        clearTimeout(timeout);
        ws.close();

        const isSuccess = res.success ?? res.Success;
        if (!isSuccess) {
          const errMsg = res.errorMessage ?? res.ErrorMessage;
          const errCode = res.errorCode ?? res.ErrorCode;
          reject(new Error(errMsg || `Error del agente (${errCode || 'DESCONOCIDO'})`));
          return;
        }

        const results = (res.results ?? res.Results ?? []).map((r: Record<string, string>) => ({
          documentId: r.documentId ?? r.DocumentId,
          fileName: r.fileName ?? r.FileName,
          signedPdfBase64: r.signedPdfBase64 ?? r.SignedPdfBase64,
        }));

        resolve(results);
      } catch {
        clearTimeout(timeout);
        ws.close();
        reject(new Error('Respuesta inválida del agente local DNIe.'));
      }
    };

    ws.onerror = () => {
      clearTimeout(timeout);
      reject(
        new Error(
          'No se pudo conectar con HyperionDnieAgent (ws://127.0.0.1:9000). Verifica que el .exe esté en ejecución.'
        )
      );
    };
  });
}