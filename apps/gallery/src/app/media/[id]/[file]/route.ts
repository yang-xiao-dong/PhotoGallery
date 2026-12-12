import { apiUrl } from "@/lib/gallery-api";

// Local/self-hosted fallback when there is no separate public media origin.
export async function GET(request: Request, { params }: RouteContext<"/media/[id]/[file]">) {
  const { id, file } = await params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id) || !/^(thumb|medium|large)\.webp$/.test(file)) {
    return new Response(null, { status: 404 });
  }
  try {
    const upstream = await fetch(`${apiUrl}/media/${id}/${file}`, {
      cache: "no-store", redirect: "error", signal: request.signal,
    });
    if (!upstream.ok || upstream.headers.get("content-type") !== "image/webp") {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.status === 404 ? 404 : 502 });
    }
    return new Response(upstream.body, { headers: {
      "content-type": "image/webp",
      "cache-control": upstream.headers.get("cache-control") ?? "no-cache",
    } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
