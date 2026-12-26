// Historia H3.3 · Cola (FIFO: el primero en entrar es el primero en salir).
//
// Está implementada con nodos enlazados y dos punteros: `head` (frente, donde se extrae)
// y `tail` (final, donde se inserta). Al no usar un arreglo con `shift()`, tanto `enqueue`
// como `dequeue`, `peek`, `size`, `isEmpty` y `clear` se ejecutan en tiempo constante O(1).

type QueueNode<T> = {
  value: T;
  next: QueueNode<T> | null;
};

export class Queue<T> {
  #head: QueueNode<T> | null = null;
  #tail: QueueNode<T> | null = null;
  #size = 0;

  /** Agrega un elemento al final de la cola. O(1). */
  enqueue(value: T): void {
    // Creamos un nodo nuevo que será el último de la cola, por eso su `next` es null.
    const node: QueueNode<T> = { value, next: null };

    if (this.#tail === null) {
      // Caso borde: la cola estaba vacía; el nuevo nodo es el frente y el final a la vez.
      this.#head = node;
      this.#tail = node;
    } else {
      // Enlazamos el antiguo último nodo con el nuevo y movemos `tail` al final.
      this.#tail.next = node;
      this.#tail = node;
    }

    this.#size++;
  }

  /** Quita y devuelve el elemento del frente, o undefined si está vacía. O(1). */
  dequeue(): T | undefined {
    // Caso borde: si la cola está vacía, no hay nada que extraer.
    if (this.#head === null) return undefined;

    // Guardamos el valor del frente y avanzamos `head` al siguiente nodo.
    const { value, next } = this.#head;
    this.#head = next;

    // Si acabamos de quitar el último elemento, `head` queda en null y también debemos limpiar `tail`.
    if (this.#head === null) {
      this.#tail = null;
    }

    this.#size--;
    return value;
  }

  /** Mira el elemento del frente sin quitarlo, o undefined si está vacía. O(1). */
  peek(): T | undefined {
    return this.#head?.value;
  }

  /** Devuelve la cantidad de elementos en la cola. O(1). */
  get size(): number {
    return this.#size;
  }

  /** Indica si la cola no tiene elementos. O(1). */
  isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Vacía la cola soltando las referencias al inicio y al final. O(1). */
  clear(): void {
    this.#head = null;
    this.#tail = null;
    this.#size = 0;
  }
}
