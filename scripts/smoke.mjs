/**
 * Harbor の簡易スモークテスト（UI + API + 非機能）
 * 使い方: npm run smoke
 */
const base = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:43317";

async function main() {
  const checks = [];

  const ui = await fetch(`${base}/`);
  checks.push(["UI /", ui.status === 200, ui.status]);
  const frame = ui.headers.get("x-frame-options");
  checks.push([
    "security header X-Frame-Options",
    String(frame || "").toUpperCase() === "DENY",
    frame || "missing",
  ]);
  checks.push([
    "security header nosniff",
    ui.headers.get("x-content-type-options") === "nosniff",
    ui.headers.get("x-content-type-options") || "missing",
  ]);

  const health = await fetch(`${base}/api/health`);
  const healthBody = await health.json();
  checks.push([
    "GET /api/health",
    health.status === 200 && healthBody.status === "ok",
    health.status,
  ]);

  const get = await fetch(`${base}/api/board`);
  const board = await get.json();
  checks.push([
    "GET /api/board",
    get.status === 200 && board?.lists?.length > 0,
    get.status,
  ]);
  checks.push([
    "request id on API",
    Boolean(get.headers.get("x-request-id")),
    get.headers.get("x-request-id") || "missing",
  ]);

  const put = await fetch(`${base}/api/board`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...board,
      title: `${board.title}（smoke）`.slice(0, 120),
    }),
  });
  const saved = await put.json();
  checks.push([
    "PUT /api/board",
    put.status === 200 && saved.title.includes("smoke"),
    put.status,
  ]);

  const invalid = await fetch(`${base}/api/board`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "x" }),
  });
  checks.push(["PUT validation 400", invalid.status === 400, invalid.status]);

  const reset = await fetch(`${base}/api/board?action=reset`, { method: "POST" });
  const resetBoard = await reset.json();
  checks.push([
    "POST reset",
    reset.status === 200 && resetBoard.title === "今週のスプリント",
    reset.status,
  ]);

  const deleteId = resetBoard.lists?.[0]?.cardIds?.[0];
  const withoutCard = {
    ...resetBoard,
    cards: Object.fromEntries(
      Object.entries(resetBoard.cards).filter(([id]) => id !== deleteId),
    ),
    lists: resetBoard.lists.map((list) => ({
      ...list,
      cardIds: list.cardIds.filter((id) => id !== deleteId),
    })),
  };
  const del = await fetch(`${base}/api/board`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(withoutCard),
  });
  const afterDelete = await del.json();
  const gone =
    deleteId &&
    !afterDelete.cards?.[deleteId] &&
    afterDelete.lists.every((list) => !list.cardIds.includes(deleteId));
  checks.push([
    "PUT physical delete card",
    del.status === 200 && gone,
    del.status,
  ]);

  await fetch(`${base}/api/board?action=reset`, { method: "POST" });

  let failed = 0;
  for (const [name, ok, status] of checks) {
    console.log(`${ok ? "OK" : "NG"}  ${name}  (${status})`);
    if (!ok) failed += 1;
  }

  if (failed) {
    console.error(`\n${failed} check(s) failed`);
    process.exit(1);
  }
  console.log("\nAll smoke checks passed. Open:", base);
}

main().catch((err) => {
  console.error("Smoke failed:", err.message);
  process.exit(1);
});
