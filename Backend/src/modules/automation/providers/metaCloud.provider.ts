export function normalizeWhatsappPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "")
  if (digits.length === 10) return `91${digits}`
  return digits
}

export async function sendMetaWhatsappMessage(params: {
  phoneNumberId: string
  accessToken: string
  toPhone: string
  bodyText: string
  metaTemplateName?: string | null
  languageCode?: string
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const to = normalizeWhatsappPhone(params.toPhone)
  if (!to || to.length < 10) {
    return { ok: false, error: "Invalid recipient phone number" }
  }

  const url = `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`

  const sanitizedTemplateParam = params.bodyText
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {4,}/g, "   ")
    .trim()
    .slice(0, 1000)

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
      }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const json = (await res.json()) as {
      messages?: { id: string }[]
      error?: { message?: string }
    }

    if (!res.ok) {
      return {
        ok: false,
        error: json.error?.message || `Meta API error (${res.status})`,
      }
    }

    return { ok: true, messageId: json.messages?.[0]?.id }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    }
  }
}

export async function sendMetaWhatsappImage(params: {
  phoneNumberId: string
  accessToken: string
  toPhone: string
  imageBuffer: Buffer
  caption: string
  filename?: string
  metaTemplateName?: string | null
  languageCode?: string
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const to = normalizeWhatsappPhone(params.toPhone)
  if (!to || to.length < 10) {
    return { ok: false, error: "Invalid recipient phone number" }
  }

  try {
    const form = new FormData()
    form.append("messaging_product", "whatsapp")
    form.append(
      "file",
      new Blob([new Uint8Array(params.imageBuffer)], { type: "image/png" }),
      params.filename ?? "member-card.png"
    )

    const uploadRes = await fetch(
      `https://graph.facebook.com/v21.0/${params.phoneNumberId}/media`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
        },
        body: form,
      }
    )

    const uploadJson = (await uploadRes.json()) as {
      id?: string
      error?: { message?: string }
    }

    if (!uploadRes.ok || !uploadJson.id) {
      return {
        ok: false,
        error:
          uploadJson.error?.message ||
          `Meta media upload error (${uploadRes.status})`,
      }
    }

    const sanitizedBodyParam = params.caption
      .replace(/[\r\n\t]+/g, " ")
      .replace(/ {4,}/g, "   ")
      .trim()
      .slice(0, 1000)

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
                parameters: [{ type: "image", image: { id: uploadJson.id } }],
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
          type: "image",
          image: {
            id: uploadJson.id,
            caption: params.caption,
          },
        }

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
    )

    const msgJson = (await msgRes.json()) as {
      messages?: { id: string }[]
      error?: { message?: string }
    }

    if (!msgRes.ok) {
      return {
        ok: false,
        error: msgJson.error?.message || `Meta API error (${msgRes.status})`,
      }
    }

    return { ok: true, messageId: msgJson.messages?.[0]?.id }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    }
  }
}
