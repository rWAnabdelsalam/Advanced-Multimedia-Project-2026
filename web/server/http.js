// Small helpers shared by the server files: JSON answers and errors shaped like FastAPI's ({detail}).

export class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : "Invalid input");
    this.status = status;
    this.detail = detail;
  }
}

// Input: data and HTTP status. Output: a JSON Response.
export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
