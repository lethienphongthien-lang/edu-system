import { writeFileSync } from "node:fs";
import { buildOpenApi } from "../src/lib/openapi/spec";

// Chạy: npm run openapi  → docs/educonnect/openapi.json (gốc monorepo) (commit để bàn giao/diff khi API đổi)
writeFileSync(new URL("../../../docs/educonnect/openapi.json", import.meta.url), JSON.stringify(buildOpenApi(), null, 2) + "\n");
console.log("Đã ghi docs/educonnect/openapi.json");
