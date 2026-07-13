import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function isLocalHostname(hostname: string) {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "0.0.0.0" ||
    normalized === "::1" ||
    normalized.endsWith(".localhost") ||
    normalized.startsWith("127.")
  );
}

function isPrivateIpv4(hostname: string) {
  const ipParts = hostname.split(".");
  if (ipParts.length !== 4) {
    return false;
  }

  const octets = ipParts.map((part) => Number(part));
  if (octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
    return false;
  }

  const [a, b] = octets;

  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { url, headers = {}, method = "GET" } = body || {};

  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "Invalid request url" }, { status: 400 });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return NextResponse.json({ error: "Only http and https are supported" }, { status: 400 });
  }

  if (isPrivateIpv4(parsedUrl.hostname) && !isLocalHostname(parsedUrl.hostname)) {
    return NextResponse.json({ error: "Private network URLs are not supported" }, { status: 400 });
  }

  if (parsedUrl.hostname === "" || parsedUrl.hostname.includes(" ")) {
    return NextResponse.json({ error: "Invalid host" }, { status: 400 });
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const bodyData = isJson ? await response.json() : await response.text();

    return NextResponse.json(
      {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        url,
        contentType,
        body: bodyData,
      },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
