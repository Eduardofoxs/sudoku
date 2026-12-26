// Pruebas pendientes de tus estructuras de datos (épica E3).
// Cuando implementes cada una, reemplaza `it.todo` por pruebas reales.
// Criterio de H8.1: al menos 20 pruebas unitarias en verde al final del semestre.
import { describe, expect, it } from 'vitest';
import { DoublyLinkedList } from '../../src/shared/structures/linked-list.ts';
import { Queue } from '../../src/shared/structures/queue.ts';
import { HashTable } from '../../src/shared/structures/hash-table.ts';

describe('DoublyLinkedList (H3.1)', () => {
  it('append y prepend agregan al final y al inicio', () => {
    const fromAppend = new DoublyLinkedList<string>();
    expect(fromAppend.size).toBe(0);

    fromAppend.append('b');
    expect(fromAppend.size).toBe(1);
    expect(fromAppend.toArray()).toEqual(['b']);
    expect(fromAppend.toReverseArray()).toEqual(['b']);

    fromAppend.append('c');
    fromAppend.prepend('a');
    fromAppend.append('d');
    fromAppend.prepend('0');

    expect(fromAppend.size).toBe(5);
    expect(fromAppend.toArray()).toEqual(['0', 'a', 'b', 'c', 'd']);
    expect(fromAppend.toReverseArray()).toEqual(['d', 'c', 'b', 'a', '0']);

    const fromPrepend = new DoublyLinkedList<number>();
    fromPrepend.prepend(20);
    fromPrepend.prepend(10);
    fromPrepend.append(30);

    expect(fromPrepend.size).toBe(3);
    expect(fromPrepend.toArray()).toEqual([10, 20, 30]);
    expect(fromPrepend.toReverseArray()).toEqual([30, 20, 10]);
  });

  it('removeAt elimina por posición y reconecta los vecinos', () => {
    // Caso borde: lista con un único elemento.
    const single = new DoublyLinkedList<number>();
    single.append(42);
    expect(single.removeAt(0)).toBe(42);
    expect(single.size).toBe(0);
    expect(single.toArray()).toEqual([]);
    expect(single.toReverseArray()).toEqual([]);
    expect(single.removeAt(0)).toBeUndefined();

    // Lista con varios elementos: índices inválidos, medio, primero y último.
    const list = new DoublyLinkedList<string>();
    list.append('a');
    list.append('b');
    list.append('c');
    list.append('d');
    list.append('e');

    expect(list.removeAt(-1)).toBeUndefined();
    expect(list.removeAt(5)).toBeUndefined();
    expect(list.removeAt(1.5)).toBeUndefined();
    expect(list.size).toBe(5);

    // Elimina un elemento del medio y verifica enlaces next y prev.
    expect(list.removeAt(2)).toBe('c');
    expect(list.size).toBe(4);
    expect(list.toArray()).toEqual(['a', 'b', 'd', 'e']);
    expect(list.toReverseArray()).toEqual(['e', 'd', 'b', 'a']);

    // Elimina el primero (head).
    expect(list.removeAt(0)).toBe('a');
    expect(list.size).toBe(3);
    expect(list.toArray()).toEqual(['b', 'd', 'e']);
    expect(list.toReverseArray()).toEqual(['e', 'd', 'b']);

    // Elimina el último (tail).
    expect(list.removeAt(2)).toBe('e');
    expect(list.size).toBe(2);
    expect(list.toArray()).toEqual(['b', 'd']);
    expect(list.toReverseArray()).toEqual(['d', 'b']);
  });

  it('toArray y toReverseArray recorren de inicio a fin y de fin a inicio', () => {
    const list = new DoublyLinkedList<number>();
    expect(list.toArray()).toEqual([]);
    expect(list.toReverseArray()).toEqual([]);

    list.append(2);
    list.append(3);
    list.prepend(1);

    expect(list.toArray()).toEqual([1, 2, 3]);
    expect(list.toReverseArray()).toEqual([3, 2, 1]);
    expect(list.size).toBe(3);
  });
});

describe('Queue (H3.3)', () => {
  it('dequeue devuelve en el mismo orden en que entraron (FIFO)', () => {
    const queue = new Queue<string>();

    // Cola recién creada: vacía, size 0, peek y dequeue devuelven undefined.
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.peek()).toBeUndefined();
    expect(queue.dequeue()).toBeUndefined();

    // Encolamos tres elementos y comprobamos que peek no elimina.
    queue.enqueue('primero');
    queue.enqueue('segundo');
    queue.enqueue('tercero');

    expect(queue.size).toBe(3);
    expect(queue.isEmpty()).toBe(false);
    expect(queue.peek()).toBe('primero');
    expect(queue.size).toBe(3);

    // Desencolamos en orden FIFO hasta vaciar por completo la cola.
    expect(queue.dequeue()).toBe('primero');
    expect(queue.size).toBe(2);
    expect(queue.peek()).toBe('segundo');

    expect(queue.dequeue()).toBe('segundo');
    expect(queue.dequeue()).toBe('tercero');
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.peek()).toBeUndefined();
    expect(queue.dequeue()).toBeUndefined();

    // Caso borde: volver a encolar después de vaciarla debe mantener `head` y `tail` consistentes.
    queue.enqueue('nuevo-1');
    queue.enqueue('nuevo-2');
    expect(queue.size).toBe(2);
    expect(queue.peek()).toBe('nuevo-1');
    expect(queue.dequeue()).toBe('nuevo-1');
    expect(queue.dequeue()).toBe('nuevo-2');
    expect(queue.size).toBe(0);

    // También verificamos que clear() reinicie la cola correctamente.
    queue.enqueue('temporal');
    queue.clear();
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.peek()).toBeUndefined();
    expect(queue.dequeue()).toBeUndefined();
  });

  it('dequeue es O(1) con 100.000 elementos', () => {
    const total = 100_000;
    const queue = new Queue<number>();
    const start = performance.now();

    // Insertamos 100.000 números en orden.
    for (let i = 0; i < total; i++) {
      queue.enqueue(i);
    }

    // Extraemos todos y comprobamos que cada valor salga en el orden exacto.
    // Evitamos llamar a `expect()` 100.000 veces dentro del bucle para medir el costo real de la cola.
    let firstMismatch = -1;
    for (let i = 0; i < total; i++) {
      if (queue.dequeue() !== i) {
        firstMismatch = i;
        break;
      }
    }

    const elapsedMs = performance.now() - start;

    expect(firstMismatch).toBe(-1);
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.dequeue()).toBeUndefined();
    // Con nodos enlazados (O(1) por operación) debe terminar muy por debajo de 500 ms.
    expect(elapsedMs).toBeLessThan(500);
  });
});

describe('HashTable (H3.4)', () => {
  it('set y get guardan y recuperan por clave', () => {
    const table = new HashTable<number | string | boolean | undefined>();

    // Tabla recién creada: vacía y sin claves registradas.
    expect(table.size).toBe(0);
    expect(table.has('inexistente')).toBe(false);
    expect(table.get('inexistente')).toBeUndefined();
    expect(table.delete('inexistente')).toBe(false);

    // Inserción básica y lectura por clave.
    table.set('uno', 1);
    table.set('dos', 2);
    expect(table.size).toBe(2);
    expect(table.has('uno')).toBe(true);
    expect(table.get('uno')).toBe(1);
    expect(table.get('dos')).toBe(2);

    // Actualizar una clave existente cambia el valor sin incrementar `size`.
    table.set('uno', 100);
    expect(table.size).toBe(2);
    expect(table.get('uno')).toBe(100);

    // Valores falsy (0, "", false) e incluso undefined deben distinguirse con `has()`.
    table.set('cero', 0);
    table.set('vacio', '');
    table.set('falso', false);
    table.set('indefinido', undefined);
    expect(table.size).toBe(6);
    expect(table.has('cero')).toBe(true);
    expect(table.get('cero')).toBe(0);
    expect(table.has('vacio')).toBe(true);
    expect(table.get('vacio')).toBe('');
    expect(table.has('falso')).toBe(true);
    expect(table.get('falso')).toBe(false);
    expect(table.has('indefinido')).toBe(true);
    expect(table.get('indefinido')).toBeUndefined();

    // Eliminación de clave existente y verificación de borrado repetido.
    expect(table.delete('dos')).toBe(true);
    expect(table.size).toBe(5);
    expect(table.has('dos')).toBe(false);
    expect(table.get('dos')).toBeUndefined();
    expect(table.delete('dos')).toBe(false);
    expect(table.size).toBe(5);
  });

  it('resuelve colisiones sin perder datos', () => {
    // Capacidad 4: 'a' (97), 'e' (101) e 'i' (105) tienen resto 1 mod 4 y caen en la misma cubeta
    // sin disparar rehash porque 3 / 4 = 0.75 no supera 0.75.
    const small = new HashTable<number>(4);
    small.set('a', 1);
    small.set('e', 2);
    small.set('i', 3);

    expect(small.size).toBe(3);
    expect(small.get('a')).toBe(1);
    expect(small.get('e')).toBe(2);
    expect(small.get('i')).toBe(3);

    // Actualizar y eliminar dentro de la misma cadena no afecta a las demás claves colisionadas.
    small.set('e', 20);
    expect(small.size).toBe(3);
    expect(small.get('e')).toBe(20);

    expect(small.delete('e')).toBe(true);
    expect(small.size).toBe(2);
    expect(small.has('e')).toBe(false);
    expect(small.get('a')).toBe(1);
    expect(small.get('i')).toBe(3);

    expect(small.delete('a')).toBe(true);
    expect(small.get('i')).toBe(3);
    expect(small.delete('i')).toBe(true);
    expect(small.size).toBe(0);

    // Con hash polinomial de base 31, 'Aa' y 'BB' producen exactamente el mismo valor hash (2112),
    // al igual que 'AaAa', 'AaBB', 'BBAa' y 'BBBB', colisionando incluso con capacidad por defecto.
    const colliding = new HashTable<string>();
    const pairs: Array<[string, string]> = [
      ['Aa', 'primero'],
      ['BB', 'segundo'],
      ['AaAa', 'tercero'],
      ['AaBB', 'cuarto'],
      ['BBAa', 'quinto'],
      ['BBBB', 'sexto'],
    ];

    for (const [key, value] of pairs) {
      colliding.set(key, value);
    }

    expect(colliding.size).toBe(pairs.length);
    for (const [key, value] of pairs) {
      expect(colliding.has(key)).toBe(true);
      expect(colliding.get(key)).toBe(value);
    }

    expect(colliding.delete('AaBB')).toBe(true);
    expect(colliding.has('AaBB')).toBe(false);
    expect(colliding.get('AaAa')).toBe('tercero');
    expect(colliding.get('BBAa')).toBe('quinto');
    expect(colliding.get('BBBB')).toBe('sexto');
    expect(colliding.size).toBe(pairs.length - 1);
  });

  it('crece (rehash) al superar el factor de carga', () => {
    // Empezamos con capacidad 4 para forzar varios rehash consecutivos (4 -> 8 -> 16 -> ... -> 512).
    const table = new HashTable<number>(4);
    const total = 200;

    for (let i = 0; i < total; i++) {
      table.set(`clave-${i}`, i * 10);
    }

    // Agregamos además claves con el mismo hash para comprobar que sobreviven al rehash.
    table.set('Aa', -1);
    table.set('BB', -2);

    expect(table.size).toBe(total + 2);
    expect(table.get('Aa')).toBe(-1);
    expect(table.get('BB')).toBe(-2);

    // Todas las claves previas deben seguir siendo accesibles tras reubicar las cubetas.
    for (let i = 0; i < total; i++) {
      expect(table.has(`clave-${i}`)).toBe(true);
      expect(table.get(`clave-${i}`)).toBe(i * 10);
    }

    // Actualizaciones y eliminaciones posteriores al rehash también funcionan correctamente.
    table.set('clave-50', 999);
    expect(table.get('clave-50')).toBe(999);
    expect(table.size).toBe(total + 2);

    expect(table.delete('clave-50')).toBe(true);
    expect(table.has('clave-50')).toBe(false);
    expect(table.size).toBe(total + 1);
  });

  it('busca en tiempo constante promedio con 10.000 claves', () => {
    const total = 10_000;
    const table = new HashTable<number>();

    // Insertamos 10.000 registros (dispara múltiples rehash desde la capacidad inicial de 64).
    for (let i = 0; i < total; i++) {
      table.set(`record-${i}`, i);
    }

    expect(table.size).toBe(total);

    // Medimos las 10.000 búsquedas evitando `expect()` dentro del bucle para no distorsionar el tiempo.
    const start = performance.now();
    let firstMismatch = -1;
    for (let i = 0; i < total; i++) {
      if (table.get(`record-${i}`) !== i) {
        firstMismatch = i;
        break;
      }
    }
    const elapsedMs = performance.now() - start;

    expect(firstMismatch).toBe(-1);
    expect(table.has('record-0')).toBe(true);
    expect(table.has('record-9999')).toBe(true);
    expect(table.has('record-10000')).toBe(false);
    // Con búsqueda O(1) promedio, 10.000 consultas terminan muy por debajo de 500 ms.
    expect(elapsedMs).toBeLessThan(500);

    // Verificamos también eliminación masiva de la mitad de las claves.
    for (let i = 0; i < total; i += 2) {
      expect(table.delete(`record-${i}`)).toBe(true);
    }
    expect(table.size).toBe(total / 2);
    expect(table.has('record-0')).toBe(false);
    expect(table.get('record-1')).toBe(1);
    expect(table.get('record-9999')).toBe(9999);
  });
});
