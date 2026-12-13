import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  callSwiggyMcpTool,
  discoverSwiggyTools,
  initializeSwiggyMcpSession,
  SwiggyMcpServer,
} from "@/lib/mcp/swiggyMcpClient";
import { getMcpSession, refreshSwiggyAccessToken } from "@/lib/mcp/swiggyOAuth";

async function resolveMcpAuth(): Promise<{ accessToken?: string; sessionId?: string }> {
  const cookieStore = await cookies();
  const sid = cookieStore.get("swiggy_mcp_sid")?.value;
  if (sid) {
    let session = getMcpSession(sid);
    if (session && Date.now() >= session.expiresAt - 60_000) {
      session = await refreshSwiggyAccessToken(sid);
    }
    if (session?.accessToken) {
      return { accessToken: session.accessToken, sessionId: sid };
    }
  }
  if (process.env.SWIGGY_MCP_TOKEN) {
    return { accessToken: process.env.SWIGGY_MCP_TOKEN };
  }
  return {};
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const includeSchemas = url.searchParams.get("includeSchemas") === "1";
  const { accessToken, sessionId } = await resolveMcpAuth();
  if (!accessToken) {
    return NextResponse.json({
      state: "demo",
      connected: false,
      server: null,
      discoveredTools: [],
      lastSuccessAt: null,
      note: "Demo Mode — Not authenticated with Swiggy MCP. Local illustrative data active.",
    });
  }

  const init = await initializeSwiggyMcpSession("food", accessToken, sessionId);
  if (!init.ok) {
    return NextResponse.json({
      state: "demo",
      connected: false,
      server: "https://mcp.swiggy.com/food",
      discoveredTools: [],
      lastSuccessAt: null,
      note: `Demo Mode fallback (${init.error}).`,
    });
  }

  const toolsRes = await discoverSwiggyTools("food", accessToken, sessionId);
  const discoveredTools = toolsRes.ok ? toolsRes.tools.map((t) => t.name) : [];

  return NextResponse.json({
    state: "live",
    connected: true,
    server: "https://mcp.swiggy.com/food",
    serverInfo: init.init.serverInfo ?? null,
    protocolVersion: init.init.protocolVersion,
    discoveredTools,
    ...(includeSchemas && toolsRes.ok ? { toolSchemas: toolsRes.tools } : {}),
    lastSuccessAt: new Date().toISOString(),
    note: "Live MCP — Authenticated & connected to Swiggy Food MCP.",
  });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    server?: SwiggyMcpServer;
    tool?: string;
    arguments?: Record<string, unknown>;
  };

  const server = body.server ?? "food";
  const tool = body.tool ?? "";
  if (!tool) {
    return NextResponse.json({ live: false, error: "Tool name is required." }, { status: 400 });
  }

  const { accessToken, sessionId } = await resolveMcpAuth();
  const result = await callSwiggyMcpTool(server, tool, body.arguments ?? {}, accessToken, sessionId);
  return NextResponse.json(result);
}
