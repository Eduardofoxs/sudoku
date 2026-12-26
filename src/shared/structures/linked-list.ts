// Historia H3.1 · Lista doblemente enlazada.
//
// Cada nodo almacena un valor y referencias a su nodo anterior (`prev`) y siguiente (`next`).
// Guardar punteros a `head` (inicio) y `tail` (fin) permite insertar en ambos extremos en O(1),
// mientras que eliminar por posición o recorrer la lista completa toma O(n).

type ListNode<T> = {
  value: T;
  prev: ListNode<T> | null;
  next: ListNode<T> | null;
};

export class DoublyLinkedList<T> {
  #head: ListNode<T> | null = null;
  #tail: ListNode<T> | null = null;
  #size = 0;

  /** Agrega un elemento al final de la lista. O(1). */
  append(value: T): void {
    // El nuevo nodo apunta hacia atrás al último actual (`#tail`) y no tiene siguiente.
    const node: ListNode<T> = { value, prev: this.#tail, next: null };

    if (this.#tail === null) {
      // Caso borde: lista vacía; el nuevo nodo es tanto el primero como el último.
      this.#head = node;
      this.#tail = node;
    } else {
      // Conectamos el antiguo último nodo hacia adelante y actualizamos `tail`.
      this.#tail.next = node;
      this.#tail = node;
    }

    this.#size++;
  }

  /** Agrega un elemento al inicio de la lista. O(1). */
  prepend(value: T): void {
    // El nuevo nodo no tiene anterior y apunta hacia adelante al primero actual (`#head`).
    const node: ListNode<T> = { value, prev: null, next: this.#head };

    if (this.#head === null) {
      // Caso borde: lista vacía; el nuevo nodo es tanto el primero como el último.
      this.#head = node;
      this.#tail = node;
    } else {
      // Conectamos el antiguo primer nodo hacia atrás y actualizamos `head`.
      this.#head.prev = node;
      this.#head = node;
    }

    this.#size++;
  }

  /** Elimina y devuelve el elemento en `index`, o undefined si el índice es inválido. O(n). */
  removeAt(index: number): T | undefined {
    // Validamos que el índice sea un entero dentro del rango [0, size - 1].
    if (!Number.isInteger(index) || index < 0 || index >= this.#size) {
      return undefined;
    }

    // Avanzamos desde `head` hasta llegar al nodo en la posición solicitada.
    let current = this.#head;
    for (let i = 0; i < index && current !== null; i++) {
      current = current.next;
    }

    if (current === null) return undefined;

    // Reconectamos el vecino anterior con el siguiente, o movemos `head` si eliminamos el primero.
    if (current.prev !== null) {
      current.prev.next = current.next;
    } else {
      this.#head = current.next;
    }

    // Reconectamos el vecino siguiente con el anterior, o movemos `tail` si eliminamos el último.
    if (current.next !== null) {
      current.next.prev = current.prev;
    } else {
      this.#tail = current.prev;
    }

    // Soltamos las referencias del nodo eliminado y descontamos el tamaño.
    current.prev = null;
    current.next = null;
    this.#size--;

    return current.value;
  }

  /** Devuelve la cantidad de elementos en la lista. O(1). */
  get size(): number {
    return this.#size;
  }

  /** Recorre la lista de inicio (`head`) a fin (`tail`) siguiendo `next`. O(n). */
  toArray(): T[] {
    const result: T[] = [];
    let current = this.#head;

    while (current !== null) {
      result.push(current.value);
      current = current.next;
    }

    return result;
  }

  /** Recorre la lista de fin (`tail`) a inicio (`head`) siguiendo `prev`. O(n). */
  toReverseArray(): T[] {
    const result: T[] = [];
    let current = this.#tail;

    while (current !== null) {
      result.push(current.value);
      current = current.prev;
    }

    return result;
  }
}
