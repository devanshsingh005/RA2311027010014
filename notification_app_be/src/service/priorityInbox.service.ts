import { log } from "logging_middleware";
import { Notification, PrioritisedNotification } from "../domain/types";

class MinHeap {
  private heap: PrioritisedNotification[] = [];

  push(item: PrioritisedNotification): void {
    this.heap.push(item);
    this.siftUp(this.heap.length - 1);
  }

  pop(): PrioritisedNotification | undefined {
    if (this.heap.length === 0) {
      return undefined;
    }

    if (this.heap.length === 1) {
      return this.heap.pop();
    }

    const top = this.heap[0];
    const last = this.heap.pop() as PrioritisedNotification;
    this.heap[0] = last;
    this.siftDown(0);
    return top;
  }

  peek(): PrioritisedNotification | undefined {
    return this.heap[0];
  }

  size(): number {
    return this.heap.length;
  }

  private siftUp(index: number): void {
    let current = index;

    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      if (this.heap[parent].priorityScore <= this.heap[current].priorityScore) {
        break;
      }
      [this.heap[parent], this.heap[current]] = [this.heap[current], this.heap[parent]];
      current = parent;
    }
  }

  private siftDown(index: number): void {
    let current = index;

    while (true) {
      const left = current * 2 + 1;
      const right = current * 2 + 2;
      let smallest = current;

      if (
        left < this.heap.length &&
        this.heap[left].priorityScore < this.heap[smallest].priorityScore
      ) {
        smallest = left;
      }

      if (
        right < this.heap.length &&
        this.heap[right].priorityScore < this.heap[smallest].priorityScore
      ) {
        smallest = right;
      }

      if (smallest === current) {
        break;
      }

      [this.heap[current], this.heap[smallest]] = [this.heap[smallest], this.heap[current]];
      current = smallest;
    }
  }
}

function computePriorityScore(notification: Notification, maxTimestamp: number): number {
  const typeWeight = { Placement: 3, Result: 2, Event: 1 }[notification.Type] ?? 1;
  const ts = new Date(notification.Timestamp).getTime();
  const recencyScore = maxTimestamp === 0 ? 0 : Math.floor((ts / maxTimestamp) * 999);
  return typeWeight * 1000 + recencyScore;
}

export async function getTopNNotifications(
  notifications: Notification[],
  n: number
): Promise<PrioritisedNotification[]> {
  if (n <= 0 || notifications.length === 0) {
    await log(
      "backend",
      "info",
      "service",
      `Priority inbox computed: top ${n} from ${notifications.length} total notifications`
    );
    return [];
  }

  const timestamps = notifications.map((item) => new Date(item.Timestamp).getTime()).filter(Number.isFinite);
  const maxTimestamp = timestamps.length > 0 ? Math.max(...timestamps) : 0;

  const heap = new MinHeap();

  for (const notification of notifications) {
    const priorityScore = computePriorityScore(notification, maxTimestamp);
    const item: PrioritisedNotification = { ...notification, priorityScore };

    if (heap.size() < n) {
      heap.push(item);
      continue;
    }

    const peek = heap.peek();
    if (peek && item.priorityScore > peek.priorityScore) {
      heap.pop();
      heap.push(item);
    }
  }

  const result: PrioritisedNotification[] = [];
  while (heap.size() > 0) {
    result.push(heap.pop() as PrioritisedNotification);
  }

  result.sort((a, b) => b.priorityScore - a.priorityScore);

  await log(
    "backend",
    "info",
    "service",
    `Priority inbox computed: top ${n} from ${notifications.length} total notifications`
  );

  return result;
}
