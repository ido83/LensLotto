export async function readApiJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;

  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        response.ok
          ? "The server returned an invalid response"
          : `Request failed (${response.status} ${response.statusText})`
      );
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : `Request failed (${response.status} ${response.statusText})`;
    throw new Error(message);
  }

  if (data === null) {
    throw new Error("The server returned an empty response");
  }

  return data as T;
}
