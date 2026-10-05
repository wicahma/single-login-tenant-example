import { NextRequest, NextResponse } from "next/server";
import { manualAuthConfig } from "@/config";
import { signManualRequest } from "@/lib/crypto";
import { parseBackendResponse, wafErrorResponse } from "@/lib/backend-response";

export async function GET(request: NextRequest) {
  try {
    // const authorization = request.headers.get("authorization");
    const authorization =
      "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjEiLCJqdGkiOiI3ZTNhNTQzNi1jODNmLTQ1YjQtODYyYy1mZjViN2QzYTg1ZWUiLCJhcHBfaWQiOiI3NiIsImNvZGUiOiIiLCJhcHBfaWRlbnRpZmllciI6InVuaWNhcmUiLCJucGsiOiJBNDMxMCIsImVtYWlsIjoidGVndWgua3VzdW1hQHlvcG1haWwuY29tIiwiZnVsbF9uYW1lIjoiMDAxIiwicGhvbmVfbnVtYmVyIjoiKioiLCJleHAiOjE3ODk0NDYwNjAsImlzcyI6IlNzb0JhY2tlbmRBUEkiLCJhdWQiOiJTc29Gcm9udGVuZEFwcCJ9.34OnBRIm7k0251fwpNls7Mo4Sn2e9WRaEAz0nid0Znk";

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          error: "invalid_token",
          message: "Missing or invalid authorization header",
        },
        { status: 401 },
      );
    }

    // const body = await request.json();
    const url = `${manualAuthConfig.ssoServerUrl}/public/roles/7/policy`;

    // Sign the request
    const { timestamp, signature, nonce } = await signManualRequest(
      "GET",
      url,
      null,
      // body,
      {
        privateKeyPem: manualAuthConfig.privateKeyPem,
        keyId: manualAuthConfig.keyId,
      },
    );

    const headers: Record<string, string> = {
      "X-App-Identifier": manualAuthConfig.appIdentifier,
      APIKey: manualAuthConfig.apiKey,
      "Accept-Language": "id",
      "X-Timestamp": timestamp,
      "X-Signature": signature,
      "X-Key-Id": manualAuthConfig.keyId,
      "X-Nonce": nonce,
      Authorization: authorization,
    };

    const response = await fetch(
      `${manualAuthConfig.ssoServerUrl}/public/roles/7/policy`,
      {
        method: "GET",
        headers,
      },
    );

    console.log("Response data: ", response);

    const parsed = await parseBackendResponse(response);
    console.log("response: ", parsed);

    if (parsed.isWaf) {
      return wafErrorResponse(parsed);
    }

    if (!parsed.ok) {
      return NextResponse.json(
        { error: "update_failed", message: parsed.text },
        { status: parsed.status },
      );
    }

    const data = parsed.data;
    return NextResponse.json(data);
  } catch (error) {
    console.log("Errpr di catch: ", error);
    console.error("Update profile error:", (error as Error).message);
    return NextResponse.json(
      { error: "server_error", message: (error as Error).message },
      { status: 500 },
    );
  }
}
