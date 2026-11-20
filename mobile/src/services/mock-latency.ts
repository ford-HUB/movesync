/** Resolve mock data after a short delay, like a network call would. */
export function mockResponse<T>(data: T, ms = 250): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), ms));
}
