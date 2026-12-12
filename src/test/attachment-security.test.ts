import { describe, expect, it } from "vitest";
import { validatePublicAttachments } from "@/lib/attachment-security";

describe("public form attachment validation", () => {
  it("allows supported photos for booking and consultation requests", () => {
    expect(validatePublicAttachments("booking", [{ type: "image/jpeg", size: 1024 }])).toBeNull();
    expect(validatePublicAttachments("consultation", [{ type: "image/webp", size: 1024 }])).toBeNull();
  });

  it("allows videos only for consultation requests", () => {
    expect(validatePublicAttachments("consultation", [{ type: "video/mp4", size: 1024 }])).toBeNull();
    expect(validatePublicAttachments("booking", [{ type: "video/mp4", size: 1024 }])).toBe("unsupported_file_type");
  });

  it("rejects unsupported, empty, excessive, and oversized uploads", () => {
    expect(validatePublicAttachments("booking", [{ type: "image/svg+xml", size: 100 }])).toBe("unsupported_file_type");
    expect(validatePublicAttachments("booking", [{ type: "image/png", size: 0 }])).toBe("invalid_file_size");
    expect(validatePublicAttachments("booking", Array.from({ length: 6 }, () => ({ type: "image/png", size: 100 })))).toBe("too_many_files");
    expect(validatePublicAttachments("booking", [{ type: "image/png", size: 21 * 1024 * 1024 }])).toBe("invalid_file_size");
  });
});