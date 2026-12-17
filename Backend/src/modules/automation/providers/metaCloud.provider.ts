export function normalizeWhatsappPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function sendMetaWhatsappMessage(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  bodyText: string;
  metaTemplateName?: string | null;
  languageCode?: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const to = normalizeWhatsappPhone(params.toPhone);
  if (!to || to.length < 10) {
    return { ok: false, error: "Invalid recipient phone number" };
  }

  const url = `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`;

  const sanitizedTemplateParam = params.bodyText
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {4,}/g, "   ")
    .trim()
    .slice(0, 1000);

  const payload = params.metaTemplateName?.trim()
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: params.metaTemplateName.trim(),
          language: { code: params.languageCode || "en" },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: sanitizedTemplateParam }],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: params.bodyText },
      };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json()) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        error: json.error?.message || `Meta API error (${res.status})`,
      };
    }

    return { ok: true, messageId: json.messages?.[0]?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Fetches Meta templates for a WABA and returns a lookup map keyed by `${name}:${language}` -> status.
 * Fails softly with an empty map so overview loading is never blocked.
 */
export async function fetchMetaWhatsappTemplates(params: {
  wabaId: string;
  accessToken: string;
}): Promise<Record<string, string>> {
  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${params.wabaId}/message_templates?fields=name,language,status&limit=100`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return {};
    const json = (await res.json()) as {
      data?: { name?: string; language?: string; status?: string }[];
    };
    const statusMap: Record<string, string> = {};
    for (const item of json.data ?? []) {
      if (item.name && item.language && item.status) {
        statusMap[`${item.name}:${item.language}`] = item.status;
      }
    }
    return statusMap;
  } catch {
    return {};
  }
}

async function sendMetaMedia(params: {
  mediaType: "image" | "document";
  mimeType: string;
  defaultFilename: string;
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  buffer: Buffer;
  caption: string;
  filename?: string;
  metaTemplateName?: string | null;
  languageCode?: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const to = normalizeWhatsappPhone(params.toPhone);
  if (!to || to.length < 10) {
    return { ok: false, error: "Invalid recipient phone number" };
  }

  try {
    const filename = params.filename ?? params.defaultFilename;
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append(
      "file",
      new Blob([new Uint8Array(params.buffer)], { type: params.mimeType }),
      filename
    );

    const uploadRes = await fetch(
      `https://graph.facebook.com/v21.0/${params.phoneNumberId}/media`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
        },
        body: form,
      }
    );

    const uploadJson = (await uploadRes.json()) as {
      id?: string;
      error?: { message?: string };
    };

    if (!uploadRes.ok || !uploadJson.id) {
      return {
        ok: false,
        error:
          uploadJson.error?.message ||
          `Meta media upload error (${uploadRes.status})`,
      };
    }

    const sanitizedBodyParam = params.caption
      .replace(/[\r\n\t]+/g, " ")
      .replace(/ {4,}/g, "   ")
      .trim()
      .slice(0, 1000);

    const headerParam =
      params.mediaType === "document"
        ? {
            type: "document",
            document: { id: uploadJson.id, filename },
          }
        : {
            type: "image",
            image: { id: uploadJson.id },
          };

    const mediaObj =
      params.mediaType === "document"
        ? { id: uploadJson.id, filename, caption: params.caption }
        : { id: uploadJson.id, caption: params.caption };

    const msgPayload = params.metaTemplateName?.trim()
      ? {
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: params.metaTemplateName.trim(),
            language: { code: params.languageCode || "en" },
            components: [
              {
                type: "header",
                parameters: [headerParam],
              },
              {
                type: "body",
                parameters: [{ type: "text", text: sanitizedBodyParam }],
              },
            ],
          },
        }
      : {
          messaging_product: "whatsapp",
          to,
          type: params.mediaType,
          [params.mediaType]: mediaObj,
        };

    const msgRes = await fetch(
      `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(msgPayload),
      }
    );

    const msgJson = (await msgRes.json()) as {
      messages?: { id: string }[];
      error?: { code?: number; message?: string };
    };

    if (!msgRes.ok) {
      const errCode = msgJson.error?.code;
      const errMsg =
        msgJson.error?.message || `Meta API error (${msgRes.status})`;
      const isTemplateParamMismatch =
        Boolean(params.metaTemplateName?.trim()) &&
        (errCode === 132018 ||
          errCode === 132012 ||
          errCode === 132000 ||
          /parameter|header/i.test(errMsg));

      // Fallback for templates created without a media header (e.g. auto-created BODY-only templates)
      if (isTemplateParamMismatch) {
        const bodyOnlyRes = await fetch(
          `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${params.accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to,
              type: "template",
              template: {
                name: params.metaTemplateName!.trim(),
                language: { code: params.languageCode || "en" },
                components: [
                  {
                    type: "body",
                    parameters: [{ type: "text", text: sanitizedBodyParam }],
                  },
                ],
              },
            }),
          }
        );

        const bodyOnlyJson = (await bodyOnlyRes.json()) as {
          messages?: { id: string }[];
          error?: { message?: string };
        };

        if (bodyOnlyRes.ok) {
          // Best-effort QR/document media follow-up (delivers if 24h customer window is open)
          void fetch(
            `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${params.accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to,
                type: params.mediaType,
                [params.mediaType]: mediaObj,
              }),
            }
          ).catch(() => undefined);

          return { ok: true, messageId: bodyOnlyJson.messages?.[0]?.id };
        }
      }

      return {
        ok: false,
        error: errMsg,
      };
    }

    return { ok: true, messageId: msgJson.messages?.[0]?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function sendMetaWhatsappImage(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  imageBuffer: Buffer;
  caption: string;
  filename?: string;
  metaTemplateName?: string | null;
  languageCode?: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  return sendMetaMedia({
    mediaType: "image",
    mimeType: "image/png",
    defaultFilename: "member-card.png",
    phoneNumberId: params.phoneNumberId,
    accessToken: params.accessToken,
    toPhone: params.toPhone,
    buffer: params.imageBuffer,
    caption: params.caption,
    filename: params.filename,
    metaTemplateName: params.metaTemplateName,
    languageCode: params.languageCode,
  });
}

export async function sendMetaWhatsappDocument(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  pdfBuffer: Buffer;
  caption: string;
  filename?: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  return sendMetaMedia({
    mediaType: "document",
    mimeType: "application/pdf",
    defaultFilename: "receipt.pdf",
    phoneNumberId: params.phoneNumberId,
    accessToken: params.accessToken,
    toPhone: params.toPhone,
    buffer: params.pdfBuffer,
    caption: params.caption,
    filename: params.filename,
  });
}

export type EnsureMetaTemplateResult =
  | { ok: true; action: "EXISTS" | "CREATED"; status: string }
  | { ok: false; error: string };

/**
 * Ensures a single-variable (`{{1}}`) UTILITY template exists in Meta WABA.
 * Checks by name+language first; creates it on Meta if missing.
 */
export async function ensureMetaWhatsappTemplate(params: {
  wabaId: string;
  accessToken: string;
  name: string;
  language: string;
  sampleBodyText: string;
}): Promise<EnsureMetaTemplateResult> {
  const baseUrl = `https://graph.facebook.com/v21.0/${params.wabaId}/message_templates`;
  const headers = {
    Authorization: `Bearer ${params.accessToken}`,
    "Content-Type": "application/json",
  };

  try {
    const checkRes = await fetch(
      `${baseUrl}?name=${encodeURIComponent(params.name)}`,
      { method: "GET", headers }
    );
    const checkJson = (await checkRes.json()) as {
      data?: { name?: string; language?: string; status?: string }[];
      error?: {
        message?: string;
        error_user_title?: string;
        error_user_msg?: string;
        error_data?: { details?: string };
      };
    };

    if (!checkRes.ok) {
      const detail =
        checkJson.error?.error_user_msg ||
        checkJson.error?.error_data?.details ||
        checkJson.error?.message;
      return {
        ok: false,
        error: detail || `Meta template lookup failed (${checkRes.status})`,
      };
    }

    const existing = checkJson.data?.find(
      (t) => t.name === params.name && t.language === params.language
    );
    if (existing) {
      return {
        ok: true,
        action: "EXISTS",
        status: existing.status || "PENDING",
      };
    }

    const sanitizedSample =
      params.sampleBodyText
        .replace(/[\r\n\t]+/g, " ")
        .replace(/ {4,}/g, "   ")
        .trim()
        .slice(0, 1000) ||
      "Your membership payment of Rs. 2,500 for Quarterly Pro has been recorded. Receipt INV-1042.";

    const createRes = await fetch(baseUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: params.name,
        category: "UTILITY",
        language: params.language,
        components: [
          {
            type: "BODY",
            text: "Account & Membership Notification: {{1}} Please contact your gym front desk for billing or membership records.",
            example: {
              body_text: [[sanitizedSample]],
            },
          },
        ],
      }),
    });

    const createJson = (await createRes.json()) as {
      id?: string;
      status?: string;
      error?: {
        message?: string;
        error_user_title?: string;
        error_user_msg?: string;
        error_data?: { details?: string };
      };
    };

    if (!createRes.ok) {
      const detail = [
        createJson.error?.message,
        createJson.error?.error_user_title,
        createJson.error?.error_user_msg,
        createJson.error?.error_data?.details,
      ]
        .filter(Boolean)
        .join(" — ");
      return {
        ok: false,
        error: detail || `Meta template creation failed (${createRes.status})`,
      };
    }

    return {
      ok: true,
      action: "CREATED",
      status: createJson.status || "PENDING",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
