/**
 * Создаёт SPL-токен USDfi на Solana devnet и минтит начальный supply.
 * Запуск: npm install && npm run mint-usdfi
 *
 * Требуется: ключ с devnet SOL (solana airdrop 2 при необходимости).
 * Ключ: KEYPAIR_PATH или ~/.config/solana/id.json
 */

const {
  Connection,
  Keypair,
  clusterApiUrl,
  PublicKey,
} = require("@solana/web3.js");
const {
  createMint,
  createAccount,
  mintTo,
  getMint,
  getOrCreateAssociatedTokenAccount,
  TOKEN_PROGRAM_ID,
} = require("@solana/spl-token");
const fs = require("fs");
const path = require("path");

const DEVNET = clusterApiUrl("devnet");
const DECIMALS = 6;
const INITIAL_SUPPLY = 1_000_000 * Math.pow(10, DECIMALS); // 1M USDfi

function loadKeypair() {
  const keypairPath =
    process.env.KEYPAIR_PATH ||
    path.join(
      process.env.HOME || process.env.USERPROFILE || "",
      ".config",
      "solana",
      "id.json"
    );
  const secret = JSON.parse(fs.readFileSync(keypairPath, "utf8"));
  return Keypair.fromSecretKey(Uint8Array.from(secret));
}

async function main() {
  const connection = new Connection(DEVNET);
  const payer = loadKeypair();
  console.log("Payer:", payer.publicKey.toBase58());
  console.log("Network: devnet");

  const balance = await connection.getBalance(payer.publicKey);
  if (balance < 0.1 * 1e9) {
    console.warn(
      "Мало SOL на devnet. Выполни: solana airdrop 2 --url devnet"
    );
  }

  console.log("\n1. Создаю mint USDfi (decimals =", DECIMALS + ")...");
  const mint = await createMint(
    connection,
    payer,
    payer.publicKey,  // mint authority
    payer.publicKey,  // freeze authority (можно null)
    DECIMALS,
    undefined,
    undefined,
    TOKEN_PROGRAM_ID
  );
  console.log("   Mint (USDfi):", mint.toBase58());

  console.log("\n2. Создаю token account и минчу начальный supply...");
  const ata = await getOrCreateAssociatedTokenAccount(
    connection,
    payer,
    mint,
    payer.publicKey
  );
  await mintTo(
    connection,
    payer,
    mint,
    ata.address,
    payer.publicKey,
    INITIAL_SUPPLY
  );
  console.log(
    "   Заминтировано:",
    INITIAL_SUPPLY / Math.pow(10, DECIMALS),
    "USDfi на",
    ata.address.toBase58()
  );

  const mintInfo = await getMint(connection, mint);
  console.log("\n--- Готово ---");
  console.log("USDfi mint (devnet):", mint.toBase58());
  console.log(
    "Добавь в .env: NEXT_PUBLIC_USDX_MINT=" + mint.toBase58()
  );
  console.log(
    "Solscan: https://solscan.io/token/" +
      mint.toBase58() +
      "?cluster=devnet"
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
