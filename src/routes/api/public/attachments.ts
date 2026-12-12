import { createFileRoute } from "@tanstack/react-router";
import { extensionForAttachmentType, validatePublicAttachments } from "@/lib/attachment-security";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const Route = createFileRoute("/api/public/attachments")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = request.headers.get("origin");
        let originMatches = false;
        try {
          originMatches = !!origin && new URL(origin).origin === new URL(request.url).origin;
        } catch {
          originMatches = false;
        }
        if (!originMatches) {
          return Response.json({ error: "Invalid request origin" }, { status: 403 });
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ error: "Invalid form data" }, { status: 400 });
        }

        const kind = form.get("kind");
        const rawData = form.get("data");
        if ((kind !== "booking" && kind !== "consultation") || typeof rawData !== "string") {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }

        let parsedData: unknown;
        try {
          parsedData = JSON.parse(rawData);
        } catch {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }
        if (!isRecord(parsedData) || Object.entries(parsedData).some(([key, value]) => key.length > 200 || typeof value !== "string" || value.length > 10_000)) {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }
        if (new TextEncoder().encode(rawData).byteLength >= 20_000) {
          return Response.json({ error: "Request is too large" }, { status: 413 });
        }

        const files = form.getAll("files").filter((entry): entry is File => typeof entry !== "string");
        if (files.length !== form.getAll("files").length) {
          return Response.json({ error: "Invalid files" }, { status: 400 });
        }
        if (validatePublicAttachments(kind, files) !== null) {
          return Response.json({ error: "Unsupported or oversized attachment" }, { status: 413 });
        }

        const name = parsedData["الاسم"] ?? parsedData["الشخص المسؤول"] ?? null;
        const phone = parsedData["رقم الهاتف"] ?? parsedData["الهاتف"] ?? null;
        if ((name !== null && (typeof name !== "string" || name.length > 200)) || (phone !== null && (typeof phone !== "string" || phone.length > 60))) {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }

        const submissionId = crypto.randomUUID();
        const attachmentPaths: string[] = [];
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        try {
          for (const file of files) {
            const extension = extensionForAttachmentType(file.type);
            if (!extension) throw new Error("Unsupported attachment");
            const path = `${kind}/${submissionId}/${crypto.randomUUID()}.${extension}`;
            const { error } = await supabaseAdmin.storage.from("attachments").upload(path, file, {
              contentType: file.type,
              upsert: false,
            });
            if (error) throw error;
            attachmentPaths.push(path);
          }

          const submissionData = {
            ...parsedData,
            ...(attachmentPaths.length ? { attachments: attachmentPaths } : {}),
          };
          const { error } = await supabaseAdmin.from("submissions").insert({
            id: submissionId,
            kind,
            name,
            phone,
            data: submissionData as never,
            status: "new",
          });
          if (error) throw error;

          return Response.json({ ok: true }, { status: 201 });
        } catch {
          if (attachmentPaths.length) {
            await supabaseAdmin.storage.from("attachments").remove(attachmentPaths);
          }
          return Response.json({ error: "Unable to save request" }, { status: 500 });
        }
      },
    },
  },
});