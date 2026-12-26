// Utilidad CSV propia (RFC 4180), sin librerías externas.
// Es técnica y reutilizable: no conoce ninguna funcionalidad del negocio.

const LINE_BREAK = '\r\n';

/** Envuelve el campo entre comillas si contiene comas, comillas o saltos de línea. */
function escapeField(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
}

/** Convierte encabezados y filas en texto CSV (una línea por fila, separadas por CRLF). */
export function serializeCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((fields) => fields.map(escapeField).join(','));
  return lines.join(LINE_BREAK) + LINE_BREAK;
}

/** Divide el texto en registros de campos, respetando comillas, comas y saltos de línea. */
function parseRecords(content: string): string[][] {
  // Si el archivo trae BOM UTF-8 al inicio, se descarta.
  const text = content.startsWith('\uFEFF') ? content.slice(1) : content;
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;

  const endRecord = (): void => {
    record.push(field);
    records.push(record);
    record = [];
    field = '';
  };

  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);

    if (inQuotes) {
      if (char !== '"') {
        field += char;
      } else if (text.charAt(i + 1) === '"') {
        field += '"'; // comilla escapada ("")
        i++;
      } else {
        inQuotes = false; // cierre del campo entrecomillado
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      record.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text.charAt(i + 1) === '\n') i++; // CRLF cuenta como un solo salto
      endRecord();
    } else {
      field += char;
    }
  }

  // Último registro si el texto no termina en salto de línea.
  if (field !== '' || record.length > 0) endRecord();
  return records;
}

/** Lee un CSV: la primera línea con datos son los encabezados; cada fila queda como objeto. */
export function parseCsv(content: string): { headers: string[]; rows: Record<string, string>[] } {
  // Una línea vacía produce un registro cuyos campos están todos vacíos: se ignora.
  const records = parseRecords(content).filter((record) => record.some((field) => field !== ''));
  const headerRecord = records[0];
  if (!headerRecord) return { headers: [], rows: [] };

  const headers = headerRecord.map((header) => header.trim());
  const rows = records.slice(1).map((record) => {
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = record[index] ?? '';
    });
    return row;
  });
  return { headers, rows };
}
