// Pruebas pendientes de tus estructuras de datos (épica E3).
// Cuando implementes cada una, reemplaza `it.todo` por pruebas reales.
// Criterio de H8.1: al menos 20 pruebas unitarias en verde al final del semestre.
import { describe, expect, it } from 'vitest';
import { DoublyLinkedList } from '../../src/shared/structures/linked-list.ts';
import { Queue } from '../../src/shared/structures/queue.ts';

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
  it.todo('set y get guardan y recuperan por clave');
  it.todo('resuelve colisiones sin perder datos');
  it.todo('crece (rehash) al superar el factor de carga');
  it.todo('busca en tiempo constante promedio con 10.000 claves');
});
