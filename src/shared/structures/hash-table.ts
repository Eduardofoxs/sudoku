// Historia H3.4 · Tabla hash con manejo de colisiones por encadenamiento y rehash.
//
// Usa un arreglo interno de cubetas (`#buckets`), donde cada cubeta guarda una lista de
// entradas `{ key, value }` para resolver colisiones cuando dos claves caen en el mismo índice.
// Cuando el factor de carga (`#size / #buckets.length`) supera 0.75, la tabla duplica su
// capacidad y reubica todas las entradas (`#rehash`).
//
// Complejidad:
// - `set`, `get`, `has`, `delete`: O(1) en promedio (amortizado en `set` por el rehash)
//   y O(n) en el peor caso si todas las claves colisionaran en la misma cubeta.
// - `size`: O(1).

type HashEntry<V> = {
  key: string;
  value: V;
};

const DEFAULT_CAPACITY = 64;
const MAX_LOAD_FACTOR = 0.75;

export class HashTable<V> {
  #buckets: Array<Array<HashEntry<V>>>;
  #size = 0;

  constructor(initialCapacity: number = DEFAULT_CAPACITY) {
    // Si la capacidad indicada es un entero positivo la usamos; si no, usamos 64 por defecto.
    const capacity =
      Number.isInteger(initialCapacity) && initialCapacity > 0
        ? initialCapacity
        : DEFAULT_CAPACITY;

    // Creamos un arreglo de cubetas vacías independientes para el encadenamiento.
    this.#buckets = Array.from({ length: capacity }, () => []);
  }

  /**
   * Calcula el índice de cubeta para una clave usando un hash polinomial (multiplicador 31).
   * `>>> 0` fuerza un entero sin signo de 32 bits antes de aplicar el módulo con la capacidad.
   */
  #hash(key: string): number {
    let hash = 0;

    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }

    return hash % this.#buckets.length;
  }

  /**
   * Duplica el número de cubetas y reubica todas las entradas existentes.
   * Mantiene las cubetas cortas para conservar el tiempo promedio O(1). Costo de esta operación: O(n).
   */
  #rehash(): void {
    const oldBuckets = this.#buckets;
    const newCapacity = oldBuckets.length * 2;
    this.#buckets = Array.from({ length: newCapacity }, () => []);

    for (const bucket of oldBuckets) {
      for (const entry of bucket) {
        const index = this.#hash(entry.key);
        this.#buckets[index].push(entry);
      }
    }
  }

  /** Inserta o actualiza una clave. O(1) promedio amortizado, O(n) peor caso. */
  set(key: string, value: V): void {
    const index = this.#hash(key);
    const bucket = this.#buckets[index];

    // Recorremos la cubeta: si la clave ya existe, solo actualizamos su valor sin cambiar `#size`.
    for (const entry of bucket) {
      if (entry.key === key) {
        entry.value = value;
        return;
      }
    }

    // Si es una clave nueva, la agregamos a la cubeta (encadenamiento) e incrementamos `#size`.
    bucket.push({ key, value });
    this.#size++;

    // Al superar el factor de carga 0.75, duplicamos la tabla para evitar cadenas largas.
    if (this.#size / this.#buckets.length > MAX_LOAD_FACTOR) {
      this.#rehash();
    }
  }

  /** Devuelve el valor asociado a la clave, o undefined si no existe. O(1) promedio, O(n) peor caso. */
  get(key: string): V | undefined {
    const index = this.#hash(key);
    const bucket = this.#buckets[index];

    for (const entry of bucket) {
      if (entry.key === key) {
        return entry.value;
      }
    }

    return undefined;
  }

  /** Indica si la clave existe en la tabla (incluso si su valor es undefined o falsy). O(1) promedio, O(n) peor caso. */
  has(key: string): boolean {
    const index = this.#hash(key);
    const bucket = this.#buckets[index];

    for (const entry of bucket) {
      if (entry.key === key) {
        return true;
      }
    }

    return false;
  }

  /** Elimina la clave si existe y devuelve true; si no existe devuelve false. O(1) promedio, O(n) peor caso. */
  delete(key: string): boolean {
    const index = this.#hash(key);
    const bucket = this.#buckets[index];

    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i].key === key) {
        bucket.splice(i, 1);
        this.#size--;
        return true;
      }
    }

    return false;
  }

  /** Devuelve la cantidad de claves almacenadas en la tabla. O(1). */
  get size(): number {
    return this.#size;
  }
}
